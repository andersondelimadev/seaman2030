import { describe, expect, it, vi } from "vitest";
import type { Brain } from "../src/brain/brain";
import { FallbackBrain, type MotivoReserva } from "../src/brain/fallback";

const roteiro: Brain = { reply: async () => ({ fala: "reserva", origem: "roteiro" }) };
const entrada = { apelido: "Dedé", mensagem: "oi", fatos: [] as string[] };
const llmOk = (fala: string): Brain => ({ reply: async () => ({ fala, origem: "llm" }) });

describe("reserva da LLM (ADR-0006)", () => {
  it("usa a LLM quando ela responde bem", async () => {
    const r = await new FallbackBrain(llmOk("Boa tarde."), roteiro, { timeoutMs: 100 }).reply(entrada);
    expect(r).toEqual({ fala: "Boa tarde.", origem: "llm" });
  });
  it("cai no roteiro em erro 429 e avisa o motivo 'limite'", async () => {
    const onFallback = vi.fn();
    const llm: Brain = { reply: async () => { throw Object.assign(new Error("Too Many Requests"), { status: 429 }); } };
    const r = await new FallbackBrain(llm, roteiro, { timeoutMs: 100, onFallback }).reply(entrada);
    expect(r.origem).toBe("roteiro");
    expect(onFallback).toHaveBeenCalledWith("limite");
  });
  it("cai no roteiro em erro comum e avisa 'erro'", async () => {
    const onFallback = vi.fn();
    const llm: Brain = { reply: async () => { throw new Error("boom"); } };
    await new FallbackBrain(llm, roteiro, { timeoutMs: 100, onFallback }).reply(entrada);
    expect(onFallback).toHaveBeenCalledWith("erro");
  });
  it("o aviso nunca carrega o texto da mensagem (privacidade)", async () => {
    const motivos: MotivoReserva[] = [];
    const llm: Brain = { reply: async () => { throw new Error("segredo do jogador"); } };
    await new FallbackBrain(llm, roteiro, { timeoutMs: 100, onFallback: (m) => motivos.push(m) }).reply(entrada);
    expect(JSON.stringify(motivos)).not.toContain("segredo");
  });
  it("timeout: usa o roteiro, avisa 'timeout' e CANCELA a chamada à LLM", async () => {
    const onFallback = vi.fn();
    let sinal: AbortSignal | undefined;
    const llm: Brain = { reply: (_i, opts) => { sinal = opts?.signal; return new Promise(() => {}); } };
    const r = await new FallbackBrain(llm, roteiro, { timeoutMs: 20, onFallback }).reply(entrada);
    expect(r.origem).toBe("roteiro");
    expect(onFallback).toHaveBeenCalledWith("timeout");
    expect(sinal?.aborted).toBe(true);
  });
  it("se a LLM responde a tempo, o sinal NÃO é cancelado", async () => {
    let sinal: AbortSignal | undefined;
    const llm: Brain = { reply: async (_i, opts) => { sinal = opts?.signal; return { fala: "ok.", origem: "llm" }; } };
    await new FallbackBrain(llm, roteiro, { timeoutMs: 100 }).reply(entrada);
    expect(sinal?.aborted).toBe(false);
  });
  it.each([
    ["vazia", ""],
    ["longa", "a".repeat(5000)],
    ["com link", "veja https://x.com"],
    ["com e-mail", "fale com a@b.com"],
    ["com markdown", "**oi**"],
  ])("fala %s da LLM é barrada pelo Guard e vira roteiro", async (_n, fala) => {
    const onFallback = vi.fn();
    const r = await new FallbackBrain(llmOk(fala), roteiro, { timeoutMs: 100, onFallback }).reply(entrada);
    expect(r).toEqual({ fala: "reserva", origem: "roteiro" });
    expect(onFallback).toHaveBeenCalledWith("guard");
  });
  it("se a própria reserva falhar, o erro aparece (não é engolido)", async () => {
    const quebrada: Brain = { reply: async () => { throw new Error("reserva quebrou"); } };
    const llm: Brain = { reply: async () => { throw new Error("x"); } };
    await expect(new FallbackBrain(llm, quebrada, { timeoutMs: 50 }).reply(entrada)).rejects.toThrow("reserva quebrou");
  });
});
