import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  atender,
  avaliarMorte,
  CONFIG_VIDA_INICIAL,
  entregarAviso,
  estadoInicialNecessidade,
  jogadorEstaPresente,
  nivelAtual,
  prioridadeDeTom,
  tomFisico,
  type EstadoNecessidade,
  type Necessidade,
} from "../src/domain/vida";

const HORA = 60 * 60 * 1000;
const MIN = 60 * 1000;
const CFG = CONFIG_VIDA_INICIAL;

describe("vida.ts — fronteiras de nivel, presenca, carencia e morte (ADR-0023)", () => {
  it("nao usa Date nem Math.random em domain/vida.ts", () => {
    const src = readFileSync(new URL("../src/domain/vida.ts", import.meta.url), "utf8");
    expect(src).not.toMatch(/\bDate\b/);
    expect(src).not.toMatch(/Math\.random/);
  });

  it("nivelAtual calcula 0..3 e critico pelas fracoes [0.60, 0.35, 0.15, 0.0] do tempo restante", () => {
    const st = estadoInicialNecessidade("agua", 0);
    const limite = CFG.porNecessidade.agua.limiteMs; // 48h

    // 61% restante -> 0; 60% restante -> 1
    expect(nivelAtual(st, CFG, limite * 0.39)).toBe(0);
    expect(nivelAtual(st, CFG, limite * 0.40)).toBe(1);
    // 35% restante -> 2
    expect(nivelAtual(st, CFG, limite * 0.65)).toBe(2);
    // 15% restante -> 3
    expect(nivelAtual(st, CFG, limite * 0.85)).toBe(3);
    // limite-1 ms -> 3; limite ms -> critico
    expect(nivelAtual(st, CFG, limite - 1)).toBe(3);
    expect(nivelAtual(st, CFG, limite)).toBe("critico");
  });

  it("fronteira da janela de presenca: janelaMs passa, janelaMs+1 nao passa", () => {
    expect(jogadorEstaPresente(1000, CFG, 1000 + CFG.janelaPresencaMs)).toBe(true);
    expect(jogadorEstaPresente(1000, CFG, 1000 + CFG.janelaPresencaMs + 1)).toBe(false);
    expect(jogadorEstaPresente(undefined, CFG, 1000)).toBe(false);
  });

  it("jogadorEstaPresente com ultima atividade no futuro retorna false", () => {
    expect(jogadorEstaPresente(2000, CFG, 1000)).toBe(false);
    expect(jogadorEstaPresente(1001, CFG, 1000)).toBe(false);
  });

  it("fronteiras de morte: limite-1 ms nao morre, limite ms sem critico nao morre, carencia-1 ms nao morre, carencia ms morre", () => {
    const limite = CFG.porNecessidade.agua.limiteMs; // 48h
    const carencia = CFG.carenciaMs; // 6h

    let st = estadoInicialNecessidade("agua", 0);
    // limite - 1 ms: ainda nao e critico
    st = entregarAviso(st, CFG, limite - 1, true);
    expect(avaliarMorte(st, CFG, limite + carencia)).toBe(false);

    // atinge o limite e ve o critico
    st = entregarAviso(st, CFG, limite, true);
    expect(st.niveisVistos).toContain("critico");
    expect(st.criticoVistoEmMs).toBe(limite);

    // carencia - 1 ms nao morre
    expect(avaliarMorte(st, CFG, limite + carencia - 1)).toBe(false);
    // carencia exata morre
    expect(avaliarMorte(st, CFG, limite + carencia)).toBe(true);
  });

  it("retorno apos dias: ve todos os niveis de uma vez, mas nao morre antes da carencia", () => {
    const limite = CFG.porNecessidade.agua.limiteMs;
    const cincoDias = 5 * 24 * HORA;
    let st = estadoInicialNecessidade("agua", 0);

    // entregas offline nao contam
    st = entregarAviso(st, CFG, limite * 0.5, false);
    st = entregarAviso(st, CFG, limite, false);
    expect(st.niveisVistos).toEqual([]);
    expect(st.pendentes).toEqual([1, "critico"]);
    expect(avaliarMorte(st, CFG, cincoDias)).toBe(false);

    // jogador volta depois de 5 dias com presenca: pendentes viram vistos, carencia comeca agora
    st = entregarAviso(st, CFG, cincoDias, true);
    expect(st.niveisVistos).toEqual([1, "critico"]);
    expect(st.pendentes).toEqual([]);
    expect(st.criticoVistoEmMs).toBe(cincoDias);
    expect(avaliarMorte(st, CFG, cincoDias)).toBe(false);
    expect(avaliarMorte(st, CFG, cincoDias + CFG.carenciaMs - 1)).toBe(false);
    expect(avaliarMorte(st, CFG, cincoDias + CFG.carenciaMs)).toBe(true);
  });

  it("atender zera niveisVistos, pendentes, criticoVistoEmMs e atualiza ultimoAtendimentoMs", () => {
    const limite = CFG.porNecessidade.agua.limiteMs;
    let st = estadoInicialNecessidade("agua", 0);
    st = entregarAviso(st, CFG, limite, true);
    expect(avaliarMorte(st, CFG, limite + CFG.carenciaMs)).toBe(true);

    st = atender(st, limite + 10 * MIN);
    expect(st.ultimoAtendimentoMs).toBe(limite + 10 * MIN);
    expect(st.niveisVistos).toEqual([]);
    expect(st.pendentes).toEqual([]);
    expect(st.criticoVistoEmMs).toBeUndefined();
    expect(avaliarMorte(st, CFG, limite + 10 * MIN + CFG.carenciaMs)).toBe(false);
  });

  it("entregas repetidas com presenca depois do critico visto nao movem criticoVistoEmMs", () => {
    const limite = CFG.porNecessidade.agua.limiteMs;
    let st = estadoInicialNecessidade("agua", 0);
    st = entregarAviso(st, CFG, limite, true);
    expect(st.criticoVistoEmMs).toBe(limite);

    st = entregarAviso(st, CFG, limite + HORA, true);
    st = entregarAviso(st, CFG, limite + 2 * HORA, true);
    expect(st.criticoVistoEmMs).toBe(limite);
  });

  it("com pendentes nao vazios, atender zera pendentes e entrega posterior nao traz nivel antigo", () => {
    const limite = CFG.porNecessidade.agua.limiteMs;
    let st = estadoInicialNecessidade("agua", 0);
    st = entregarAviso(st, CFG, limite * 0.5, false);
    st = entregarAviso(st, CFG, limite, false);
    expect(st.pendentes.length).toBeGreaterThan(0);

    const tAtender = limite + 10 * MIN;
    st = atender(st, tAtender);
    expect(st.pendentes).toEqual([]);

    st = entregarAviso(st, CFG, tAtender + MIN, true);
    expect(st.niveisVistos).toEqual([]);
    expect(st.criticoVistoEmMs).toBeUndefined();
  });

  it("prioridade de tom: aviso de morte > estado fisico (medo/desconforto) > rancor", () => {
    const estados = {
      luz: entregarAviso(estadoInicialNecessidade("luz", 0), CFG, 20 * HORA, true),
      gramado: entregarAviso(estadoInicialNecessidade("gramado", 0), CFG, 20 * HORA, true),
      agua: estadoInicialNecessidade("agua", 0),
      comida: estadoInicialNecessidade("comida", 0),
    };
    expect(tomFisico(estados, CFG, 20 * HORA)).toBe("medo");
    expect(prioridadeDeTom(true, "medo", "passivo-agressivo")).toBe("morte");
    expect(prioridadeDeTom(false, "medo", "passivo-agressivo")).toBe("medo");
    expect(prioridadeDeTom(false, "normal", "passivo-agressivo")).toBe("passivo-agressivo");
  });
});

