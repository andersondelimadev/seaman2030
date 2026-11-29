// Testes de propriedade: o computador gera milhares de entradas e confere regras que SEMPRE valem.
// Semente fixa = reproduzível. Se falhar, o fast-check mostra o menor exemplo que quebra.
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import type { Brain } from "../src/brain/brain";
import { FallbackBrain } from "../src/brain/fallback";
import { ScriptedBrain } from "../src/brain/scripted";
import { exemploTrabalho as scene } from "../src/brain/scenes/exemplo-trabalho";
import { handleTurn } from "../src/chat/handleTurn";
import { validarFala } from "../src/domain/guard";
import { countWords, normalizar, REFUSAL_LINE, validateInput } from "../src/domain/input";
import { buildLlmPayload } from "../src/domain/payload";
import { mulberry32, pickWeighted } from "../src/domain/rng";
import { readAnswer } from "../src/domain/reader";
import { chooseReaction, type Reading } from "../src/domain/scene";

fc.configureGlobal({ numRuns: 1000, seed: 20261128 });

const LEITURAS: Reading[] = ["concorda", "discorda", "pergunta", "incerto", "vago", "ofensivo"];
const INVISIVEIS = ["​", "‌", "‍", "⁠", "﻿", "­", "\u0007"];
const palavra = fc.stringMatching(/^[a-zA-Z]{1,8}$/);
const separador = fc.constantFrom(" ", "  ", "\n", "\t");
const frase = fc
  .tuple(fc.array(palavra, { minLength: 0, maxLength: 25 }), separador)
  .map(([ws, sep]) => ws.join(sep));
// Texto ASCII (aqui o oráculo "contar \S+" é independente do código).
const textoAscii = fc.oneof(fc.string({ maxLength: 200 }), frase);
const textoBinario = fc.string({ unit: "binary", maxLength: 300 });
const NEUTRAS = ["trabalho", "sistema", "descansado", "cansado", "casa", "hoje", "ontem", "cafe", "musica"];
const soNeutras = fc.array(fc.constantFrom(...NEUTRAS), { minLength: 1, maxLength: 8 }).map((w) => w.join(" "));
const entrada = { apelido: "D", mensagem: "oi" };
const roteiro: Brain = { reply: async () => ({ fala: "reserva", origem: "roteiro" }) };

describe("limite de entrada: propriedades", () => {
  it("(ASCII) ok se, e somente se, não vazio, até 120 caracteres e até 10 palavras", () => {
    fc.assert(
      fc.property(textoAscii, (s) => {
        const t = s.trim();
        const palavras = (t.match(/\S+/g) ?? []).length; // oráculo independente
        expect(validateInput(s).ok).toBe(t !== "" && t.replace(/\s+/g, " ").length <= 120 && palavras <= 10);
      }),
    );
  });
  it("de 1 a 10 palavras curtas sempre passa; de 11 a 40 sempre é recusada", () => {
    fc.assert(
      fc.property(fc.array(palavra, { minLength: 1, maxLength: 40 }), (ws) => {
        expect(validateInput(ws.join(" ")).ok).toBe(ws.length <= 10);
      }),
    );
  });
  it("fronteira de caracteres: uma palavra de N letras passa se e só se N <= 120", () => {
    fc.assert(
      fc.property(fc.integer({ min: 100, max: 140 }), (n) => {
        expect(validateInput("a".repeat(n)).ok).toBe(n <= 120);
      }),
    );
  });
  it("fronteira de palavras: N palavras passam se e só se N <= 10", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
        expect(validateInput(Array.from({ length: n }, () => "oi").join(" ")).ok).toBe(n <= 10);
      }),
    );
  });
  it("separadores invisíveis NUNCA reduzem a contagem de palavras (item 3)", () => {
    fc.assert(
      fc.property(
        fc.array(palavra, { minLength: 1, maxLength: 30 }),
        fc.array(fc.constantFrom(...INVISIVEIS), { minLength: 1, maxLength: 5 }),
        (ws, invs) => {
          const texto = ws.map((w, i) => (i === 0 ? w : invs[i % invs.length] + w)).join("");
          expect(countWords(texto)).toBe(ws.length);
          expect(validateInput(texto).ok).toBe(ws.length <= 10 && Array.from(ws.join(" ")).length <= 120);
        },
      ),
    );
  });
  it("normalizar é idempotente e nunca deixa invisível nem espaço duplo", () => {
    fc.assert(
      fc.property(textoBinario, (s) => {
        const n = normalizar(s);
        expect(normalizar(n)).toBe(n);
        expect(n).not.toMatch(/[\p{Cf}\p{Cc}]/u);
        expect(n).not.toMatch(/\s{2}/);
      }),
    );
  });
  it("countWords nunca lança erro, para qualquer texto", () => {
    fc.assert(
      fc.property(textoBinario, (s) => {
        expect(countWords(s)).toBeGreaterThanOrEqual(0);
      }),
    );
  });
});

