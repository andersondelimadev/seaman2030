import { describe, expect, it } from "vitest";
import { buildLlmPayload } from "../src/domain/payload";

const perfil = { apelido: "Dedé", email: "pessoa@exemplo.com", nomeGoogle: "Pessoa Silva" };

describe("privacidade do payload (ADR-0007, teste 3)", () => {
  it("não contém e-mail nem nome do Google", () => {
    const p = buildLlmPayload(perfil, "oi", ["trabalha com TI"]);
    const texto = JSON.stringify(p);
    expect(texto).not.toContain("pessoa@exemplo.com");
    expect(texto).not.toContain("Pessoa Silva");
  });
  it("descarta fato que vaze e-mail ou nome", () => {
    const p = buildLlmPayload(perfil, "oi", ["escreveu pessoa@exemplo.com", "gosta de café"]);
    expect(p.fatos).toEqual(["gosta de café"]);
  });
  it("limita a 5 fatos", () => {
    const fatos = Array.from({ length: 9 }, (_, i) => `fato ${i}`);
    expect(buildLlmPayload(perfil, "oi", fatos).fatos).toHaveLength(5);
  });
});
