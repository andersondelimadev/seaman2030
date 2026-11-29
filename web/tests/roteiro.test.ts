import { describe, expect, it } from "vitest";
import { dia1Cadastro } from "../src/brain/scenes/dia1-cadastro";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { IDADE_MINIMA } from "../src/domain/data";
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

describe("dia 1 cadastro: estrutura, dicas de formato e Guard (T4)", () => {
  it("tem as 5 cenas na ordem certa com ids unicos", () => {
    expect(dia1Cadastro.map((s) => s.id)).toEqual([
      "nascimento-jogador",
      "nascimento-pai",
      "nascimento-mae",
      "conjuge",
      "preferencia",
    ]);
    const ids = new Set(dia1Cadastro.map((s) => s.id));
    const campoIds = new Set(dia1Cadastro.map((s) => s.campo?.id));
    expect(ids.size).toBe(5);
    expect(campoIds.size).toBe(5);
    for (const s of dia1Cadastro) expect(s.campo?.id).toBe(s.id);
  });

  it("apenas preferencia e sensivel e tem pulou; apenas nascimento-jogador e obrigatoria com idadeMinima 16 e recusaIdade", () => {
    const sensiveis = dia1Cadastro.filter((s) => s.campo?.sensivel);
    expect(sensiveis.map((s) => s.id)).toEqual(["preferencia"]);
    expect((sensiveis[0]?.pulou ?? []).length).toBeGreaterThan(0);

    const obrigatorias = dia1Cadastro.filter((s) => s.campo?.obrigatorio);
    expect(obrigatorias.map((s) => s.id)).toEqual(["nascimento-jogador"]);

    const comIdade = dia1Cadastro.filter((s) => s.campo?.idadeMinima !== undefined);
    expect(comIdade.map((s) => s.id)).toEqual(["nascimento-jogador"]);
    expect(comIdade[0]?.campo?.idadeMinima).toBe(IDADE_MINIMA);
    expect(IDADE_MINIMA).toBe(16);
    expect((comIdade[0]?.recusaIdade ?? []).length).toBeGreaterThan(0);
  });

  it("toda cena tem confirmacoes e 3 niveis x 2 variantes de repete e repetePassivo", () => {
    for (const s of dia1Cadastro) {
      expect((s.confirmacoes ?? []).length).toBeGreaterThanOrEqual(2);
      expect(s.repete).toHaveLength(3);
      expect(s.repetePassivo).toHaveLength(3);
      for (const nivel of s.repete ?? []) expect(nivel.length).toBeGreaterThanOrEqual(2);
      for (const nivel of s.repetePassivo ?? []) expect(nivel.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("toda fala de repeticao traz a dica de formato da cena", () => {
    const dicasPorCena: Record<string, RegExp[]> = {
      "nascimento-jogador": [/dia/i, /m[eê]s/i, /ano/i],
      "nascimento-pai": [/dia/i, /m[eê]s/i],
      "nascimento-mae": [/dia/i, /m[eê]s/i],
      conjuge: [/sim/i, /n[aã]o/i],
      preferencia: [/homens/i, /mulheres/i, /nenhum/i],
    };
    for (const s of dia1Cadastro) {
      const regexes = dicasPorCena[s.id]!;
      for (const frase of [...(s.repete ?? []).flat(), ...(s.repetePassivo ?? []).flat()]) {
        for (const rx of regexes) {
          expect(frase).toMatch(rx);
        }
      }
    }
  });

  it("toda fala possivel das 5 cenas passa no Guard (em todos os tons e 100 sementes)", () => {
    for (const s of dia1Cadastro) {
      const estaticas = [
        s.abertura,
        s.neutra,
        ...(s.confirmacoes ?? []),
        ...(s.pulou ?? []),
        ...(s.recusaIdade ?? []),
      ];
      for (const f of estaticas) {
        expect(validarFala(f).ok).toBe(true);
      }
      for (const tom of ["normal", "passivo-agressivo"] as const) {
        for (let nivel = 1; nivel <= 3; nivel++) {
          for (let seed = 1; seed <= 100; seed++) {
            const fala = falaDeRepeticao(s, nivel, mulberry32(seed), tom);
            expect(validarFala(fala).ok).toBe(true);
          }
        }
      }
    }
  });
});
