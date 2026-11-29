import { describe, expect, it } from "vitest";
import { mulberry32 } from "../src/domain/rng";
import { chooseReaction, linhasDoTom, proximaCena, validarRoteiro, type Scene } from "../src/domain/scene";
import { exemploTrabalho as scene } from "../src/brain/scenes/exemplo-trabalho";

describe("escolha de fala (ADR-0010)", () => {
  it("mesma semente, mesma conversa", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 20 }, () => chooseReaction(scene, "concorda", a).fala);
    const seqB = Array.from({ length: 20 }, () => chooseReaction(scene, "concorda", b).fala);
    expect(seqA).toEqual(seqB);
  });
  it("nunca repete a última fala", () => {
    const rng = mulberry32(7);
    let last: string | undefined;
    for (let i = 0; i < 200; i++) {
      const { fala } = chooseReaction(scene, "discorda", rng, last);
      expect(fala).not.toBe(last);
      last = fala;
    }
  });
  it("sem fala para a leitura, usa a neutra", () => {
    const r = chooseReaction(scene, "pergunta", mulberry32(1));
    expect(r).toEqual({ fala: "Hm. Continue.", tipo: "neutra" });
  });
  it("variam falas com sementes diferentes", () => {
    const set = new Set<string>();
    for (let s = 1; s <= 30; s++) set.add(chooseReaction(scene, "concorda", mulberry32(s)).fala);
    expect(set.size).toBeGreaterThan(1);
  });
});

describe("tom das falas (ADR-0015)", () => {
  const cena: Scene = {
    id: "t", abertura: "?", neutra: "neutra",
    reacoes: {
      concorda: [
        { peso: 1, tipo: "concordar", fala: "normal A" },
        { peso: 1, tipo: "concordar", fala: "normal B" },
        { peso: 1, tipo: "concordar", tom: "passivo-agressivo", fala: "passivo A" },
        { peso: 1, tipo: "concordar", tom: "passivo-agressivo", fala: "passivo B" },
      ],
      discorda: [{ peso: 1, tipo: "discordar", fala: "so normal" }],
    },
  };
  it("tom passivo escolhe só falas passivas; tom normal nunca escolhe passiva (1000 sementes)", () => {
    for (let seed = 1; seed <= 1000; seed++) {
      expect(chooseReaction(cena, "concorda", mulberry32(seed), undefined, "passivo-agressivo").fala).toMatch(/^passivo/);
      expect(chooseReaction(cena, "concorda", mulberry32(seed), undefined, "normal").fala).toMatch(/^normal/);
      expect(chooseReaction(cena, "concorda", mulberry32(seed)).fala).toMatch(/^normal/);
    }
  });
  it("sem fala do tom para a leitura, cai nas normais", () => {
    expect(chooseReaction(cena, "discorda", mulberry32(3), undefined, "passivo-agressivo").fala).toBe("so normal");
  });
  it("não repete a última fala dentro do tom", () => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(chooseReaction(cena, "concorda", mulberry32(seed), "passivo A", "passivo-agressivo").fala).toBe("passivo B");
    }
  });
  it("linhasDoTom: falas sem tom contam como normais", () => {
    const l = linhasDoTom(cena.reacoes.concorda!, "normal");
    expect(l.map((x) => x.fala)).toEqual(["normal A", "normal B"]);
  });
});

describe("validarRoteiro (T9)", () => {
  const base = (id: string, extra: Partial<Scene> = {}): Scene => ({
    id,
    abertura: "?",
    neutra: "ok",
    reacoes: {},
    ...extra,
  });

  it("aceita roteiro valido com condicao apontando para campo anterior", () => {
    const r: Scene[] = [
      base("c1", { campo: { id: "c1", tipo: "sim-nao" } }),
      base("c2", { condicao: { campo: "c1", igual: "sim" }, campo: { id: "c2", tipo: "dia-mes" } }),
    ];
    expect(() => validarRoteiro(r)).not.toThrow();
  });

  it("rejeita ids repetidos, condicao para cena posterior e valor impossivel", () => {
    expect(() => validarRoteiro([base("a"), base("a")])).toThrow(/repetido/);
    expect(() =>
      validarRoteiro([
        base("c2", { condicao: { campo: "c1", igual: "sim" } }),
        base("c1", { campo: { id: "c1", tipo: "sim-nao" } }),
      ]),
    ).toThrow(/inexistente ou posterior/);
    expect(() =>
      validarRoteiro([
        base("c1", { campo: { id: "c1", tipo: "sim-nao" } }),
        base("c2", { condicao: { campo: "c1", igual: "homens" } }),
      ]),
    ).toThrow(/valor impossivel/);
  });

  it("proximaCena pula condicional nao atendida, entra quando atende e para no fim", () => {
    const r: Scene[] = [
      base("c1", { campo: { id: "c1", tipo: "sim-nao" } }),
      base("c2", { condicao: { campo: "c1", igual: "sim" }, campo: { id: "c2", tipo: "dia-mes" } }),
      base("c3"),
    ];
    expect(proximaCena(r, 1, { c1: { campo: "c1", valor: "nao" } })).toBe(2);
    expect(proximaCena(r, 1, { c1: { campo: "c1", valor: "sim" } })).toBe(1);
    expect(proximaCena(r, 3, {})).toBe(3);
  });
});
