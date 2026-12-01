import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  aplicarConfig,
  CONFIG_JOGO_INICIAL,
  validarConfig,
  type ConfigJogo,
} from "../src/domain/config";

function deepFreeze<T>(obj: T): T {
  if (obj !== null && typeof obj === "object") {
    Object.freeze(obj);
    for (const val of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(val);
    }
  }
  return obj;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

describe("config.ts — configuracao unica e validacao estrita (ADR-0024)", () => {
  it("nao usa Date nem Math.random em domain/config.ts", () => {
    const caminho = fileURLToPath(new URL("../src/domain/config.ts", import.meta.url));
    const src = readFileSync(caminho, "utf8");
    expect(src).not.toMatch(/\bDate\b/);
    expect(src).not.toMatch(/Math\.random/);
  });

  it("CONFIG_JOGO_INICIAL e valida e possui as quatro necessidades e dias 1 a 22", () => {
    const res = validarConfig(CONFIG_JOGO_INICIAL);
    expect(res.ok).toBe(true);
    expect(Object.keys(CONFIG_JOGO_INICIAL.vida.porNecessidade).sort()).toEqual([
      "agua",
      "comida",
      "gramado",
      "luz",
    ]);
    for (let d = 1; d <= 22; d++) {
      expect(CONFIG_JOGO_INICIAL.evolucao.fatoresPorDia[d]).toBeGreaterThan(0);
      expect(CONFIG_JOGO_INICIAL.evolucao.tabelaDiaEstagio[d]).toBeDefined();
    }
  });

  it("fronteiras: tempo 0 falha e 1 passa; limiar igual ao anterior falha; filhotesMin=1 passa", () => {
    const zero = aplicarConfig(CONFIG_JOGO_INICIAL, { observacao: { gracaMorteMs: 0 } });
    expect(zero.ok).toBe(false);
    if (!zero.ok) expect(zero.erros["observacao.gracaMorteMs"]).toBeDefined();

    const um = aplicarConfig(CONFIG_JOGO_INICIAL, { observacao: { gracaMorteMs: 1 } });
    expect(um.ok).toBe(true);

    const limiarIgual = aplicarConfig(CONFIG_JOGO_INICIAL, {
      vida: { limiares: [0.6, 0.6, 0.15, 0.0] },
    });
    expect(limiarIgual.ok).toBe(false);
    if (!limiarIgual.ok) expect(limiarIgual.erros["vida.limiares"]).toBeDefined();

    const minUm = aplicarConfig(CONFIG_JOGO_INICIAL, { colonia: { filhotesMin: 1 } });
    expect(minUm.ok).toBe(true);
  });

  it("fronteira: limiar 1 passa e 1.01 falha", () => {
    const ok1 = aplicarConfig(CONFIG_JOGO_INICIAL, { vida: { limiares: [1, 0.35, 0.15, 0.0] } });
    expect(ok1.ok).toBe(true);

    const falha = aplicarConfig(CONFIG_JOGO_INICIAL, {
      vida: { limiares: [1.01, 0.35, 0.15, 0.0] },
    });
    expect(falha.ok).toBe(false);
    if (!falha.ok) expect(falha.erros["vida.limiares"]).toBeDefined();
  });

  it("fronteira: limiar 0 passa e -0.01 falha", () => {
    const ok0 = aplicarConfig(CONFIG_JOGO_INICIAL, { vida: { limiares: [0.6, 0.35, 0.15, 0] } });
    expect(ok0.ok).toBe(true);

    const falha = aplicarConfig(CONFIG_JOGO_INICIAL, {
      vida: { limiares: [0.6, 0.35, 0.15, -0.01] },
    });
    expect(falha.ok).toBe(false);
    if (!falha.ok) expect(falha.erros["vida.limiares"]).toBeDefined();
  });

  it("fronteira: faixas de idade iguais falham", () => {
    const igual = aplicarConfig(CONFIG_JOGO_INICIAL, {
      evolucao: {
        faixasIdadeEfetivaMs: { juvenil: 120 * 3600_000, quaseAdulto: 120 * 3600_000 },
      },
    });
    expect(igual.ok).toBe(false);
    if (!igual.ok) {
      expect(igual.erros["evolucao.faixasIdadeEfetivaMs.juvenil"]).toBeDefined();
    }
  });

  it("fronteira: atrasoMin == atrasoMax passa", () => {
    const igual = aplicarConfig(CONFIG_JOGO_INICIAL, {
      observacao: { atrasoEventoMinMs: 5 * 60_000, atrasoEventoMaxMs: 5 * 60_000 },
    });
    expect(igual.ok).toBe(true);
  });

  it("fronteira: incubacaoMs 0 falha e 1 passa; perdeOvosSeMaeMorrerAntes exige booleano", () => {
    const zero = aplicarConfig(CONFIG_JOGO_INICIAL, { colonia: { incubacaoMs: 0 } });
    expect(zero.ok).toBe(false);
    if (!zero.ok) expect(zero.erros["colonia.incubacaoMs"]).toBeDefined();

    const um = aplicarConfig(CONFIG_JOGO_INICIAL, { colonia: { incubacaoMs: 1 } });
    expect(um.ok).toBe(true);

    const boolOk = aplicarConfig(CONFIG_JOGO_INICIAL, {
      colonia: { perdeOvosSeMaeMorrerAntes: false },
    });
    expect(boolOk.ok).toBe(true);

    const boolInvalido = aplicarConfig(CONFIG_JOGO_INICIAL, {
      colonia: { perdeOvosSeMaeMorrerAntes: "sim" },
    });
    expect(boolInvalido.ok).toBe(false);
    if (!boolInvalido.ok) {
      expect(boolInvalido.erros["colonia.perdeOvosSeMaeMorrerAntes"]).toBeDefined();
    }
  });

  it("recusa __proto__ e constructor em qualquer nivel com chave desconhecida sem alterar prototipos", () => {
    const casos: { json: string; caminho: string }[] = [
      { json: '{"__proto__":{"polluted":1}}', caminho: "__proto__" },
      { json: '{"colonia":{"__proto__":{"polluted":1}}}', caminho: "colonia.__proto__" },
      { json: '{"vida":{"porNecessidade":{"__proto__":{"polluted":1}}}}', caminho: "vida.porNecessidade.__proto__" },
      { json: '{"constructor":{"prototype":{"polluted":1}}}', caminho: "constructor" },
      { json: '{"observacao":{"constructor":1}}', caminho: "observacao.constructor" },
    ];

    for (const c of casos) {
      const payload = JSON.parse(c.json) as unknown;
      const rAplicar = aplicarConfig(CONFIG_JOGO_INICIAL, payload);
      expect(rAplicar.ok).toBe(false);
      if (!rAplicar.ok) {
        expect(Object.getOwnPropertyDescriptor(rAplicar.erros, c.caminho)?.value).toBe(
          "chave desconhecida",
        );
      }
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    }

    const direto = JSON.parse(
      JSON.stringify(CONFIG_JOGO_INICIAL).replace(/\}$/, ',"__proto__":{"polluted":1}}'),
    ) as unknown;
    const rValidar = validarConfig(direto);
    expect(rValidar.ok).toBe(false);
    if (!rValidar.ok) {
      expect(Object.getOwnPropertyDescriptor(rValidar.erros, "__proto__")?.value).toBe(
        "chave desconhecida",
      );
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("rejeita texto, null, NaN, Infinity, negativos, nao-inteiros e chaves desconhecidas", () => {
    const casos: { parcial: unknown; caminho: string }[] = [
      { parcial: { vida: { carenciaMs: "1000" } }, caminho: "vida.carenciaMs" },
      { parcial: { vida: { carenciaMs: null } }, caminho: "vida.carenciaMs" },
      { parcial: { vida: { carenciaMs: Number.NaN } }, caminho: "vida.carenciaMs" },
      { parcial: { vida: { carenciaMs: Number.POSITIVE_INFINITY } }, caminho: "vida.carenciaMs" },
      { parcial: { vida: { carenciaMs: -10 } }, caminho: "vida.carenciaMs" },
      { parcial: { colonia: { filhotesMin: 1.5 } }, caminho: "colonia.filhotesMin" },
      { parcial: { colonia: { extra: 1 } }, caminho: "colonia.extra" },
      { parcial: { extraRaiz: 1 }, caminho: "extraRaiz" },
      { parcial: { evolucao: { modoEvolucao: "invalido" } }, caminho: "evolucao.modoEvolucao" },
    ];

    for (const c of casos) {
      const res = aplicarConfig(CONFIG_JOGO_INICIAL, c.parcial);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.erros[c.caminho]).toBeDefined();
      }
    }
  });

  it("parcial que quebra regra entre campos (filhotesMin 5 com filhotesMax 3) e recusado", () => {
    const res = aplicarConfig(CONFIG_JOGO_INICIAL, { colonia: { filhotesMin: 5 } });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.erros["colonia.filhotesMin"]).toBeDefined();
    }

    const resAtraso = aplicarConfig(CONFIG_JOGO_INICIAL, {
      observacao: { atrasoEventoMinMs: 10 * 60_000 },
    });
    expect(resAtraso.ok).toBe(false);
    if (!resAtraso.ok) {
      expect(resAtraso.erros["observacao.atrasoEventoMinMs"]).toBeDefined();
    }
  });

  it("rejeita fatoresPorDia decrescentes, faixas nao crescentes e necessidade faltando", () => {
    const fatDec = aplicarConfig(CONFIG_JOGO_INICIAL, {
      evolucao: { fatoresPorDia: { 8: 0.5 } },
    });
    expect(fatDec.ok).toBe(false);
    if (!fatDec.ok) {
      expect(fatDec.erros["evolucao.fatoresPorDia.8"]).toBeDefined();
    }

    const faixaInv = aplicarConfig(CONFIG_JOGO_INICIAL, {
      evolucao: { faixasIdadeEfetivaMs: { juvenil: 200 * 3600_000 } },
    });
    expect(faixaInv.ok).toBe(false);
    if (!faixaInv.ok) {
      expect(faixaInv.erros["evolucao.faixasIdadeEfetivaMs.juvenil"]).toBeDefined();
    }

    const semAgua = deepClone(CONFIG_JOGO_INICIAL) as unknown as Record<string, unknown>;
    delete (semAgua.vida as { porNecessidade: Record<string, unknown> }).porNecessidade.agua;
    const resSemAgua = validarConfig(semAgua);
    expect(resSemAgua.ok).toBe(false);
    if (!resSemAgua.ok) {
      expect(resSemAgua.erros["vida.porNecessidade.agua"]).toBeDefined();
    }
  });

  it("aplicarConfig nao muta base (base congelada com Object.freeze profundo) e e idempotente", () => {
    const base = deepFreeze(deepClone(CONFIG_JOGO_INICIAL));
    const parcial = {
      vida: { carenciaMs: 7 * 3600_000 },
      colonia: { filhotesMin: 1, filhotesMax: 4 },
      evolucao: { modoEvolucao: "campanha" as const },
    };

    const r1 = aplicarConfig(base, parcial);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;

    const r2 = aplicarConfig(r1.config, parcial);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;

    expect(r2.config).toEqual(r1.config);
    expect(base.vida.carenciaMs).toBe(CONFIG_JOGO_INICIAL.vida.carenciaMs);
    expect(base.evolucao.modoEvolucao).toBe("idade");
  });
});

