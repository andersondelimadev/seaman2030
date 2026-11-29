import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { falaDeRepeticao, LIMIAR_PASSIVO, MAX_RAIVA, MAX_RANCOR, proximoHumor, respostaApropriada, tomDoBicho } from "../src/domain/humor";
import { mulberry32 } from "../src/domain/rng";
import type { Reading, Scene } from "../src/domain/scene";

fc.configureGlobal({ numRuns: 1000, seed: 20261129 });

const TODAS: Reading[] = ["concorda", "discorda", "pergunta", "incerto", "vago", "ofensivo"];
const cena = (extra: Partial<Scene>): Scene => ({ id: "t", abertura: "Pergunta?", neutra: "Hm.", reacoes: {}, ...extra });

describe("resposta apropriada (ADR-0014)", () => {
  it("cena sem 'espera' aceita qualquer leitura", () => {
    for (const l of TODAS) expect(respostaApropriada(cena({}), l)).toBe(true);
  });
  it("cena com 'espera' aceita só as leituras listadas", () => {
    const s = cena({ espera: ["concorda", "discorda"] });
    for (const l of TODAS) expect(respostaApropriada(s, l)).toBe(l === "concorda" || l === "discorda");
  });
  it("'espera' vazia não aceita nada", () => {
    for (const l of TODAS) expect(respostaApropriada(cena({ espera: [] }), l)).toBe(false);
  });
});

describe("raiva e rancor: transições", () => {
  const h = (raiva: number, rancor: number) => ({ raiva, rancor });
  it("inapropriada sobe raiva e rancor em 1; apropriada zera a raiva e MANTÉM o rancor", () => {
    expect(proximoHumor(h(0, 0), false)).toEqual(h(1, 1));
    expect(proximoHumor(h(1, 4), false)).toEqual(h(2, 5));
    expect(proximoHumor(h(2, 4), true)).toEqual(h(0, 4));
  });
  it("fronteiras: raiva para em 3 e rancor para em 9", () => {
    expect(MAX_RAIVA).toBe(3);
    expect(MAX_RANCOR).toBe(9);
    expect(proximoHumor(h(3, 8), false)).toEqual(h(3, 9));
    expect(proximoHumor(h(3, 9), false)).toEqual(h(3, 9));
  });
  it("valores corrompidos vindos de fora são normalizados antes de somar", () => {
    expect(proximoHumor(h(99, 99), false)).toEqual(h(3, 9));
    expect(proximoHumor(h(-5, -5), false)).toEqual(h(1, 1));
    expect(proximoHumor(h(Number.NaN, Number.NaN), false)).toEqual(h(1, 1));
    expect(proximoHumor(h(1.7, 4.9), false)).toEqual(h(2, 5));
    expect(proximoHumor(h(Infinity, Infinity), false)).toEqual(h(3, 9));
    expect(proximoHumor(h(2, 99), true)).toEqual(h(0, 9));
  });
  it("estado antigo sem rancor vale 0", () => {
    expect(proximoHumor({ raiva: 1 } as never, false)).toEqual(h(2, 1));
  });
  it("propriedade: raiva = min(3, erros seguidos); rancor = min(9, total de erros) e nunca desce", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { maxLength: 40 }), (apropriadas) => {
        let atual = h(0, 0);
        let seguidos = 0;
        let total = 0;
        for (const ok of apropriadas) {
          const anterior = atual.rancor;
          atual = proximoHumor(atual, ok);
          seguidos = ok ? 0 : seguidos + 1;
          total += ok ? 0 : 1;
          expect(atual.raiva).toBe(Math.min(3, seguidos));
          expect(atual.rancor).toBe(Math.min(9, total));
          expect(atual.rancor).toBeGreaterThanOrEqual(anterior);
        }
      }),
    );
  });
});

describe("tom do bicho (tabela, não switch)", () => {
  it("fronteira: rancor 2 é normal, 3 é passivo-agressivo", () => {
    expect(LIMIAR_PASSIVO).toBe(3);
    expect(tomDoBicho(0)).toBe("normal");
    expect(tomDoBicho(2)).toBe("normal");
    expect(tomDoBicho(3)).toBe("passivo-agressivo");
    expect(tomDoBicho(9)).toBe("passivo-agressivo");
  });
  it("valores esquisitos não quebram: NaN e negativo = normal; enorme = passivo", () => {
    expect(tomDoBicho(Number.NaN)).toBe("normal");
    expect(tomDoBicho(-10)).toBe("normal");
    expect(tomDoBicho(10_000)).toBe("passivo-agressivo");
  });
  it("propriedade: só depende do limiar", () => {
    fc.assert(
      fc.property(fc.integer({ min: -50, max: 50 }), (r) => {
        expect(tomDoBicho(r)).toBe(r >= 3 ? "passivo-agressivo" : "normal");
      }),
    );
  });
});

