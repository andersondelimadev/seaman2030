// Testes de propriedade: o computador gera milhares de entradas e confere regras que SEMPRE valem.
// Semente fixa = reproduzível. Se falhar, o fast-check mostra o menor exemplo que quebra.
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import type { Brain } from "../src/brain/brain";
import { FallbackBrain } from "../src/brain/fallback";
import { ScriptedBrain } from "../src/brain/scripted";
import { exemploTrabalho as scene } from "../src/brain/scenes/exemplo-trabalho";
import { handleTurn } from "../src/chat/handleTurn";
import { countWords, REFUSAL_LINE, validateInput } from "../src/domain/input";
import { buildLlmPayload } from "../src/domain/payload";
import { mulberry32, pickWeighted } from "../src/domain/rng";
import { readAnswer } from "../src/domain/reader";
import { chooseReaction, type Reading } from "../src/domain/scene";

fc.configureGlobal({ numRuns: 1000, seed: 20261128 });

const LEITURAS: Reading[] = ["concorda", "discorda", "pergunta", "vago", "ofensivo"];
const palavra = fc.stringMatching(/^[a-zA-Z]{1,8}$/);
const separador = fc.constantFrom(" ", "  ", "\n", "\t");
const frase = fc
  .tuple(fc.array(palavra, { minLength: 0, maxLength: 25 }), separador)
  .map(([ws, sep]) => ws.join(sep));
const textoQualquer = fc.oneof(fc.string({ unit: "binary", maxLength: 200 }), frase);
const NEUTRAS = ["trabalho", "sistema", "descansado", "cansado", "casa", "hoje", "ontem", "cafe", "musica"];
const soNeutras = fc.array(fc.constantFrom(...NEUTRAS), { minLength: 1, maxLength: 8 }).map((w) => w.join(" "));

