import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { dia1Cadastro, ID_CAMPO } from "../src/brain/scenes/dia1-cadastro";
import { exemploTrabalho } from "../src/brain/scenes/exemplo-trabalho";
import { handleTurn } from "../src/chat/handleTurn";
import { IDADE_MINIMA } from "../src/domain/data";
import { validarFala } from "../src/domain/guard";
import { falaDeRepeticao } from "../src/domain/humor";
import { mulberry32 } from "../src/domain/rng";
import { validarRoteiro } from "../src/domain/scene";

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
  it("tem as 6 cenas na ordem certa com ids unicos e passa em validarRoteiro", () => {
    expect(() => validarRoteiro(dia1Cadastro)).not.toThrow();
    expect(dia1Cadastro.map((s) => s.id)).toEqual([
      ID_CAMPO.jogador,
      ID_CAMPO.pai,
      ID_CAMPO.mae,
      ID_CAMPO.conjuge,
      ID_CAMPO.conjugeNasc,
      ID_CAMPO.preferencia,
    ]);
    const ids = new Set(dia1Cadastro.map((s) => s.id));
    const campoIds = new Set(dia1Cadastro.map((s) => s.campo?.id));
    expect(ids.size).toBe(6);
    expect(campoIds.size).toBe(6);
    for (const s of dia1Cadastro) expect(s.campo?.id).toBe(s.id);
    expect(dia1Cadastro.find((s) => s.id === ID_CAMPO.jogador)?.campo?.dono).toBe("jogador");
    expect(dia1Cadastro.find((s) => s.id === ID_CAMPO.pai)?.campo?.dono).toBe("pai");
    expect(dia1Cadastro.find((s) => s.id === ID_CAMPO.mae)?.campo?.dono).toBe("mae");
    expect(dia1Cadastro.find((s) => s.id === ID_CAMPO.conjugeNasc)?.campo?.dono).toBe("conjuge");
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
      "nascimento-jogador": [/dia/i, /m[eê]s/i, /ano/i, /seu nascimento|quando voc[eê] nasceu|sua data/i],
      "nascimento-pai": [/dia/i, /m[eê]s/i, /n[aã]o sabe/i, /pai/i],
      "nascimento-mae": [/dia/i, /m[eê]s/i, /n[aã]o sabe/i, /m[aã]e/i],
      conjuge: [/sim/i, /n[aã]o/i],
      "nascimento-conjuge": [/dia/i, /m[eê]s/i, /n[aã]o sabe/i, /c[oô]njuge/i],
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

    const pref = dia1Cadastro.find((s) => s.id === "preferencia")!;
    for (const grupo of [pref.repete ?? [], pref.repetePassivo ?? []]) {
      for (const nivel of grupo) {
        expect(nivel.some((f) => /prefiro n[aã]o dizer/i.test(f))).toBe(true);
      }
    }

    const jog = dia1Cadastro.find((s) => s.id === "nascimento-jogador")!;
    for (const grupo of [jog.repete ?? [], jog.repetePassivo ?? []]) {
      for (const nivel of grupo) {
        expect(nivel.some((f) => /quatro d[ií]gitos/i.test(f))).toBe(true);
      }
    }
    const niveis2e3 = (jog.repete?.slice(1) ?? []).flat();
    expect(niveis2e3.some((f) => /sem isso eu n[aã]o continuo/i.test(f))).toBe(true);
  });

  it("pai, mae, conjuge, nascimento-conjuge e preferencia tem semDado com pelo menos 2 falas honestas", () => {
    for (const id of ["nascimento-pai", "nascimento-mae", "conjuge", "nascimento-conjuge", "preferencia"]) {
      const s = dia1Cadastro.find((x) => x.id === id)!;
      expect((s.semDado ?? []).length).toBeGreaterThanOrEqual(2);
      for (const f of s.semDado ?? []) {
        const semNegacao = f.replace(/\b(?:n[aã]o)\s+\w+/gi, "");
        expect(semNegacao).not.toMatch(/\b(anotad[oa]?|anotei|guardad[oa]?|guardei|salv[oa]?|salvei)/i);
      }
    }
  });

  it("toda fala possivel das 5 cenas passa no Guard (em todos os tons e 100 sementes)", () => {
    for (const s of dia1Cadastro) {
      const estaticas = [
        s.abertura,
        s.neutra,
        ...(s.confirmacoes ?? []),
        ...(s.semDado ?? []),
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

describe("dia 1 cadastro de ponta a ponta com handleTurn", () => {
  const HOJE = { ano: 2026, mes: 11, dia: 29 };
  const cena = (id: string) => dia1Cadastro.find((s) => s.id === id)!;
  const espiao = () => {
    const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
    const brain: Brain = { reply };
    return { brain, reply };
  };

  it("nascimento-jogador: aceita maior, bloqueia menor e recusa obrigatorio", async () => {
    const { brain, reply } = espiao();
    const s = cena("nascimento-jogador");

    const ok = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "12 de março de 2000" });
    expect(ok.avancou).toBe(true);
    expect(ok.coletado).toEqual({ campo: "nascimento-jogador", dono: "jogador", valor: { dia: 12, mes: 3, ano: 2000 } });

    const menor = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "3 de maio de 2015" });
    expect(menor.avancou).toBe(false);
    expect(menor.bloqueado).toBe(true);
    expect(menor.coletado).toEqual({ campo: "nascimento-jogador", dono: "jogador", valor: null, motivo: "idade-minima" });

    const recusa = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "prefiro não dizer" });
    expect(recusa.avancou).toBe(false);
    expect(reply).not.toHaveBeenCalled();
  });

  it.each(["nascimento-pai", "nascimento-mae"])("%s: guarda dia/mes sem ano e usa semDado em desconhecido/recusou", async (id) => {
    const { brain, reply } = espiao();
    const s = cena(id);
    const dono = s.campo!.dono!;

    const dm = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "12 de março" });
    expect(dm.avancou).toBe(true);
    expect(dm.coletado).toEqual({ campo: id, dono, valor: { dia: 12, mes: 3 } });

    const comAno = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "12/03/1960" });
    expect(comAno.avancou).toBe(true);
    expect(comAno.coletado).toEqual({ campo: id, dono, valor: { dia: 12, mes: 3 } });
    expect("ano" in (comAno.coletado?.valor as object)).toBe(false);

    const desc = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "não sei" });
    expect(desc.avancou).toBe(true);
    expect(desc.coletado).toEqual({ campo: id, dono, valor: null, motivo: "desconhecido" });
    expect(s.semDado?.some((p) => desc.fala.startsWith(p))).toBe(true);

    const rec = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "prefiro não dizer" });
    expect(rec.avancou).toBe(true);
    expect(rec.coletado).toEqual({ campo: id, dono, valor: null, motivo: "recusou" });
    expect(s.semDado?.some((p) => rec.fala.startsWith(p))).toBe(true);

    expect(reply).not.toHaveBeenCalled();
  });

  it("conjuge: sim, nao sou solteiro -> sim, namorada repete", async () => {
    const { brain, reply } = espiao();
    const s = cena("conjuge");

    const sim = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "sim" });
    expect(sim.avancou).toBe(true);
    expect(sim.coletado).toEqual({ campo: "conjuge", valor: "sim" });

    const dupla = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "não sou solteiro" });
    expect(dupla.avancou).toBe(true);
    expect(dupla.coletado).toEqual({ campo: "conjuge", valor: "sim" });

    const rep = await handleTurn({ brain, scene: s, hoje: HOJE, rng: mulberry32(1) }, { apelido: "D", mensagem: "namorada" });
    expect(rep.avancou).toBe(false);
    expect(reply).not.toHaveBeenCalled();
  });

  it("preferencia: com/sem consentimento e negacao repete", async () => {
    const { brain, reply } = espiao();
    const s = cena("preferencia");

    const ok = await handleTurn(
      { brain, scene: s, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "homens" },
      { consentimentoSensivel: true },
    );
    expect(ok.avancou).toBe(true);
    expect(ok.coletado).toEqual({ campo: "preferencia", valor: "homens" });

    const pulo = await handleTurn(
      { brain, scene: s, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "homens" },
      { consentimentoSensivel: false },
    );
    expect(pulo.avancou).toBe(true);
    expect(pulo.coletado).toEqual({ campo: "preferencia", valor: null, motivo: "sem-consentimento" });

    const neg = await handleTurn(
      { brain, scene: s, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "não gosto de homens" },
      { consentimentoSensivel: true },
    );
    expect(neg.avancou).toBe(false);
    expect(reply).not.toHaveBeenCalled();
  });
});