describe("propriedades de vida.ts (fast-check)", () => {
  type Evento =
    | { tipo: "esperar"; ms: number; presente: boolean }
    | { tipo: "atender" };

  const genEvento: fc.Arbitrary<Evento> = fc.oneof(
    fc.record({
      tipo: fc.constant("esperar" as const),
      ms: fc.integer({ min: MIN, max: 72 * HORA }),
      presente: fc.boolean(),
    }),
    fc.record({ tipo: fc.constant("atender" as const) }),
  );

  it("propriedade central (modelo independente): avaliarMorte equivale ao modelo de eventos", () => {
    let viuMorte = false;
    let viuNaoMorte = false;

    fc.assert(
      fc.property(
        fc.constantFrom<Necessidade>("luz", "gramado", "agua", "comida"),
        fc.array(genEvento, { minLength: 1, maxLength: 30 }),
        (nec, eventos) => {
          let agora = 0;
          let st: EstadoNecessidade = estadoInicialNecessidade(nec, agora);

          const cfgNec = CFG.porNecessidade[nec];
          let ultimoAtend = 0;
          let viuCriticoComPresenca = false;
          let instanteCritico: number | undefined = undefined;
          let temPendenteCritico = false;

          for (const ev of eventos) {
            if (ev.tipo === "esperar") {
              agora += ev.ms;
              st = entregarAviso(st, CFG, agora, ev.presente);

              const atingiuCritico = agora - ultimoAtend >= cfgNec.limiteMs;
              if (ev.presente) {
                if ((atingiuCritico || temPendenteCritico) && !viuCriticoComPresenca) {
                  viuCriticoComPresenca = true;
                  instanteCritico = agora;
                }
                temPendenteCritico = false;
              } else if (atingiuCritico && !viuCriticoComPresenca) {
                temPendenteCritico = true;
              }
            } else {
              agora += MIN;
              st = atender(st, agora);

              ultimoAtend = agora;
              viuCriticoComPresenca = false;
              instanteCritico = undefined;
              temPendenteCritico = false;
            }

            const morreu = avaliarMorte(st, CFG, agora);
            const esperado =
              cfgNec.letal &&
              viuCriticoComPresenca &&
              instanteCritico !== undefined &&
              agora - instanteCritico >= CFG.carenciaMs &&
              agora - ultimoAtend >= cfgNec.limiteMs;

            if (morreu) viuMorte = true;
            else viuNaoMorte = true;

            expect(morreu).toBe(esperado);
          }
        },
      ),
      { numRuns: 500, seed: 20261130 },
    );

    expect(viuMorte).toBe(true);
    expect(viuNaoMorte).toBe(true);
  });

  it("propriedade: aba esquecida (entregas sem presenca) nunca soma niveisVistos", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Necessidade>("luz", "gramado", "agua", "comida"),
        fc.array(fc.integer({ min: MIN, max: 48 * HORA }), { minLength: 1, maxLength: 20 }),
        (nec, passos) => {
          let agora = 0;
          let st = estadoInicialNecessidade(nec, agora);
          for (const dt of passos) {
            agora += dt;
            st = entregarAviso(st, CFG, agora, false);
            expect(st.niveisVistos).toEqual([]);
            expect(st.criticoVistoEmMs).toBeUndefined();
          }
        },
      ),
      { numRuns: 300, seed: 20261130 },
    );
  });

  it("propriedade: luz e gramado nunca matam, mesmo apos dias com critico visto", () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Necessidade>("luz", "gramado"),
        fc.integer({ min: 0, max: 30 * 24 * HORA }),
        (nec, tempo) => {
          let st = estadoInicialNecessidade(nec, 0);
          st = entregarAviso(st, CFG, tempo, true);
          expect(avaliarMorte(st, CFG, tempo + 30 * 24 * HORA)).toBe(false);
        },
      ),
      { numRuns: 200, seed: 20261130 },
    );
  });
});
