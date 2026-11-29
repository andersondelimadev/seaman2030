import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ehBissexto,
  IDADE_MINIMA,
  idadeEm,
  parseDataCompleta,
  parseDiaMes,
  podeJogar,
  type Hoje,
} from "../src/domain/data";

const HOJE: Hoje = { ano: 2026, mes: 11, dia: 29 };

describe("ehBissexto", () => {
  it("aplica regra do ano bissexto incluindo seculos", () => {
    expect(ehBissexto(1900)).toBe(false);
    expect(ehBissexto(2000)).toBe(true);
    expect(ehBissexto(2024)).toBe(true);
    expect(ehBissexto(2100)).toBe(false);
    expect(ehBissexto(2023)).toBe(false);
  });
});

describe("parseDataCompleta", () => {
  it.each([
    "15/03/1995",
    "15-03-1995",
    "15.03.1995",
    "15 03 1995",
    "15 de março de 1995",
    "15 de marco de 1995",
    "15 mar 1995",
    "dia 15 de março de 1995",
    "15031995",
    "quinze de março de 1995",
    "15 DE MARÇO DE 1995",
  ])("aceita formato valido %j", (entrada) => {
    expect(parseDataCompleta(entrada, HOJE)).toEqual({ dia: 15, mes: 3, ano: 1995 });
  });

  it("aceita dia por extenso composto e ordinal", () => {
    expect(parseDataCompleta("vinte e três de março de 1995", HOJE)).toEqual({
      dia: 23,
      mes: 3,
      ano: 1995,
    });
    expect(parseDataCompleta("primeiro de maio de 2000", HOJE)).toEqual({
      dia: 1,
      mes: 5,
      ano: 2000,
    });
    expect(parseDataCompleta("1º de maio de 2000", HOJE)).toEqual({
      dia: 1,
      mes: 5,
      ano: 2000,
    });
  });

  it.each([
    "31/04/1995",
    "30/02/2000",
    "29/02/1995",
    "00/01/2000",
    "32/01/2000",
    "15/13/2000",
    "15/03/95",
    "15/03/1905",
    "01/01/2027",
    "30/11/2026",
    "15 de março",
    "",
    "banana",
    "15 03 1995 e mais coisa",
    "mil novecentos e noventa e cinco",
  ])("rejeita entrada invalida %j", (entrada) => {
    expect(parseDataCompleta(entrada, HOJE)).toBeNull();
  });

  it("respeita fronteiras de bissexto, 120 anos e data futura", () => {
    expect(parseDataCompleta("29/02/2000", HOJE)).toEqual({ dia: 29, mes: 2, ano: 2000 });
    expect(parseDataCompleta("15/03/1906", HOJE)).toEqual({ dia: 15, mes: 3, ano: 1906 });
    expect(parseDataCompleta("15/03/1905", HOJE)).toBeNull();
    expect(parseDataCompleta("29/11/2026", HOJE)).toEqual({ dia: 29, mes: 11, ano: 2026 });
    expect(parseDataCompleta("30/11/2026", HOJE)).toBeNull();
  });
});

describe("parseDiaMes", () => {
  it.each(["15/03", "15 de março", "quinze de março"])("aceita %j", (entrada) => {
    expect(parseDiaMes(entrada)).toEqual({ dia: 15, mes: 3 });
  });

  it("aceita 29/02 e rejeita 30/02 e 31/04", () => {
    expect(parseDiaMes("29/02")).toEqual({ dia: 29, mes: 2 });
    expect(parseDiaMes("30/02")).toBeNull();
    expect(parseDiaMes("31/04")).toBeNull();
  });

  it("aceita ano mas descarta do retorno", () => {
    const r = parseDiaMes("15 de março de 1960");
    expect(r).toEqual({ dia: 15, mes: 3 });
    expect(r && "ano" in r).toBe(false);
  });

  it("rejeita lixo depois do ano e ano de 2 digitos", () => {
    expect(parseDiaMes("15 de março de 1960 e mais coisa")).toBeNull();
    expect(parseDiaMes("15/03/60")).toBeNull();
  });

  it("normaliza caracteres invisiveis e NFKC em datas", () => {
    expect(parseDataCompleta("15\u200B/03/1995", HOJE)).toEqual({ dia: 15, mes: 3, ano: 1995 });
    expect(parseDataCompleta("１５/０３/１９９５", HOJE)).toEqual({ dia: 15, mes: 3, ano: 1995 });
    expect(parseDiaMes("15\u200Bde\u200Bmarço")).toEqual({ dia: 15, mes: 3 });
  });
});

