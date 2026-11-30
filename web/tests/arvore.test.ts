import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { dia1Cadastro } from "../src/brain/scenes/dia1-cadastro";
import { exemploTrabalho as cena } from "../src/brain/scenes/exemplo-trabalho";
import { lacunas, mapearCena, renderizarArvore } from "../src/domain/arvore";
import { falaDeRepeticao } from "../src/domain/humor";
import { mulberry32 } from "../src/domain/rng";
import { chooseReaction, type Reading, type Scene, type Tom } from "../src/domain/scene";

fc.configureGlobal({ numRuns: 300, seed: 20261129 });
const LEITURAS: Reading[] = ["concorda", "discorda", "pergunta", "incerto", "vago", "ofensivo"];
const TONS: Tom[] = ["normal", "passivo-agressivo"];

describe("árvore de roteiros (ADR-0015)", () => {
  const ramos = mapearCena(cena);
  it("tem um ramo de avanço por leitura apropriada e três de repetição por leitura inapropriada, em cada tom", () => {
    const esperado = TONS.length * (2 * 1 + 4 * 3);
    expect(ramos).toHaveLength(esperado);
    for (const tom of TONS) {
      for (const l of LEITURAS) {
        const doPar = ramos.filter((r) => r.tom === tom && r.leitura === l);
        if (l === "concorda" || l === "discorda") {
          expect(doPar).toHaveLength(1);
          expect(doPar[0]!.resultado).toBe("avanca");
        } else {
          expect(doPar.map((r) => r.nivel)).toEqual([1, 2, 3]);
          expect(doPar.every((r) => r.resultado === "repete")).toBe(true);
        }
      }
    }
  });
  it("todo ramo tem pelo menos uma fala possível", () => {
    for (const r of ramos) expect(r.falas.length).toBeGreaterThan(0);
  });
  it("as falas da árvore são exatamente as que o motor pode dizer (avanço)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), fc.constantFrom(...TONS), fc.constantFrom<Reading>("concorda", "discorda"), (seed, tom, l) => {
        const ramo = ramos.find((r) => r.tom === tom && r.leitura === l)!;
        expect(ramo.falas).toContain(chooseReaction(cena, l, mulberry32(seed), undefined, tom).fala);
      }),
    );
  });
  it("as falas da árvore são exatamente as que o motor pode dizer (repetição)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), fc.constantFrom(...TONS), fc.constantFrom(1, 2, 3), (seed, tom, nivel) => {
        const ramo = ramos.find((r) => r.tom === tom && r.nivel === nivel && r.resultado === "repete")!;
        expect(ramo.falas).toContain(falaDeRepeticao(cena, nivel, mulberry32(seed), tom));
      }),
    );
  });
  it("a árvore mostra o conjunto inteiro, não só uma amostra (conjuntos iguais)", () => {
    for (const tom of TONS) {
      for (const nivel of [1, 2, 3]) {
        const ramo = ramos.find((r) => r.tom === tom && r.nivel === nivel)!;
        const vistas = new Set<string>();
        for (let seed = 1; seed <= 300; seed++) vistas.add(falaDeRepeticao(cena, nivel, mulberry32(seed), tom));
        expect(new Set(ramo.falas)).toEqual(vistas);
      }
    }
  });
});

describe("reserva neutra", () => {
  it("leitura apropriada sem reação: a árvore mostra a neutra, e o motor realmente diz a neutra", () => {
    const s: Scene = { id: "s", abertura: "?", neutra: "Hm, neutra.", espera: ["concorda"], repete: [["a"], ["b"], ["c"]], reacoes: {} };
    for (const tom of TONS) {
      const ramo = mapearCena(s).find((r) => r.tom === tom && r.leitura === "concorda")!;
      expect(ramo.falas).toEqual(["Hm, neutra."]);
      expect(chooseReaction(s, "concorda", mulberry32(1), undefined, tom).fala).toBe("Hm, neutra.");
    }
  });
});

