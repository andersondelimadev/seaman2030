// T25: oraculo de caracterizacao de lerSimNao. A copia abaixo e a implementacao ANTIGA, congelada de
// proposito (nao refatorar nem "corrigir" aqui). A versao nova de src/domain/campos.ts deve dar saida
// identica em todas as entradas.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lerSimNao, type LeituraCampo } from "../src/domain/campos";

const SIM_PALAVRAS = new Set(["sim", "tenho", "casado", "casada", "claro", "uniao"]);
const NAO_PALAVRAS = new Set(["nao", "solteiro", "solteira", "sozinho", "sozinha", "nunca"]);
const SOLTEIRO_PALAVRAS = new Set(["solteiro", "solteira", "sozinho", "sozinha"]);
const CASADO_NEGAVEL = new Set(["tenho", "casado", "casada"]);

function lerSimNaoAntigo(tokens: string[]): LeituraCampo {
  let temSim = false;
  let temNao = false;
  let temComplicado = false;

  let i = 0;
  while (i < tokens.length) {
    const w = tokens[i];
    if (!w) {
      i += 1;
      continue;
    }
    if (w === "nao") {
      let casou = false;
      for (let d = 1; d <= 2 && i + d < tokens.length; d += 1) {
        const prox = tokens[i + d];
        if (prox && SOLTEIRO_PALAVRAS.has(prox)) {
          temSim = true;
          i += d + 1;
          casou = true;
          break;
        }
        if (prox && CASADO_NEGAVEL.has(prox)) {
          temNao = true;
          i += d + 1;
          casou = true;
          break;
        }
      }
      if (casou) continue;
    }

    if (SIM_PALAVRAS.has(w)) temSim = true;
    else if (NAO_PALAVRAS.has(w)) temNao = true;
    else if (w === "complicado") temComplicado = true;
    i += 1;
  }

  if (temSim && temNao) return { ok: false };
  if (temComplicado && !temSim && !temNao) return { ok: true, valor: "complicado" };
  if (temComplicado) return { ok: false };
  if (temSim) return { ok: true, valor: "sim" };
  if (temNao) return { ok: true, valor: "nao" };
  return { ok: false };
}

const VOCABULARIO = [
  "sim", "nao", "tenho", "casado", "casada", "claro", "uniao", "solteiro", "solteira", "sozinho",
  "sozinha", "nunca", "complicado", "", "talvez", "eu", "sou", "mas", "e",
];

const tokensArb = fc.array(fc.constantFrom(...VOCABULARIO), { minLength: 0, maxLength: 9 });

describe("T25 oraculo: lerSimNao novo == antigo", () => {
  it("propriedade: mesma saida em qualquer sequencia de tokens (semente fixa)", () => {
    fc.assert(
      fc.property(tokensArb, (tokens) => {
        expect(lerSimNao([...tokens])).toEqual(lerSimNaoAntigo([...tokens]));
      }),
      { seed: 20251201, numRuns: 5000 },
    );
  });

  it("exaustivo: todas as sequencias de ate 4 tokens do vocabulario", () => {
    const base = ["sim", "nao", "tenho", "casado", "solteiro", "sozinha", "nunca", "complicado", "", "eu", "claro"];
    const ate = (n: number): string[][] => {
      let atual: string[][] = [[]];
      const todos: string[][] = [[]];
      for (let k = 0; k < n; k += 1) {
        const prox: string[][] = [];
        for (const seq of atual) for (const w of base) prox.push([...seq, w]);
        for (const seq of prox) todos.push(seq);
        atual = prox;
      }
      return todos;
    };
    for (const seq of ate(4)) {
      expect(lerSimNao([...seq])).toEqual(lerSimNaoAntigo([...seq]));
    }
  });

  it("casos de borda conhecidos", () => {
    const casos: string[][] = [
      [],
      ["nao", "solteiro"],
      ["nao", "tenho"],
      ["nao", "sou", "casado"],
      ["nao", "sou", "eu", "casado"],
      ["nao", "tenho", "solteiro"],
      ["sim", "nao"],
      ["complicado"],
      ["complicado", "sim"],
      ["nao"],
      ["nao", "nao", "solteiro"],
    ];
    for (const c of casos) expect(lerSimNao([...c])).toEqual(lerSimNaoAntigo([...c]));
  });
});
