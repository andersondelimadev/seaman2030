import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { falaDeRepeticao, MAX_RAIVA, proximoHumor, respostaApropriada } from "../src/domain/humor";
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

describe("raiva: transições", () => {
  it("inapropriada sobe 1; apropriada zera", () => {
    expect(proximoHumor({ raiva: 0 }, false)).toEqual({ raiva: 1 });
    expect(proximoHumor({ raiva: 1 }, false)).toEqual({ raiva: 2 });
    expect(proximoHumor({ raiva: 2 }, false)).toEqual({ raiva: 3 });
    expect(proximoHumor({ raiva: 2 }, true)).toEqual({ raiva: 0 });
  });
  it("fronteira: no teto continua no teto (3 -> 3, nunca 4)", () => {
    expect(MAX_RAIVA).toBe(3);
    expect(proximoHumor({ raiva: 3 }, false)).toEqual({ raiva: 3 });
  });
  it("valores corrompidos vindos de fora são normalizados antes de somar", () => {
    expect(proximoHumor({ raiva: 99 }, false)).toEqual({ raiva: 3 });
    expect(proximoHumor({ raiva: -5 }, false)).toEqual({ raiva: 1 });
    expect(proximoHumor({ raiva: Number.NaN }, false)).toEqual({ raiva: 1 });
    expect(proximoHumor({ raiva: 1.7 }, false)).toEqual({ raiva: 2 });
    expect(proximoHumor({ raiva: Infinity }, false)).toEqual({ raiva: 3 });
  });
  it("propriedade: raiva = min(3, erros seguidos desde o último acerto); sempre entre 0 e 3", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { maxLength: 40 }), (apropriadas) => {
        let h = { raiva: 0 };
        let seguidos = 0;
        for (const ok of apropriadas) {
          h = proximoHumor(h, ok);
          seguidos = ok ? 0 : seguidos + 1;
          expect(h.raiva).toBe(Math.min(3, seguidos));
          expect(h.raiva).toBeGreaterThanOrEqual(0);
          expect(h.raiva).toBeLessThanOrEqual(3);
        }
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
