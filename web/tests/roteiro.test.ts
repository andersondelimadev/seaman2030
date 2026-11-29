import { describe, expect, it } from "vitest";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { validarFala } from "../src/domain/guard";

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
