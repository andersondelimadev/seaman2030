import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { ID_CAMPO } from "../src/brain/scenes/dia1-cadastro";
import {
  MODELOS_CASAL,
  MODELOS_RELACAO,
  MODELOS_TRIO,
  montarFalaCasal,
  montarFalaRelacao,
  montarFalaTrio,
} from "../src/brain/scenes/falas-signos";
import { handleTurn } from "../src/chat/handleTurn";
import { validarFala } from "../src/domain/guard";
import { mulberry32 } from "../src/domain/rng";
import {
  elementoDe,
  lerTrio,
  relacaoEntre,
  signoDe,
  SIGNOS_ORDEM,
  type RelacaoSignos,
  type Signo,
  type TrioSignos,
} from "../src/domain/signos";

const HOJE = { ano: 2026, mes: 11, dia: 29 };

function espiao() {
  const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
  const brain: Brain = { reply };
  return { brain, reply };
}

describe("signoDe — todas as 12 fronteiras e 29/02", () => {
  it.each<[number, number, Signo, number, number, Signo]>([
    [19, 1, "Capricórnio", 20, 1, "Aquário"],
    [18, 2, "Aquário", 19, 2, "Peixes"],
    [20, 3, "Peixes", 21, 3, "Áries"],
    [19, 4, "Áries", 20, 4, "Touro"],
    [20, 5, "Touro", 21, 5, "Gêmeos"],
    [20, 6, "Gêmeos", 21, 6, "Câncer"],
    [22, 7, "Câncer", 23, 7, "Leão"],
    [22, 8, "Leão", 23, 8, "Virgem"],
    [22, 9, "Virgem", 23, 9, "Libra"],
    [22, 10, "Libra", 23, 10, "Escorpião"],
    [21, 11, "Escorpião", 22, 11, "Sagitário"],
    [21, 12, "Sagitário", 22, 12, "Capricórnio"],
  ])("fronteira %i/%i (%s) -> %i/%i (%s)", (d1, m1, s1, d2, m2, s2) => {
    expect(signoDe(d1, m1)).toBe(s1);
    expect(signoDe(d2, m2)).toBe(s2);
  });

  it("29/02 vale como Peixes", () => {
    expect(signoDe(29, 2)).toBe("Peixes");
  });

  it("propriedade: toda data valida do ano bissexto tem exatamente 1 signo valido", () => {
    const diasMes = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 31 }),
        (mes, d) => {
          const dia = ((d - 1) % diasMes[mes - 1]!) + 1;
          const s = signoDe(dia, mes);
          expect(SIGNOS_ORDEM).toContain(s);
          expect(["fogo", "terra", "ar", "agua"]).toContain(elementoDe(s));
        },
      ),
      { numRuns: 500, seed: 20261129 },
    );
  });
});

describe("relacaoEntre e lerTrio", () => {
  it("relacoes sao simetricas para todos os pares de signos", () => {
    for (const a of SIGNOS_ORDEM) {
      for (const b of SIGNOS_ORDEM) {
        expect(relacaoEntre(a, b)).toBe(relacaoEntre(b, a));
      }
    }
  });

  it("opostos tem precedencia sobre combinam", () => {
    expect(relacaoEntre("Áries", "Libra")).toBe("opostos");
    expect(relacaoEntre("Touro", "Escorpião")).toBe("opostos");
    expect(relacaoEntre("Áries", "Gêmeos")).toBe("combinam");
    expect(relacaoEntre("Áries", "Leão")).toBe("mesmo-elemento");
    expect(relacaoEntre("Áries", "Câncer")).toBe("atrito");
  });

  it("lerTrio cobre todos-iguais, dois-iguais, todos-diferentes e incompleto (0, 1, 2)", () => {
    expect(lerTrio([])).toBe("incompleto");
    expect(lerTrio(["Áries"])).toBe("incompleto");
    expect(lerTrio(["Áries", "Leão", null])).toBe("incompleto");
    expect(lerTrio(["Áries", "Áries", "Áries"])).toBe("todos-iguais");
    expect(lerTrio(["Áries", "Áries", "Touro"])).toBe("dois-iguais");
    expect(lerTrio(["Áries", "Touro", "Peixes"])).toBe("todos-diferentes");
  });
});

describe("falas de signos e Guard", () => {
  it("todos os modelos de relacao, casal e trio passam no Guard", () => {
    const relacoes: RelacaoSignos[] = ["mesmo-elemento", "combinam", "atrito", "opostos"];
    const trios: TrioSignos[] = ["todos-iguais", "dois-iguais", "todos-diferentes", "incompleto"];
    for (const tom of ["normal", "passivo-agressivo"] as const) {
      for (const rel of relacoes) {
        expect(MODELOS_RELACAO[tom][rel]).toHaveLength(3);
        expect(MODELOS_CASAL[tom][rel]).toHaveLength(3);
        for (let i = 0; i < 3; i++) {
          const r = () => i / 3;
          const relacaoFala = montarFalaRelacao("Peixes", "Áries", "o seu pai", rel, tom, r);
          const casalFala = montarFalaCasal("Peixes", "Libra", rel, tom, r);
          expect(relacaoFala).not.toMatch(/[{}]/);
          expect(casalFala).not.toMatch(/[{}]/);
          expect(validarFala(relacaoFala).ok).toBe(true);
          expect(validarFala(casalFala).ok).toBe(true);
        }
      }
      for (const t of trios) {
        expect(MODELOS_TRIO[tom][t].length).toBeGreaterThanOrEqual(1);
        for (let i = 0; i < MODELOS_TRIO[tom][t].length; i++) {
          expect(validarFala(montarFalaTrio(t, tom, () => i / MODELOS_TRIO[tom][t].length)).ok).toBe(true);
        }
      }
    }
  });
});

