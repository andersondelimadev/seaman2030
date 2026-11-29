import { describe, expect, it } from "vitest";
import { countWords, normalizar, validateInput } from "../src/domain/input";

const INVISIVEIS = ["​", "‌", "‍", "⁠", "﻿", "­", "\u0000", "\u0007"];

describe("limite de entrada (ADR-0009)", () => {
  it("aceita 10 palavras", () => {
    expect(validateInput("um dois tres quatro cinco seis sete oito nove dez").ok).toBe(true);
  });
  it("recusa 11 palavras", () => {
    expect(validateInput("um dois tres quatro cinco seis sete oito nove dez onze")).toEqual({ ok: false, reason: "palavras" });
  });
  it("120 caracteres passa, 121 não (fronteira)", () => {
    expect(validateInput("a".repeat(120)).ok).toBe(true);
    expect(validateInput("a".repeat(121))).toEqual({ ok: false, reason: "caracteres" });
  });
  it("recusa vazio e só espaços", () => {
    expect(validateInput("   ")).toEqual({ ok: false, reason: "vazio" });
  });
  it("conta palavras ignorando espaços repetidos", () => {
    expect(countWords("  oi    tudo   bem ")).toBe(3);
  });
  it("respeita maxWords por passo", () => {
    expect(validateInput("um dois tres", { maxWords: 2, maxChars: 120 }).ok).toBe(false);
  });
});

describe("caracteres invisíveis (revisão, item 3)", () => {
  it.each(INVISIVEIS)("separador invisível %j conta como espaço", (inv) => {
    const onze = Array.from({ length: 11 }, () => "oi").join(inv);
    expect(validateInput(onze)).toEqual({ ok: false, reason: "palavras" });
    expect(countWords(`oi${inv}oi`)).toBe(2);
  });
  it("devolve texto normalizado (sem invisíveis, espaços colapsados)", () => {
    expect(normalizar("  oi​​tudo \n bem ")).toBe("oi tudo bem");
  });
  it("normaliza formas compatíveis (NFKC): 'ｏｉ' vira 'oi'", () => {
    expect(normalizar("ｏｉ")).toBe("oi");
  });
  it("emoji conta como 1 caractere, não 2", () => {
    expect(validateInput("😀".repeat(120)).ok).toBe(true);
  });
});