describe("leitura da resposta: propriedades", () => {
  it("nunca lança erro e sempre devolve uma leitura válida, sempre a mesma", () => {
    fc.assert(
      fc.property(textoBinario, (s) => {
        const r = readAnswer(s);
        expect(LEITURAS).toContain(r);
        expect(readAnswer(s)).toBe(r);
      }),
    );
  });
  it("texto só com palavras neutras (inclui 'descansado' e 'sistema') é sempre vago", () => {
    fc.assert(
      fc.property(soNeutras, (s) => {
        expect(readAnswer(s)).toBe("vago");
      }),
    );
  });
  it("'não' no meio de palavras neutras, sem '?', é sempre discorda", () => {
    fc.assert(
      fc.property(soNeutras, soNeutras, (a, b) => {
        expect(readAnswer(`${a} não ${b}`)).toBe("discorda");
      }),
    );
  });
  it("'não sei' no meio de palavras neutras é sempre incerto", () => {
    fc.assert(
      fc.property(soNeutras, soNeutras, (a, b) => {
        expect(readAnswer(`${a} não sei ${b}`)).toBe("incerto");
      }),
    );
  });
  it("com '?' e sem ofensa é sempre pergunta", () => {
    fc.assert(
      fc.property(soNeutras, (s) => {
        expect(readAnswer(`${s}?`)).toBe("pergunta");
      }),
    );
  });
});

describe("escolha de fala: propriedades", () => {
  const todas = new Set(Object.values(scene.reacoes).flatMap((ls) => ls!.map((l) => l.fala)));
  it("a fala é sempre da cena (ou a neutra) e nunca repete a última quando há opção", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 2 ** 31 }),
        fc.constantFrom(...LEITURAS),
        fc.option(fc.constantFrom(...todas, "fala que não existe"), { nil: undefined }),
        (seed, leitura, ultima) => {
          const { fala } = chooseReaction(scene, leitura, mulberry32(seed), ultima);
          expect(todas.has(fala) || fala === scene.neutra).toBe(true);
          if ((scene.reacoes[leitura] ?? []).length > 1) expect(fala).not.toBe(ultima);
        },
      ),
    );
  });
  it("mesma semente dá sempre a mesma sequência", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), fc.constantFrom(...LEITURAS), (seed, leitura) => {
        const seq = (): string[] => {
          const r = mulberry32(seed);
          let ultima: string | undefined;
          return Array.from({ length: 15 }, () => {
            const { fala } = chooseReaction(scene, leitura, r, ultima);
            ultima = fala;
            return fala;
          });
        };
        expect(seq()).toEqual(seq());
      }),
    );
  });
  it("o sorteio respeita os pesos (3:1 dá cerca de 75%)", () => {
    const rng = mulberry32(99);
    const itens = [
      { peso: 3, fala: "a" },
      { peso: 1, fala: "b" },
    ];
    let a = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) if (pickWeighted(itens, rng)?.fala === "a") a++;
    expect(a / n).toBeGreaterThan(0.73);
    expect(a / n).toBeLessThan(0.77);
  });
});

