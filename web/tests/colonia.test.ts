import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  avancarGestacao,
  coloniaExtinta,
  coloniaInicial,
  CONFIG_COLONIA_INICIAL,
  escolherInterlocutor,
  membrosElegiveis,
  precisaSucessor,
  registrarMorteNecessidade,
  tentarAbsorcao,
  type Colonia,
  type ConfigColonia,
  type EventoColonia,
} from "../src/domain/colonia";
import { mulberry32 } from "../src/domain/rng";

const HORA = 60 * 60 * 1000;
const CFG: ConfigColonia = CONFIG_COLONIA_INICIAL;

describe("colonia.ts — elegibilidade, absorcao, gestacao, necessidade e sucessao (ADR-0022)", () => {
  it("nao usa Date nem Math.random em domain/colonia.ts", () => {
    const caminho = fileURLToPath(new URL("../src/domain/colonia.ts", import.meta.url));
    const src = readFileSync(caminho, "utf8");
    expect(src).not.toMatch(/\bDate\b/);
    expect(src).not.toMatch(/Math\.random/);
  });

  it("fronteira de elegibilidade do filhote: X-1 ms inelegivel, X ms elegivel", () => {
    const nasc = 1000;
    const c = coloniaInicial(1, nasc);
    const x = CFG.elegibilidadeFilhoteMs;

    expect(membrosElegiveis(c, CFG, nasc + x - 1)).toHaveLength(0);
    expect(membrosElegiveis(c, CFG, nasc + x)).toHaveLength(1);
  });

  it("dia 2 de jogo nao reproduz; dia 3 de jogo reproduz", () => {
    const t0 = 0;
    let c = coloniaInicial(3, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const cfgSempre: ConfigColonia = { ...CFG, chancePorTick: 1 };
    const agora = CFG.elegibilidadeFilhoteMs;

    const rDia2 = tentarAbsorcao(c, cfgSempre, agora, 2, mulberry32(1));
    expect(rDia2.eventos).toEqual([]);
    expect(rDia2.colonia.membros.every((m) => m.vivo && !m.gestacao)).toBe(true);

    const rDia3 = tentarAbsorcao(c, cfgSempre, agora, 3, mulberry32(1));
    expect(rDia3.eventos.some((e) => e.tipo === "absorcao")).toBe(true);
  });

  it("fronteira da gestacao: 24h-1 ms nao pare, 24h pare e gera N em [filhotesMin, filhotesMax]", () => {
    const t0 = 0;
    let c = coloniaInicial(2, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const cfgSempre: ConfigColonia = { ...CFG, chancePorTick: 1 };
    const tAbs = CFG.elegibilidadeFilhoteMs;

    const abs = tentarAbsorcao(c, cfgSempre, tAbs, 3, mulberry32(7));
    expect(abs.eventos.some((e) => e.tipo === "absorcao")).toBe(true);

    const antes = avancarGestacao(abs.colonia, cfgSempre, tAbs + CFG.gestacaoMs - 1, mulberry32(7));
    expect(antes.eventos).toEqual([]);
    expect(antes.colonia.membros.some((m) => m.vivo && m.gestacao !== undefined)).toBe(true);

    const parto = avancarGestacao(abs.colonia, cfgSempre, tAbs + CFG.gestacaoMs, mulberry32(7));
    const evParto = parto.eventos.find((e) => e.tipo === "parto");
    expect(evParto).toBeDefined();
    if (evParto && evParto.tipo === "parto") {
      expect(evParto.filhotesIds.length).toBeGreaterThanOrEqual(CFG.filhotesMin);
      expect(evParto.filhotesIds.length).toBeLessThanOrEqual(CFG.filhotesMax);
      const gestante = parto.colonia.membros.find((m) => m.id === evParto.gestanteId);
      expect(gestante?.vivo).toBe(false);
    }
  });

  it("caso de 2 membros: com protegerInterlocutor=true, interlocutor vira absorvedor e morre no parto; com false, pode ser absorvido", () => {
    const t0 = 0;
    let c = coloniaInicial(2, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tAbs = CFG.elegibilidadeFilhoteMs;

    for (let seed = 1; seed <= 20; seed++) {
      const res = tentarAbsorcao(c, { ...CFG, chancePorTick: 1, protegerInterlocutor: true }, tAbs, 3, mulberry32(seed));
      const evAbs = res.eventos.find((e) => e.tipo === "absorcao");
      expect(evAbs).toBeDefined();
      if (evAbs && evAbs.tipo === "absorcao") {
        expect(evAbs.absorvidoId).toBe(2);
        expect(evAbs.absorvedorId).toBe(1);
      }
      const parto = avancarGestacao(res.colonia, CFG, tAbs + CFG.gestacaoMs, mulberry32(seed));
      const m1 = parto.colonia.membros.find((m) => m.id === 1);
      expect(m1?.vivo).toBe(false);
      expect(precisaSucessor(parto.colonia)).toBe(true);
    }

    let interlocutorFoiAbsorvido = false;
    for (let seed = 1; seed <= 30; seed++) {
      const res = tentarAbsorcao(c, { ...CFG, chancePorTick: 1, protegerInterlocutor: false }, tAbs, 3, mulberry32(seed));
      const evAbs = res.eventos.find((e) => e.tipo === "absorcao");
      if (evAbs && evAbs.tipo === "absorcao" && evAbs.absorvidoId === 1) {
        interlocutorFoiAbsorvido = true;
        break;
      }
    }
    expect(interlocutorFoiAbsorvido).toBe(true);
  });

  it("caso de 1 membro: sem reproducao; ao morrer por necessidade, colonia fica extinta", () => {
    const t0 = 0;
    let c = coloniaInicial(1, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const res = tentarAbsorcao(c, { ...CFG, chancePorTick: 1 }, CFG.elegibilidadeFilhoteMs, 3, mulberry32(1));
    expect(res.eventos).toEqual([]);
    expect(coloniaExtinta(res.colonia)).toBe(false);

    const morte = registrarMorteNecessidade(res.colonia, 1);
    expect(morte.eventos).toHaveLength(1);
    expect(coloniaExtinta(morte.colonia)).toBe(true);
    expect(precisaSucessor(morte.colonia)).toBe(false);
  });

  it("gestante morta por necessidade perde filhotes (nenhum nascimento nem parto depois)", () => {
    const t0 = 0;
    let c = coloniaInicial(3, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tAbs = CFG.elegibilidadeFilhoteMs;
    const abs = tentarAbsorcao(c, { ...CFG, chancePorTick: 1 }, tAbs, 3, mulberry32(3));
    const evAbs = abs.eventos.find((e) => e.tipo === "absorcao");
    expect(evAbs?.tipo).toBe("absorcao");
    if (!evAbs || evAbs.tipo !== "absorcao") return;

    const morte = registrarMorteNecessidade(abs.colonia, evAbs.absorvedorId);
    expect(morte.eventos.some((e) => e.tipo === "nascimento")).toBe(false);

    const depois = avancarGestacao(morte.colonia, CFG, tAbs + CFG.gestacaoMs * 2, mulberry32(3));
    expect(depois.eventos).toEqual([]);
  });

  it("escolherInterlocutor recusa membro morto e garante no maximo 1 interlocutor", () => {
    let c = coloniaInicial(2, 0);
    c = escolherInterlocutor(c, 1).colonia;
    c = registrarMorteNecessidade(c, 2).colonia;

    const tentarMorto = escolherInterlocutor(c, 2);
    expect(tentarMorto.eventos).toEqual([]);
    expect(tentarMorto.colonia.membros.filter((m) => m.vivo && m.interlocutor)).toHaveLength(1);

    c = escolherInterlocutor(c, 1).colonia;
    expect(c.membros.filter((m) => m.interlocutor).map((m) => m.id)).toEqual([1]);
  });

  it("escolherInterlocutor com interlocutor vivo ja definido troca em silencio (comportamento atual)", () => {
    let c = coloniaInicial(2, 0);
    c = escolherInterlocutor(c, 1).colonia;

    const troca = escolherInterlocutor(c, 2);
    expect(troca.eventos).toEqual([{ tipo: "interlocutorEscolhido", membroId: 2 }]);
    expect(troca.colonia.membros.find((m) => m.id === 1)?.interlocutor).toBe(false);
    expect(troca.colonia.membros.find((m) => m.id === 2)?.interlocutor).toBe(true);
  });

  it("filhote nascido de parto nao e elegivel antes de X e passa a ser em X", () => {
    const t0 = 0;
    let c = coloniaInicial(2, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tAbs = CFG.elegibilidadeFilhoteMs;
    const abs = tentarAbsorcao(c, { ...CFG, chancePorTick: 1 }, tAbs, 3, mulberry32(5));

    const tParto = tAbs + CFG.gestacaoMs;
    const parto = avancarGestacao(abs.colonia, CFG, tParto, mulberry32(5));
    const evParto = parto.eventos.find((e) => e.tipo === "parto");
    expect(evParto?.tipo).toBe("parto");
    if (!evParto || evParto.tipo !== "parto") return;

    const antesDeX = membrosElegiveis(parto.colonia, CFG, tParto + CFG.elegibilidadeFilhoteMs - 1);
    for (const idFilhote of evParto.filhotesIds) {
      expect(antesDeX.some((m) => m.id === idFilhote)).toBe(false);
    }

    const emX = membrosElegiveis(parto.colonia, CFG, tParto + CFG.elegibilidadeFilhoteMs);
    for (const idFilhote of evParto.filhotesIds) {
      expect(emX.some((m) => m.id === idFilhote)).toBe(true);
    }
  });

  it("em N execucoes com semente fixa, o parto produz tanto 2 quanto 3 filhotes", () => {
    const t0 = 0;
    let c = coloniaInicial(2, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tAbs = CFG.elegibilidadeFilhoteMs;
    const abs = tentarAbsorcao(c, { ...CFG, chancePorTick: 1 }, tAbs, 3, mulberry32(1));
    const tamanhos = new Set<number>();

    for (let seed = 1; seed <= 20; seed++) {
      const parto = avancarGestacao(abs.colonia, CFG, tAbs + CFG.gestacaoMs, mulberry32(seed));
      const evParto = parto.eventos.find((e) => e.tipo === "parto");
      if (evParto && evParto.tipo === "parto") {
        tamanhos.add(evParto.filhotesIds.length);
      }
    }

    expect(tamanhos.has(2)).toBe(true);
    expect(tamanhos.has(3)).toBe(true);
  });

  it("determinismo: mesma semente produz exatamente o mesmo resultado e eventos", () => {
    const rodar = (seed: number) => {
      const rng = mulberry32(seed);
      let agora = CFG.elegibilidadeFilhoteMs;
      let c = coloniaInicial(4, 0);
      c = escolherInterlocutor(c, 1).colonia;
      const evs: EventoColonia[] = [];
      for (let i = 0; i < 10; i++) {
        const a = tentarAbsorcao(c, { ...CFG, chancePorTick: 0.8 }, agora, 3, rng);
        c = a.colonia;
        evs.push(...a.eventos);
        agora += 6 * HORA;
        const p = avancarGestacao(c, CFG, agora, rng);
        c = p.colonia;
        evs.push(...p.eventos);
      }
      return { c, evs };
    };
    expect(rodar(99)).toEqual(rodar(99));
  });
});

type Acao =
  | { tipo: "tempo"; ms: number }
  | { tipo: "absorcao" }
  | { tipo: "morteNecessidade"; indice: number }
  | { tipo: "escolherInterlocutor"; indice: number };

const genAcao: fc.Arbitrary<Acao> = fc.oneof(
  fc.record({ tipo: fc.constant("tempo" as const), ms: fc.integer({ min: 1, max: 30 * HORA }) }),
  fc.record({ tipo: fc.constant("absorcao" as const) }),
  fc.record({ tipo: fc.constant("morteNecessidade" as const), indice: fc.integer({ min: 0, max: 10 }) }),
  fc.record({ tipo: fc.constant("escolherInterlocutor" as const), indice: fc.integer({ min: 0, max: 10 }) }),
);

describe("propriedades de colonia.ts (fast-check, modelo independente)", () => {
  it("invariantes e conservacao com modelo independente de eventos", () => {
    let viuAbsorcao = false;
    let viuParto = false;

    const cfgTeste: ConfigColonia = {
      ...CFG,
      chancePorTick: 0.7,
    };

    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 5 }),
        fc.integer({ min: 1, max: 4 }),
        fc.integer({ min: 1, max: 10000 }),
        fc.array(genAcao, { minLength: 5, maxLength: 35 }),
        (qtdInicial, diaInicial, seed, acoes) => {
          const rng = mulberry32(seed);
          let agora = cfgTeste.elegibilidadeFilhoteMs;
          let diaDeJogo = diaInicial;

          let c: Colonia = coloniaInicial(qtdInicial, 0);
          c = escolherInterlocutor(c, 1).colonia;

          // Modelo independente mantido apenas pelos eventos
          let vivosModelo = qtdInicial;
          let gestantesModelo = new Set<number>();
          const idsVistos = new Set<number>(c.membros.map((m) => m.id));

          for (const acao of acoes) {
            const vivosAntes = c.membros.filter((m) => m.vivo).length;
            let eventos: readonly EventoColonia[] = [];

            if (acao.tipo === "tempo") {
              agora += acao.ms;
              if (acao.ms >= 12 * HORA) diaDeJogo += 1;
              const r = avancarGestacao(c, cfgTeste, agora, rng);
              c = r.colonia;
              eventos = r.eventos;
            } else if (acao.tipo === "absorcao") {
              const gestantesAntes = new Set(
                c.membros.filter((m) => m.vivo && m.gestacao !== undefined).map((m) => m.id),
              );
              const r = tentarAbsorcao(c, cfgTeste, agora, diaDeJogo, rng);
              c = r.colonia;
              eventos = r.eventos;

              const evsAbs = eventos.filter((e) => e.tipo === "absorcao");
              for (const ev of evsAbs) {
                if (ev.tipo === "absorcao") {
                  expect(gestantesAntes.has(ev.absorvidoId)).toBe(false);
                  expect(gestantesAntes.has(ev.absorvedorId)).toBe(false);
                }
              }
            } else if (acao.tipo === "morteNecessidade") {
              const vivos = c.membros.filter((m) => m.vivo);
              if (vivos.length > 0) {
                const alvo = vivos[acao.indice % vivos.length]!;
                const r = registrarMorteNecessidade(c, alvo.id);
                c = r.colonia;
                eventos = r.eventos;
              }
            } else {
              const vivos = c.membros.filter((m) => m.vivo);
              if (vivos.length > 0) {
                const alvo = vivos[acao.indice % vivos.length]!;
                const r = escolherInterlocutor(c, alvo.id);
                c = r.colonia;
                eventos = r.eventos;
              }
            }

            // Atualiza modelo independente exclusivamente a partir dos eventos
            let mortesEv = 0;
            let nascimentosEv = 0;
            for (const ev of eventos) {
              if (ev.tipo === "morte") {
                mortesEv += 1;
                gestantesModelo.delete(ev.membroId);
              } else if (ev.tipo === "nascimento") {
                nascimentosEv += 1;
                expect(idsVistos.has(ev.membroId)).toBe(false);
                idsVistos.add(ev.membroId);
              } else if (ev.tipo === "absorcao") {
                viuAbsorcao = true;
                expect(gestantesModelo.has(ev.absorvidoId)).toBe(false);
                expect(gestantesModelo.has(ev.absorvedorId)).toBe(false);
                gestantesModelo.add(ev.absorvedorId);
                expect(eventos.filter((e) => e.tipo === "morte" && e.motivo === "absorvido")).toHaveLength(1);
              } else if (ev.tipo === "parto") {
                viuParto = true;
                expect(ev.filhotesIds.length).toBeGreaterThanOrEqual(cfgTeste.filhotesMin);
                expect(ev.filhotesIds.length).toBeLessThanOrEqual(cfgTeste.filhotesMax);
                expect(eventos.filter((e) => e.tipo === "morte" && e.membroId === ev.gestanteId)).toHaveLength(1);
                expect(eventos.filter((e) => e.tipo === "nascimento" && e.maeId === ev.gestanteId)).toHaveLength(
                  ev.filhotesIds.length,
                );
              }
            }

            vivosModelo = vivosModelo - mortesEv + nascimentosEv;
            const vivosDepois = c.membros.filter((m) => m.vivo).length;

            // Conservacao e invariantes
            expect(vivosDepois).toBe(vivosAntes - mortesEv + nascimentosEv);
            expect(vivosDepois).toBe(vivosModelo);
            expect(vivosDepois).toBeGreaterThanOrEqual(0);

            const interlocutores = c.membros.filter((m) => m.vivo && m.interlocutor);
            expect(interlocutores.length).toBeLessThanOrEqual(1);

            const ids = c.membros.map((m) => m.id);
            expect(new Set(ids).size).toBe(ids.length);

            const gestantesEstado = new Set(
              c.membros.filter((m) => m.vivo && m.gestacao !== undefined).map((m) => m.id),
            );
            expect(gestantesEstado).toEqual(gestantesModelo);

            // Higiene de estado: membro morto nunca mantem interlocutor=true nem gestacao definida
            for (const m of c.membros) {
              if (!m.vivo) {
                expect(m.interlocutor).toBe(false);
                expect(m.gestacao).toBeUndefined();
              }
            }
          }
        },
      ),
      { numRuns: 300, seed: 20261130 },
    );

    expect(viuAbsorcao).toBe(true);
    expect(viuParto).toBe(true);
  });
});