describe("integracao de signos no handleTurn", () => {
  const cenaPai = {
    id: ID_CAMPO.pai,
    abertura: "E seu pai?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: ID_CAMPO.pai, tipo: "dia-mes" as const, dono: "pai" as const },
    confirmacoes: ["Anotado."],
    semDado: ["Sem problema."],
    repete: [["Diga dia e mes."]],
  };
  const cenaConjugeNasc = {
    id: ID_CAMPO.conjugeNasc,
    abertura: "E o seu conjuge?",
    neutra: "Certo.",
    reacoes: {},
    condicao: { campo: ID_CAMPO.conjuge, igual: "sim" as const },
    campo: { id: ID_CAMPO.conjugeNasc, tipo: "dia-mes" as const, dono: "conjuge" as const },
    confirmacoes: ["Anotado."],
    semDado: ["Sem problema."],
    repete: [["Diga dia e mes."]],
  };

  it("gera fala de conexao usando ficha do jogador sem chamar Brain", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "21/03/1960" },
      { ficha: { "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } } } },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toContain("Áries");
    expect(r.fala).toContain("Peixes");
    expect(validarFala(r.fala).ok).toBe(true);
    expect(reply).not.toHaveBeenCalled();
  });

  it("usa modelo de casal para nascimento-conjuge", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaConjugeNasc, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "25/09" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 25, mes: 3, ano: 1995 } },
          conjuge: { campo: "conjuge", valor: "sim" },
        },
      },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toContain("Libra");
    expect(r.fala).toContain("Áries");
  });

  it("desconhecido e recusou nao geram signo", async () => {
    const { brain } = espiao();
    const desc = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "não sei" },
      { ficha: { "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } } } },
    );
    expect(desc.fala).toBe("Sem problema.");
  });

  it("trio na cena nascimento-mae: completo (3 tipos), pai desconhecido, mae recusou, menor bloqueado e ignora conjuge", async () => {
    const { brain } = espiao();
    const cenaMae = {
      id: ID_CAMPO.mae,
      abertura: "E sua mae?",
      neutra: "Certo.",
      reacoes: {},
      campo: { id: ID_CAMPO.mae, tipo: "dia-mes" as const, dono: "mae" as const },
      confirmacoes: ["Anotado."],
      semDado: ["Sem problema."],
      repete: [["Diga dia e mes."]],
    };
    const cenaJog = {
      id: ID_CAMPO.jogador,
      abertura: "Quando nasceu?",
      neutra: "Certo.",
      reacoes: {},
      campo: { id: ID_CAMPO.jogador, tipo: "data-completa" as const, dono: "jogador" as const, obrigatorio: true, idadeMinima: 16 },
      confirmacoes: ["Anotado."],
      recusaIdade: ["Novo demais."],
      repete: [["Diga data."]],
    };

    // 1) todos-iguais (todos Peixes)
    const rIguais = await handleTurn(
      { brain, scene: cenaMae, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "10/03" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } },
          "nascimento-pai": { campo: "nascimento-pai", dono: "pai", valor: { dia: 20, mes: 2 } },
        },
      },
    );
    expect(rIguais.fala).toContain(MODELOS_TRIO.normal["todos-iguais"][0]!);

    // 2) dois-iguais (jogador Peixes, pai Peixes, mae Aries)
    const rDois = await handleTurn(
      { brain, scene: cenaMae, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "25/03" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } },
          "nascimento-pai": { campo: "nascimento-pai", dono: "pai", valor: { dia: 20, mes: 2 } },
        },
      },
    );
    expect(rDois.fala).toContain(MODELOS_TRIO.normal["dois-iguais"][0]!);

    // 3) todos-diferentes (jogador Peixes, pai Touro, mae Leao)
    const rDif = await handleTurn(
      { brain, scene: cenaMae, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "01/08" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } },
          "nascimento-pai": { campo: "nascimento-pai", dono: "pai", valor: { dia: 25, mes: 4 } },
        },
      },
    );
    expect(rDif.fala).toContain(MODELOS_TRIO.normal["todos-diferentes"][0]!);

    // 4) pai desconhecido (mesmo com conjuge na ficha) -> incompleto
    const rPaiDesc = await handleTurn(
      { brain, scene: cenaMae, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "01/08" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } },
          "nascimento-pai": { campo: "nascimento-pai", dono: "pai", valor: null, motivo: "desconhecido" },
          "nascimento-conjuge": { campo: "nascimento-conjuge", dono: "conjuge", valor: { dia: 15, mes: 3 } },
        },
      },
    );
    expect(rPaiDesc.fala).toContain(MODELOS_TRIO.normal.incompleto[0]!);

    // 5) mae recusou -> incompleto
    const rMaeRec = await handleTurn(
      { brain, scene: cenaMae, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "prefiro não dizer" },
      {
        ficha: {
          "nascimento-jogador": { campo: "nascimento-jogador", dono: "jogador", valor: { dia: 15, mes: 3, ano: 1995 } },
          "nascimento-pai": { campo: "nascimento-pai", dono: "pai", valor: { dia: 25, mes: 4 } },
        },
      },
    );
    expect(rMaeRec.fala).toContain(MODELOS_TRIO.normal.incompleto[0]!);

    // 6) menor bloqueado -> nada de trio
    const rMenor = await handleTurn(
      { brain, scene: cenaJog, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "15/03/2015" },
    );
    expect(rMenor.bloqueado).toBe(true);
    expect(rMenor.fala).toBe("Novo demais.");
  });
});