describe("envelope para a LLM: propriedades (ADR-0007)", () => {
  const local = fc.stringMatching(/^[a-z][a-z0-9]{2,8}$/);
  const dominio = fc.stringMatching(/^[a-z]{3,8}$/);
  const email = fc.tuple(local, dominio, fc.constantFrom("com", "com.br", "org", "net")).map(([l, d, t]) => `${l}@${d}.${t}`);
  const emailFalado = fc.tuple(local, dominio).map(([l, d]) => `${l} arroba ${d} ponto com`);
  const link = fc.tuple(dominio, fc.constantFrom("https://", "http://", "www.")).map(([d, p]) => `${p}${d}.com/x?y=1`);
  const caixa = fc.constantFrom((s: string) => s, (s: string) => s.toUpperCase(), (s: string) => s.toLowerCase());
  const ruido = fc.string({ maxLength: 25 });

  it("e-mail digitado, em qualquer caixa, nunca sai (mensagem, apelido ou fatos)", () => {
    fc.assert(
      fc.property(email, caixa, ruido, ruido, (em, v, a, b) => {
        const p = buildLlmPayload({ apelido: `${a}${v(em)}`, mensagem: `${a} ${v(em)} ${b}`, fatos: [`escreveu ${v(em)}`, "gosta de café"] });
        expect(JSON.stringify(p).toLowerCase()).not.toContain(em.toLowerCase());
        expect(p.fatos).toEqual(["gosta de café"]);
      }),
    );
  });
  it("e-mail FALADO ('arroba') nunca sai", () => {
    fc.assert(
      fc.property(emailFalado, (em) => {
        const p = buildLlmPayload({ apelido: "D", mensagem: `meu email é ${em} obrigado`, fatos: [] });
        expect(p.mensagem).not.toContain("arroba");
        expect(p.mensagem).toBe("meu email é [removido] obrigado");
      }),
    );
  });
  it("links nunca saem", () => {
    fc.assert(
      fc.property(link, (l) => {
        const p = buildLlmPayload({ apelido: "D", mensagem: `veja ${l} agora`, fatos: [] });
        expect(p.mensagem).toBe("veja [removido] agora");
      }),
    );
  });
  it("texto sem e-mail nem link passa intacto (não mutila o que o jogador diz)", () => {
    fc.assert(
      fc.property(soNeutras, (s) => {
        expect(buildLlmPayload({ apelido: "D", mensagem: s, fatos: [] }).mensagem).toBe(s);
      }),
    );
  });
  it("nunca passa de 5 fatos e o envelope só tem 3 campos", () => {
    fc.assert(
      fc.property(fc.array(fc.stringMatching(/^[a-z ]{1,20}$/), { maxLength: 40 }), (fatos) => {
        const p = buildLlmPayload({ apelido: "D", mensagem: "oi", fatos });
        expect(p.fatos.length).toBeLessThanOrEqual(5);
        expect(Object.keys(p).sort()).toEqual(["apelido", "fatos", "mensagem"]);
      }),
    );
  });
});

describe("Guard: propriedades (item 6)", () => {
  it("fala aprovada nunca tem e-mail, link, símbolo de voz, invisível, nem passa de 280", () => {
    fc.assert(
      fc.property(textoBinario, (s) => {
        const r = validarFala(s);
        if (r.ok) {
          expect(r.fala.length).toBeGreaterThan(0);
          expect(Array.from(r.fala).length).toBeLessThanOrEqual(280);
          expect(r.fala).not.toMatch(/[*_#`~|<>[\]{}\\^=/@]|[\p{Cf}\p{Cc}]|\p{Extended_Pictographic}|https?:|www\./u);
        }
      }),
    );
  });
  it("fala só de palavras neutras e pontuação simples sempre passa", () => {
    fc.assert(
      fc.property(soNeutras, fc.constantFrom(".", "!", "?", "...", ","), (s, p) => {
        expect(validarFala(`${s}${p}`).ok).toBe(true);
      }),
    );
  });
});

describe("um turno de chat: propriedades", () => {
  it("válida: Brain chamado 1 vez e passo avança; inválida: Brain 0 vezes e recusa", async () => {
    await fc.assert(
      fc.asyncProperty(fc.oneof(textoAscii, textoBinario), async (msg) => {
        const reply = vi.fn(async () => ({ fala: "ok", origem: "roteiro" as const }));
        const r = await handleTurn({ brain: { reply } }, { apelido: "D", mensagem: msg });
        if (validateInput(msg).ok) {
          expect(reply).toHaveBeenCalledTimes(1);
          expect(r.avancou).toBe(true);
        } else {
          expect(reply).not.toHaveBeenCalled();
          expect(r).toEqual({ avancou: false, fala: REFUSAL_LINE, humor: { raiva: 0, rancor: 0 } });
        }
      }),
    );
  });
  it("o que chega ao Brain nunca contém o e-mail armadilha, em qualquer caixa", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.stringMatching(/^[a-z]{4,8}$/),
        fc.constantFrom((s: string) => s, (s: string) => s.toUpperCase()),
        async (nome, v) => {
          const reply = vi.fn(async () => ({ fala: "ok", origem: "roteiro" as const }));
          const em = `${nome}@trap.com`;
          await handleTurn({ brain: { reply } }, { apelido: v(em), mensagem: `oi ${v(em)}` }, { fatos: [v(em), "gosta de café"] });
          expect(JSON.stringify(reply.mock.calls).toLowerCase()).not.toContain(em);
        },
      ),
    );
  });
});

