import { describe, expect, it } from "vitest";
import { mulberry32 } from "../src/domain/rng";
import { chooseReaction } from "../src/domain/scene";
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
