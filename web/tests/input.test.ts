import { describe, expect, it } from "vitest";
import { countWords, validateInput } from "../src/domain/input";

describe("limite de entrada (ADR-0009)", () => {
  it("aceita 10 palavras", () => {
    expect(validateInput("um dois tres quatro cinco seis sete oito nove dez").ok).toBe(true);
  });
  it("recusa 11 palavras", () => {
    const r = validateInput("um dois tres quatro cinco seis sete oito nove dez onze");
    expect(r).toEqual({ ok: false, reason: "palavras" });
  });
  it("recusa mais de 120 caracteres mesmo com poucas palavras", () => {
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