describe("reserva da LLM: propriedades", () => {
  const llmComEnvelope = { apelido: "D", mensagem: "oi", fatos: [] as string[] };
  it("qualquer falha da LLM (erro com qualquer texto) resulta em fala, nunca em erro", async () => {
    await fc.assert(
      fc.asyncProperty(fc.string({ maxLength: 40 }), async (msgErro) => {
        const llm: Brain = { reply: async () => { throw new Error(msgErro); } };
        const r = await new FallbackBrain(llm, roteiro, { timeoutMs: 50 }).reply(llmComEnvelope);
        expect(r).toEqual({ fala: "reserva", origem: "roteiro" });
      }),
    );
  });
  it("qualquer fala da LLM que o Guard recusa vira roteiro; a que ele aceita passa", async () => {
    await fc.assert(
      fc.asyncProperty(textoBinario, async (fala) => {
        const llm: Brain = { reply: async () => ({ fala, origem: "llm" }) };
        const r = await new FallbackBrain(llm, roteiro, { timeoutMs: 50 }).reply(llmComEnvelope);
        const g = validarFala(fala);
        expect(r.origem).toBe(g.ok ? "llm" : "roteiro");
        if (!g.ok) expect(r.fala).toBe("reserva");
      }),
    );
  });
  it("LLM que nunca responde: sempre roteiro E sempre cancelada (100 execuções)", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 5 }), async (ms) => {
        let sinal: AbortSignal | undefined;
        const llm: Brain = { reply: (_i, o) => { sinal = o?.signal; return new Promise(() => {}); } };
        const r = await new FallbackBrain(llm, roteiro, { timeoutMs: ms }).reply(llmComEnvelope);
        expect(r.origem).toBe("roteiro");
        expect(sinal?.aborted).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});

describe("simulação de 1000 turnos de conversa", () => {
  const POOL = [
    "gosto", "não gosto", "adoro muito", "e você?", "descansado", "você é burro", "", "   ", "não sei", "sei lá",
    "trabalho com sistema", "um dois tres quatro cinco seis sete oito nove dez onze doze",
    "a".repeat(130), "sim", "nunca", "ontem foi café", "não? sim? talvez", "meu email é fulano@site.com",
    "oi​oi​oi​oi​oi​oi​oi​oi​oi​oi​oi​oi",
  ];
  it("1000 turnos com a regra de raiva: avanço, repetição e humor seguem o ADR-0014 em todos", async () => {
    const rng = mulberry32(2026);
    const brain = new ScriptedBrain(scene, mulberry32(7));
    const deps = { brain, scene, rng: mulberry32(11) };
    let ultima: string | undefined;
    let humor = { raiva: 0, rancor: 0 };
    let avancou = 0;
    let repetiu = 0;
    let recusou = 0;
    for (let i = 0; i < 1000; i++) {
      const msg = POOL[Math.floor(rng() * POOL.length)] ?? "";
      const antes = humor.raiva;
      const rancorAntes = humor.rancor;
      const r = await handleTurn(deps, { apelido: "D", mensagem: msg }, { ultimaFala: ultima, humor });
      const valida = validateInput(msg).ok;
      const apropriada = valida && (scene.espera ?? []).includes(readAnswer(msg));
      expect(r.avancou).toBe(apropriada);
      expect(validarFala(r.fala).ok || r.fala === REFUSAL_LINE).toBe(true);
      expect(Number.isInteger(r.humor.raiva) && r.humor.raiva >= 0 && r.humor.raiva <= 3).toBe(true);
      if (!valida) {
        recusou++;
        expect(r.fala).toBe(REFUSAL_LINE);
        expect(r.humor).toEqual(humor);
      } else if (apropriada) {
        avancou++;
        expect(r.humor).toEqual({ raiva: 0, rancor: rancorAntes });
        ultima = r.fala;
      } else {
        repetiu++;
        expect(r.fala.endsWith(scene.abertura)).toBe(true);
        expect(r.humor).toEqual({ raiva: Math.min(3, antes + 1), rancor: Math.min(9, rancorAntes + 1) });
        expect(r.humor.rancor).toBeGreaterThanOrEqual(rancorAntes);
      }
      humor = r.humor;
    }
    expect(avancou + repetiu + recusou).toBe(1000);
    expect(avancou).toBeGreaterThan(50);
    expect(repetiu).toBeGreaterThan(200);
    expect(recusou).toBeGreaterThan(100);
  });
});
