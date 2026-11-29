import { describe, expect, it } from "vitest";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { validarFala } from "../src/domain/guard";
import { falaDeRepeticao } from "../src/domain/humor";
import { mulberry32 } from "../src/domain/rng";

describe("roteiro próprio para voz", () => {
  const falas = [
    exemploTrabalho.abertura,
    exemploTrabalho.neutra,
    ...Object.values(exemploTrabalho.reacoes).flatMap((ls) => (ls ?? []).map((l) => l.fala)),
  ];
  it.each(falas)("fala do roteiro passa no Guard: %s", (fala) => {
    expect(validarFala(fala).ok).toBe(true);
  });
  it("a cena tem reação para 'incerto'", () => {
    expect((exemploTrabalho.reacoes.incerto ?? []).length).toBeGreaterThan(0);
  });
});

describe("cena com espera e repetição (ADR-0014)", () => {
  it("declara o que espera e tem frases de irritação nos 3 níveis", () => {
    expect(exemploTrabalho.espera).toEqual(["concorda", "discorda"]);
    expect(exemploTrabalho.repete).toHaveLength(3);
    for (const nivel of exemploTrabalho.repete ?? []) expect(nivel.length).toBeGreaterThan(0);
  });
  it("toda fala de repetição possível passa no Guard e cabe no limite", () => {
    for (let nivel = 1; nivel <= 3; nivel++) {
      for (let seed = 1; seed <= 100; seed++) {
        const fala = falaDeRepeticao(exemploTrabalho, nivel, mulberry32(seed));
        expect(validarFala(fala).ok).toBe(true);
      }
    }
  });
  it("as frases de cada nível passam no Guard sozinhas", () => {
    for (const p of (exemploTrabalho.repete ?? []).flat()) expect(validarFala(p).ok).toBe(true);
  });
  it("toda fala de repetição passivo-agressiva passa no Guard", () => {
    for (let nivel = 1; nivel <= 3; nivel++) {
      for (let seed = 1; seed <= 100; seed++) {
        expect(validarFala(falaDeRepeticao(exemploTrabalho, nivel, mulberry32(seed), "passivo-agressivo")).ok).toBe(true);
      }
    }
  });
  it("a cena tem falas passivo-agressivas para as leituras apropriadas e para cada nível", () => {
    for (const l of exemploTrabalho.espera ?? []) {
      expect((exemploTrabalho.reacoes[l] ?? []).some((x) => x.tom === "passivo-agressivo")).toBe(true);
    }
    expect(exemploTrabalho.repetePassivo).toHaveLength(3);
    for (const nivel of exemploTrabalho.repetePassivo ?? []) expect(nivel.length).toBeGreaterThan(0);
  });
});