describe("fala de repetição", () => {
  const s = cena({ abertura: "Gosta?", repete: [["A1", "A2"], ["B1"], ["C1", "C2", "C3"]] });
  it("sempre termina repetindo a pergunta da cena", () => {
    for (let r = 1; r <= 3; r++) expect(falaDeRepeticao(s, r, mulberry32(1)).endsWith("Gosta?")).toBe(true);
  });
  it("usa só frases do nível pedido", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), (seed) => {
        expect(["A1 Gosta?", "A2 Gosta?"]).toContain(falaDeRepeticao(s, 1, mulberry32(seed)));
        expect(falaDeRepeticao(s, 2, mulberry32(seed))).toBe("B1 Gosta?");
        expect(["C1 Gosta?", "C2 Gosta?", "C3 Gosta?"]).toContain(falaDeRepeticao(s, 3, mulberry32(seed)));
      }),
    );
  });
  it("nível fora de 1..3 é ajustado (0 vira 1; 9 vira 3)", () => {
    expect(["A1 Gosta?", "A2 Gosta?"]).toContain(falaDeRepeticao(s, 0, mulberry32(1)));
    expect(["C1 Gosta?", "C2 Gosta?", "C3 Gosta?"]).toContain(falaDeRepeticao(s, 9, mulberry32(1)));
  });
  it("cena sem 'repete': só repete a pergunta", () => {
    expect(falaDeRepeticao(cena({ abertura: "Gosta?" }), 2, mulberry32(1))).toBe("Gosta?");
  });
  it("na cena de exemplo, a raiva 3 nunca usa frase do nível 1", () => {
    const [n1, , n3] = exemploTrabalho.repete ?? [[], [], []];
    for (let seed = 1; seed <= 50; seed++) {
      const f = falaDeRepeticao(exemploTrabalho, 3, mulberry32(seed));
      expect(n3!.some((p) => f.startsWith(p))).toBe(true);
      expect(n1!.some((p) => f.startsWith(p))).toBe(false);
    }
  });
});

describe("repetição com tom", () => {
  const s = cena({ abertura: "Gosta?", repete: [["N1"], ["N2"], ["N3"]], repetePassivo: [["P1"], ["P2"], ["P3"]] });
  it("tom passivo usa repetePassivo do nível; normal usa repete", () => {
    expect(falaDeRepeticao(s, 2, mulberry32(1), "passivo-agressivo")).toBe("P2 Gosta?");
    expect(falaDeRepeticao(s, 2, mulberry32(1), "normal")).toBe("N2 Gosta?");
    expect(falaDeRepeticao(s, 2, mulberry32(1))).toBe("N2 Gosta?");
  });
  it("tom passivo sem repetePassivo (ou nível vazio) cai no normal", () => {
    expect(falaDeRepeticao(cena({ abertura: "G?", repete: [["N1"]] }), 1, mulberry32(1), "passivo-agressivo")).toBe("N1 G?");
    const vazio = cena({ abertura: "G?", repete: [["N1"]], repetePassivo: [[]] });
    expect(falaDeRepeticao(vazio, 1, mulberry32(1), "passivo-agressivo")).toBe("N1 G?");
  });
  it("cena com campo nao duplica abertura depois do prefixo de repeticao", () => {
    const sCampo = cena({
      abertura: "Quando nasceu? Diga dia, mes e ano.",
      campo: { id: "nascimento-jogador", tipo: "data-completa" },
      repete: [["Nao entendi. Diga o dia, o mes e o ano."]],
    });
    expect(falaDeRepeticao(sCampo, 1, mulberry32(1))).toBe("Nao entendi. Diga o dia, o mes e o ano.");
  });
});

describe("proximoHumor com contaRancor: false (ADR-0016)", () => {
  it("sobe raiva mas mantem o rancor quando contaRancor e false", () => {
    expect(proximoHumor({ raiva: 1, rancor: 4 }, false, { contaRancor: false })).toEqual({ raiva: 2, rancor: 4 });
    expect(proximoHumor({ raiva: 3, rancor: 4 }, false, { contaRancor: false })).toEqual({ raiva: 3, rancor: 4 });
  });

  it("padrao continua subindo o rancor", () => {
    expect(proximoHumor({ raiva: 1, rancor: 4 }, false)).toEqual({ raiva: 2, rancor: 5 });
    expect(proximoHumor({ raiva: 1, rancor: 4 }, false, { contaRancor: true })).toEqual({ raiva: 2, rancor: 5 });
  });
});
