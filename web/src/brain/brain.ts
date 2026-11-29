// Porta (interface) do "cérebro". O motor não sabe se atrás há roteiro ou LLM.
// O cérebro só recebe o ENVELOPE seguro (apelido, mensagem, fatos): nunca a ficha do jogador.
import type { LlmPayload } from "../domain/payload";

export type BrainInput = LlmPayload & { ultimaFala?: string };
export type BrainOutput = { fala: string; origem: "roteiro" | "llm" };
export type BrainOptions = { signal?: AbortSignal };

export interface Brain {
  reply(input: BrainInput, opts?: BrainOptions): Promise<BrainOutput>;
}