describe("lacunas", () => {
  it("a cena de exemplo não tem lacunas", () => {
    expect(lacunas(cena)).toEqual([]);
  });
  it("cena sem 'repete' acusa cada nível sem frase", () => {
    const s: Scene = { id: "s", abertura: "?", neutra: "n", espera: ["concorda"], reacoes: { concorda: [{ peso: 1, tipo: "concordar", fala: "ok" }] } };
    const l = lacunas(s);
    expect(l.some((x) => x.includes("repete nível 1"))).toBe(true);
    expect(l.some((x) => x.includes("repete nível 3"))).toBe(true);
  });
  it("leitura apropriada sem reação é acusada", () => {
    const s: Scene = { id: "s", abertura: "?", neutra: "n", espera: ["concorda", "discorda"], repete: [["a"], ["b"], ["c"]], reacoes: { concorda: [{ peso: 1, tipo: "concordar", fala: "ok" }] } };
    expect(lacunas(s).some((x) => x.includes("discorda"))).toBe(true);
  });
  it("tom passivo sem falas próprias é acusado (cairia no normal em silêncio)", () => {
    const s: Scene = { ...cena, repetePassivo: undefined, reacoes: { concorda: cena.reacoes.concorda!.filter((x) => x.tom !== "passivo-agressivo"), discorda: cena.reacoes.discorda! } };
    const l = lacunas(s);
    expect(l.some((x) => x.includes("passivo-agressivo") && x.includes("concorda"))).toBe(true);
    expect(l.some((x) => x.includes("passivo-agressivo") && x.includes("repete"))).toBe(true);
  });
});

describe("renderizarArvore", () => {
  const texto = renderizarArvore(cena);
  it("mostra a pergunta, os tons, os níveis e as falas", () => {
    expect(texto).toContain(cena.abertura);
    expect(texto).toContain("passivo-agressivo");
    expect(texto).toContain("raiva 3");
    expect(texto).toContain("AVANÇA");
    expect(texto).toContain(cena.repete![2]![0]!);
    expect(texto).toContain(cena.repetePassivo![0]![0]!);
  });
  it("lista as lacunas (nenhuma na cena de exemplo)", () => {
    expect(texto).toContain("Lacunas: nenhuma");
  });
});

describe("cenas de campo em lacunas e mapearCena (T6)", () => {
  const cenaCampoValida: Scene = {
    id: "campo-ok",
    abertura: "Diga seu dado.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "campo-ok", tipo: "sim-nao" },
    confirmacoes: ["Anotado."],
    repete: [["N1"], ["N2"], ["N3"]],
  };

  it("todas as cenas de dia1Cadastro passam em lacunas sem buracos", () => {
    for (const s of dia1Cadastro) {
      expect(lacunas(s)).toEqual([]);
    }
  });

  it("cena de campo completa sem repetePassivo (opcional) passa em lacunas", () => {
    expect(lacunas(cenaCampoValida)).toEqual([]);
  });

  it("aponta cada falta isolada: abertura, repete[3], repetePassivo incompleto e campo sem parser", () => {
    expect(lacunas({ ...cenaCampoValida, abertura: "   " })).toContain("abertura vazia");

    const semNivel3 = lacunas({ ...cenaCampoValida, repete: [["N1"], ["N2"]] });
    expect(semNivel3.some((x) => x.includes("repete nível 3"))).toBe(true);

    const passivoIncompleto = lacunas({ ...cenaCampoValida, repetePassivo: [["P1"], [], ["P3"]] });
    expect(passivoIncompleto.some((x) => x.includes("repete nível 2") && x.includes("passivo-agressivo"))).toBe(true);

    const semParser = lacunas({ ...cenaCampoValida, campo: { id: "x", tipo: "cpf" as never } });
    expect(semParser).toContain("campo sem parser: cpf");
  });

  it("mapearCena mapeia avanco e 3 niveis de repeticao em cena de campo com texto exato", () => {
    const cenaCompleta: Scene = {
      ...cenaCampoValida,
      semDado: ["Sem dado."],
      pulou: ["Pulou."],
    };
    const ramos = mapearCena(cenaCompleta);
    const avancos = ramos.filter((r) => r.resultado === "avanca");
    const repetes = ramos.filter((r) => r.resultado === "repete");
    expect(avancos).toHaveLength(2);
    expect(repetes).toHaveLength(6);

    for (const a of avancos) {
      expect(a.falas).toEqual(["Anotado.", "Sem dado.", "Pulou."]);
    }
    const rN1 = repetes.find((r) => r.tom === "normal" && r.nivel === 1)!;
    expect(rN1.falas).toEqual(["N1"]);

    // sem confirmacoes, cai na neutra
    const semConf = mapearCena({ ...cenaCampoValida, confirmacoes: undefined });
    expect(semConf.find((r) => r.resultado === "avanca")!.falas).toEqual(["Certo."]);
  });
});
