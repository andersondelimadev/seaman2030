import { describe, expect, it } from "vitest";
import type { Brain } from "../src/brain/brain";
import { FallbackBrain } from "../src/brain/fallback";

const roteiro: Brain = { reply: async () => ({ fala: "reserva", origem: "roteiro" }) };
const entrada = { apelido: "Dedé", mensagem: "oi" };

describe("reserva da LLM (ADR-0006, teste 4)", () => {
  it("usa a LLM quando ela responde", async () => {
    const llm: Brain = { reply: async () => ({ fala: "da llm", origem: "llm" }) };
    expect((await new FallbackBrain(llm, roteiro, 100).reply(entrada)).origem).toBe("llm");
  });
  it("cai no roteiro em erro 429 simulado", async () => {
    const llm: Brain = { reply: async () => { throw new Error("429 Too Many Requests"); } };
    expect(await new FallbackBrain(llm, roteiro, 100).reply(entrada)).toEqual({ fala: "reserva", origem: "roteiro" });
  });
  it("cai no roteiro em timeout", async () => {
    const llm: Brain = { reply: () => new Promise(() => {}) };
    expect((await new FallbackBrain(llm, roteiro, 20).reply(entrada)).origem).toBe("roteiro");
  });
});
