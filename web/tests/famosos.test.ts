import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { MODELOS_FAMOSOS, montarFalaFamoso, textoDono } from "../src/brain/scenes/falas-famosos";
import { handleTurn } from "../src/chat/handleTurn";
import famososJson from "../src/data/famosos.json";
import { escolherFamoso, type TabelaFamosos } from "../src/domain/famosos";
import { validarFala } from "../src/domain/guard";
import { mulberry32 } from "../src/domain/rng";

const TABELA: TabelaFamosos = famososJson;
const HOJE = { ano: 2026, mes: 11, dia: 29 };

function espiao() {
  const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
  const brain: Brain = { reply };
  return { brain, reply };
}

describe("escolherFamoso (ADR-0018)", () => {
  it("29/02 existe e devolve pessoa de forma deterministica", () => {
    const a = escolherFamoso(29, 2, mulberry32(1), [], TABELA);
    const b = escolherFamoso(29, 2, mulberry32(1), [], TABELA);
    expect(a).not.toBeNull();
    expect(a).toEqual(b);
  });

  it("dia sem dado devolve null sem quebrar", () => {
    expect(escolherFamoso(15, 3, mulberry32(1), [], {})).toBeNull();
  });

  it("nunca repete na mesma sessao enquanto houver opcao", () => {
    const usados: string[] = [];
    const escolhidos: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = escolherFamoso(15, 3, mulberry32(1), usados, TABELA);
      expect(p).not.toBeNull();
      usados.push(p!.nome);
      escolhidos.push(p!.nome);
    }
    expect(new Set(escolhidos).size).toBe(3);
    expect(escolherFamoso(15, 3, mulberry32(1), usados, TABELA)).toBeNull();
  });
});

describe("modelos de fala de famosos e Guard", () => {
  it("textoDono mapeia pai, mae, conjuge e jogador", () => {
    expect(textoDono("pai")).toBe("o seu pai");
    expect(textoDono("mae")).toBe("a sua mãe");
    expect(textoDono("conjuge")).toBe("o seu cônjuge");
    expect(textoDono("jogador")).toBe("você");
  });

  it("toda combinacao de modelo x tom x amostra de pessoas passa no Guard e inclui dono", () => {
    const amostra = [
      ...TABELA["02-29"]!,
      ...TABELA["03-15"]!,
      ...TABELA["06-21"]!,
      ...TABELA["11-29"]!,
    ];
    for (const tom of ["normal", "passivo-agressivo"] as const) {
      expect(MODELOS_FAMOSOS[tom]).toHaveLength(3);
      for (let i = 0; i < 3; i++) {
        const rngFixo = () => i / 3;
        for (const p of amostra) {
          for (const dono of ["você", "o seu pai", "a sua mãe"]) {
            const fala = montarFalaFamoso(p, dono, tom, rngFixo);
            expect(fala).toContain(dono);
            expect(fala).toContain(p.nome);
            expect(fala).not.toMatch(/[{}]/);
            expect(validarFala(fala).ok).toBe(true);
          }
        }
      }
    }
  });
});

describe("integracao de famosos no handleTurn", () => {
  const cenaJogador = {
    id: "nascimento-jogador",
    abertura: "Quando nasceu?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-jogador", tipo: "data-completa" as const, dono: "jogador" as const, obrigatorio: true, idadeMinima: 16 },
    confirmacoes: ["Anotado."],
    recusaIdade: ["Novo demais."],
    repete: [["Diga data."]],
  };
  const cenaPai = {
    id: "nascimento-pai",
    abertura: "E seu pai?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-pai", tipo: "dia-mes" as const, dono: "pai" as const },
    confirmacoes: ["Anotado."],
    semDado: ["Sem problema."],
    repete: [["Diga dia e mes."]],
  };

  it("anexa fala do famoso na confirmacao de data valida (usando so dia e mes)", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala.startsWith("Anotado.")).toBe(true);
    expect(r.famosoUsado).toBeDefined();
    expect(r.fala).toContain(r.famosoUsado!);
    expect(r.fala).toContain("você");
    expect(validarFala(r.fala).ok).toBe(true);
    expect(reply).not.toHaveBeenCalled();
  });

  it("usa 'o seu pai' como dono na cena nascimento-pai", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1960" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toContain("o seu pai");
  });

  it("dia sem dado faz fallback limpo sem famoso", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toBe("Anotado.");
    expect(r.famosoUsado).toBeUndefined();
  });

  it("sem deps.tabelaFamosos nao anexa famoso (injecao obrigatoria)", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toBe("Anotado.");
    expect(r.famosoUsado).toBeUndefined();
  });

  it("respeita famososUsados para nao repetir na mesma sessao", async () => {
    const { brain } = espiao();
    const r1 = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    const r2 = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03" },
      { famososUsados: [r1.famosoUsado!] },
    );
    expect(r2.famosoUsado).toBeDefined();
    expect(r2.famosoUsado).not.toBe(r1.famosoUsado);
  });

  it("menor bloqueado, recusa e desconhecido nao geram famoso", async () => {
    const { brain, reply } = espiao();
    const menor = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/2015" },
    );
    expect(menor.bloqueado).toBe(true);
    expect(menor.fala).toBe("Novo demais.");
    expect(menor.famosoUsado).toBeUndefined();

    const desc = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "não sei" },
    );
    expect(desc.fala).toBe("Sem problema.");
    expect(desc.famosoUsado).toBeUndefined();

    const rec = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "prefiro não dizer" },
    );
    expect(rec.fala).toBe("Sem problema.");
    expect(rec.famosoUsado).toBeUndefined();
    expect(reply).not.toHaveBeenCalled();
  });

  it("teste-armadilha: Brain nunca recebe nome de famoso nem data", async () => {
    const { brain, reply } = espiao();
    await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(reply).not.toHaveBeenCalled();
  });
});
