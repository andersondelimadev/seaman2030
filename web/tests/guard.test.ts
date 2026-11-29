import { describe, expect, it } from "vitest";
import { validarFala } from "../src/domain/guard";

describe("Guard: fala própria para voz (revisão, item 6)", () => {
  it("aceita fala normal e devolve normalizada", () => {
    expect(validarFala("  Raro.  Anote isso.\n")).toEqual({ ok: true, fala: "Raro. Anote isso." });
  });
  it("recusa vazia", () => {
    expect(validarFala("   ")).toEqual({ ok: false, motivo: "vazia" });
  });
  it("recusa longa demais (280)", () => {
    expect(validarFala("a".repeat(281))).toEqual({ ok: false, motivo: "longa" });
    expect(validarFala("a".repeat(280)).ok).toBe(true);
  });
  it("recusa e-mail, escrito ou falado", () => {
    expect(validarFala("escreva a@b.com")).toEqual({ ok: false, motivo: "email" });
    expect(validarFala("fale com zé arroba site ponto com")).toEqual({ ok: false, motivo: "email" });
  });
  it("recusa link, escrito ou falado", () => {
    expect(validarFala("veja https://x.com")).toEqual({ ok: false, motivo: "link" });
    expect(validarFala("veja www.x.org")).toEqual({ ok: false, motivo: "link" });
    expect(validarFala("entre em site ponto com")).toEqual({ ok: false, motivo: "link" });
  });
  it.each(["**negrito**", "# título", "`código`", "item | outro", "oi 😀", "e/ou", "<b>oi</b>", "[removido]"])(
    "recusa símbolo que a voz leria mal: %s",
    (fala) => {
      expect(validarFala(fala)).toEqual({ ok: false, motivo: "simbolo" });
    },
  );
  it("aceita pontuação normal de fala", () => {
    expect(validarFala("Hm... Sério? Não acredito! Bem, tudo bem; vai.").ok).toBe(true);
  });
});