describe("idadeEm e podeJogar", () => {
  it("IDADE_MINIMA e exatamente 16", () => {
    expect(IDADE_MINIMA).toBe(16);
  });

  it("calcula idade nas fronteiras de aniversario e bissexto", () => {
    const nasc1995 = { dia: 15, mes: 3, ano: 1995 };
    expect(idadeEm(nasc1995, { ano: 2026, mes: 3, dia: 14 })).toBe(30);
    expect(idadeEm(nasc1995, { ano: 2026, mes: 3, dia: 15 })).toBe(31);
    expect(idadeEm(nasc1995, HOJE)).toBe(31);

    const nascBissexto = { dia: 29, mes: 2, ano: 2000 };
    expect(idadeEm(nascBissexto, { ano: 2026, mes: 2, dia: 28 })).toBe(25);
    expect(idadeEm(nascBissexto, { ano: 2026, mes: 3, dia: 1 })).toBe(26);
  });

  it("aplica portao de idade na fronteira exata de 16 anos", () => {
    expect(podeJogar({ dia: 29, mes: 11, ano: 2010 }, HOJE)).toBe(true);
    expect(podeJogar({ dia: 30, mes: 11, ano: 2010 }, HOJE)).toBe(false);
    expect(podeJogar({ dia: 1, mes: 12, ano: 2010 }, HOJE)).toBe(false);
    expect(podeJogar({ dia: 29, mes: 2, ano: 2000 }, HOJE)).toBe(true);
    expect(podeJogar({ dia: 28, mes: 2, ano: 2010 }, { ano: 2026, mes: 2, dia: 27 })).toBe(false);
  });
});

describe("propriedades de data (fast-check)", () => {
  it("parseDataCompleta e parseDiaMes nunca lancam erro e devolvem inteiros na faixa", () => {
    fc.assert(
      fc.property(fc.string(), (texto) => {
        const dc = parseDataCompleta(texto, HOJE);
        if (dc !== null) {
          expect(Number.isInteger(dc.dia)).toBe(true);
          expect(Number.isInteger(dc.mes)).toBe(true);
          expect(Number.isInteger(dc.ano)).toBe(true);
          expect(dc.mes).toBeGreaterThanOrEqual(1);
          expect(dc.mes).toBeLessThanOrEqual(12);
          expect(dc.dia).toBeGreaterThanOrEqual(1);
          expect(dc.dia).toBeLessThanOrEqual(31);
          expect(dc.ano).toBeGreaterThanOrEqual(HOJE.ano - 120);
          expect(dc.ano).toBeLessThanOrEqual(HOJE.ano);
        }

        const dm = parseDiaMes(texto);
        if (dm !== null) {
          expect(Number.isInteger(dm.dia)).toBe(true);
          expect(Number.isInteger(dm.mes)).toBe(true);
          expect(dm.mes).toBeGreaterThanOrEqual(1);
          expect(dm.mes).toBeLessThanOrEqual(12);
          expect(dm.dia).toBeGreaterThanOrEqual(1);
          expect(dm.dia).toBeLessThanOrEqual(31);
        }
      }),
      { numRuns: 1000, seed: 20261129 },
    );
  });

  it("idadeEm bate com oraculo de comparacao de tuplas", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1906, max: 2026 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        fc.integer({ min: 2000, max: 2030 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        (anoN, mesN, diaN, anoH, mesH, diaH) => {
          const antesDoAniversario = mesH < mesN || (mesH === mesN && diaH < diaN);
          const esperado = anoH - anoN - (antesDoAniversario ? 1 : 0);
          expect(idadeEm({ ano: anoN, mes: mesN, dia: diaN }, { ano: anoH, mes: mesH, dia: diaH })).toBe(esperado);
        },
      ),
      { numRuns: 1000, seed: 20261129 },
    );
  });
});