describe("limite de entrada: propriedades", () => {
  it("ok se, e somente se, não vazio, até 120 caracteres e até 10 palavras", () => {
    fc.assert(
      fc.property(textoQualquer, (s) => {
        const t = s.trim();
        const palavras = (t.match(/\S+/g) ?? []).length; // outro jeito de contar (oráculo)
        const esperado = t !== "" && t.length <= 120 && palavras <= 10;
        expect(validateInput(s).ok).toBe(esperado);
      }),
    );
  });
  it("de 1 a 10 palavras curtas sempre passa", () => {
    fc.assert(
      fc.property(fc.array(palavra, { minLength: 1, maxLength: 10 }), (ws) => {
        expect(validateInput(ws.join(" ")).ok).toBe(true);
      }),
    );
  });
  it("de 11 a 40 palavras sempre é recusada", () => {
    fc.assert(
      fc.property(fc.array(palavra, { minLength: 11, maxLength: 40 }), (ws) => {
        expect(validateInput(ws.join(" ")).ok).toBe(false);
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
  it("countWords concorda com o oráculo", () => {
    fc.assert(
      fc.property(textoQualquer, (s) => {
        expect(countWords(s)).toBe((s.match(/\S+/g) ?? []).length);
      }),
    );
  });
});

describe("leitura da resposta: propriedades", () => {
  it("nunca lança erro e sempre devolve uma leitura válida, sempre a mesma", () => {
    fc.assert(
      fc.property(fc.string({ unit: "binary", maxLength: 300 }), (s) => {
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
          const opcoes = scene.reacoes[leitura] ?? [];
          if (opcoes.length > 1) expect(fala).not.toBe(ultima);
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

describe("privacidade do payload: propriedades", () => {
  const email = fc.stringMatching(/^[a-z]{3,8}@[a-z]{3,8}\.com$/);
  const nome = fc.stringMatching(/^[A-Z][a-z]{3,8} [A-Z][a-z]{3,8}$/);
  const variar = fc.constantFrom((s: string) => s, (s: string) => s.toUpperCase(), (s: string) => s.toLowerCase());
  it("o payload nunca contém e-mail nem nome do Google, nem nas falas, fatos ou mensagem", () => {
    fc.assert(
      fc.property(
        email,
        nome,
        variar,
        fc.array(fc.string({ maxLength: 30 }), { maxLength: 12 }),
        fc.string({ maxLength: 30 }),
        (em, no, v, ruido, extra) => {
          const perfil = { apelido: "Dedé", email: em, nomeGoogle: no };
          const fatos = [...ruido, `escreveu ${v(em)}`, `${v(no)} gosta de café`, extra];
          const mensagem = `meu e-mail é ${v(em)} e me chamo ${v(no)}`;
          const texto = JSON.stringify(buildLlmPayload(perfil, mensagem, fatos)).toLowerCase();
          expect(texto).not.toContain(em.toLowerCase());
          expect(texto).not.toContain(no.toLowerCase());
        },
      ),
    );
  });
  it("nunca passa de 5 fatos", () => {
    fc.assert(
      fc.property(fc.array(fc.string({ maxLength: 20 }), { maxLength: 40 }), (fatos) => {
        const p = buildLlmPayload({ apelido: "D", email: "x@y.com", nomeGoogle: "Fulano Tal" }, "oi", fatos);
        expect(p.fatos.length).toBeLessThanOrEqual(5);
      }),
    );
  });
});

describe("um turno de chat: propriedades", () => {
  it("válida: Brain chamado 1 vez e passo avança; inválida: Brain 0 vezes e recusa", async () => {
    await fc.assert(
      fc.asyncProperty(textoQualquer, async (msg) => {
        const reply = vi.fn(async () => ({ fala: "ok", origem: "roteiro" as const }));
        const brain: Brain = { reply };
        const r = await handleTurn({ brain }, { apelido: "D", mensagem: msg });
        if (validateInput(msg).ok) {
          expect(reply).toHaveBeenCalledTimes(1);
          expect(r.avancou).toBe(true);
        } else {
          expect(reply).not.toHaveBeenCalled();
          expect(r).toEqual({ avancou: false, fala: REFUSAL_LINE });
        }
      }),
    );
  });
});

describe("reserva da LLM: propriedades", () => {
  const roteiro: Brain = { reply: async () => ({ fala: "reserva", origem: "roteiro" }) };
  it("qualquer falha da LLM (erro com qualquer texto, ou valor estranho) resulta em fala, nunca em erro", async () => {
    await fc.assert(
      fc.asyncProperty(fc.string({ maxLength: 40 }), async (msgErro) => {
        const llm: Brain = {
          reply: async () => {
            throw new Error(msgErro);
          },
        };
        const r = await new FallbackBrain(llm, roteiro, 50).reply({ apelido: "D", mensagem: "oi" });
        expect(r).toEqual({ fala: "reserva", origem: "roteiro" });
      }),
      { numRuns: 1000 },
    );
  });
  it("LLM que nunca responde cai no roteiro por timeout (100 execuções)", async () => {
    const llm: Brain = { reply: () => new Promise(() => {}) };
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 5 }), async (ms) => {
        const r = await new FallbackBrain(llm, roteiro, ms).reply({ apelido: "D", mensagem: "oi" });
        expect(r.origem).toBe("roteiro");
      }),
      { numRuns: 100 },
    );
  });
});

describe("simulação de 1000 turnos de conversa", () => {
  const POOL = [
    "gosto", "não gosto", "adoro muito", "e você?", "descansado", "você é burro", "", "   ",
    "trabalho com sistema", "um dois tres quatro cinco seis sete oito nove dez onze doze",
    "a".repeat(130), "sim", "nunca", "ontem foi café", "não? sim? talvez",
  ];
  it("1000 turnos aleatórios: nada quebra, regras de avanço e de repetição valem em todos", async () => {
    const rng = mulberry32(2026);
    const brain = new ScriptedBrain(scene, mulberry32(7));
    let ultima: string | undefined;
    let avancou = 0;
    let recusou = 0;
    for (let i = 0; i < 1000; i++) {
      const msg = POOL[Math.floor(rng() * POOL.length)] ?? "";
      const r = await handleTurn({ brain }, { apelido: "D", mensagem: msg, ultimaFala: ultima });
      expect(r.avancou).toBe(validateInput(msg).ok);
      expect(r.fala.length).toBeGreaterThan(0);
      if (r.avancou) {
        avancou++;
        const opcoes = scene.reacoes[readAnswer(msg)] ?? [];
        if (opcoes.length > 1) expect(r.fala).not.toBe(ultima);
        ultima = r.fala;
      } else {
        recusou++;
        expect(r.fala).toBe(REFUSAL_LINE);
      }
    }
    expect(avancou + recusou).toBe(1000);
    expect(avancou).toBeGreaterThan(300);
    expect(recusou).toBeGreaterThan(100);
  });
});
