// Porta (interface) do "cérebro". O motor não sabe se atrás há roteiro ou LLM.
export type BrainInput = { apelido: string; mensagem: string; ultimaFala?: string };
export type BrainOutput = { fala: string; origem: "roteiro" | "llm" };
export interface Brain {
  reply(input: BrainInput): Promise<BrainOutput>;
}