describe("propriedades de config.ts (fast-check)", () => {
  it("qualquer corrupcao de UM campo gera erro com o caminho certo", () => {
    const corrupcoes: { caminho: string; aplicar: (c: ConfigJogo) => void }[] = [
      { caminho: "vida.carenciaMs", aplicar: (c) => { c.vida.carenciaMs = 0; } },
      { caminho: "vida.janelaPresencaMs", aplicar: (c) => { c.vida.janelaPresencaMs = -5; } },
      { caminho: "vida.limiares", aplicar: (c) => { (c.vida.limiares as unknown as number[]) = [0.6, 0.7, 0.15, 0]; } },
      { caminho: "vida.porNecessidade.agua.limiteMs", aplicar: (c) => { c.vida.porNecessidade.agua.limiteMs = Number.NaN; } },
      { caminho: "colonia.gestacaoMs", aplicar: (c) => { c.colonia.gestacaoMs = -1; } },
      { caminho: "colonia.filhotesMin", aplicar: (c) => { c.colonia.filhotesMin = 0; } },
      { caminho: "colonia.filhotesMax", aplicar: (c) => { c.colonia.filhotesMax = 2.5; } },
      { caminho: "colonia.intervaloMedioAbsorcaoMs", aplicar: (c) => { c.colonia.intervaloMedioAbsorcaoMs = Number.POSITIVE_INFINITY; } },
      { caminho: "observacao.atrasoEventoMinMs", aplicar: (c) => { c.observacao.atrasoEventoMinMs = 0; } },
      { caminho: "observacao.atrasoEventoMaxMs", aplicar: (c) => { c.observacao.atrasoEventoMaxMs = -1; } },
      { caminho: "observacao.gracaMorteMs", aplicar: (c) => { c.observacao.gracaMorteMs = 0; } },
      { caminho: "evolucao.modoEvolucao", aplicar: (c) => { (c.evolucao as unknown as { modoEvolucao: string }).modoEvolucao = "outro"; } },
      { caminho: "evolucao.fatoresPorDia.10", aplicar: (c) => { c.evolucao.fatoresPorDia[10] = 0; } },
      { caminho: "evolucao.tabelaDiaEstagio.5", aplicar: (c) => { (c.evolucao.tabelaDiaEstagio as unknown as Record<number, string>)[5] = "adulto"; } },
    ];

    fc.assert(
      fc.property(fc.integer({ min: 0, max: corrupcoes.length - 1 }), (idx) => {
        const alvo = corrupcoes[idx]!;
        const copia = deepClone(CONFIG_JOGO_INICIAL);
        alvo.aplicar(copia);
        const res = validarConfig(copia);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.erros[alvo.caminho]).toBeDefined();
        }
      }),
      { numRuns: 100, seed: 20261201 },
    );
  });

  it("aplicarConfig valido preserva imutabilidade e e idempotente para combinacoes validas", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 3 }),
        fc.integer({ min: 1, max: 3 }),
        fc.integer({ min: 1, max: 10 }),
        fc.constantFrom("idade" as const, "campanha" as const),
        (fMin, deltaMax, fatorDia1, modo) => {
          const base = deepFreeze(deepClone(CONFIG_JOGO_INICIAL));
          const parcial = {
            colonia: { filhotesMin: fMin, filhotesMax: fMin + deltaMax },
            evolucao: {
              modoEvolucao: modo,
              fatoresPorDia: Object.fromEntries(
                Array.from({ length: 22 }, (_, i) => [i + 1, fatorDia1 + Math.floor(i / 7)]),
              ),
            },
          };
          const r1 = aplicarConfig(base, parcial);
          expect(r1.ok).toBe(true);
          if (r1.ok) {
            const r2 = aplicarConfig(r1.config, parcial);
            expect(r2.ok).toBe(true);
            if (r2.ok) expect(r2.config).toEqual(r1.config);
          }
        },
      ),
      { numRuns: 100, seed: 20261201 },
    );
  });
});
