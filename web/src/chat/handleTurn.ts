// Um turno de conversa. A validação vem ANTES do Brain (ADR-0009): mensagem longa
// nunca chega ao cérebro, não custa nada e não faz o passo avançar.
import type { Brain } from "../brain/brain";
import { DEFAULT_LIMITS, REFUSAL_LINE, validateInput, type InputLimits } from "../domain/input";

export type TurnResult = { avancou: boolean; fala: string };

export async function handleTurn(
  deps: { brain: Brain; limits?: InputLimits },
  input: { apelido: string; mensagem: string; ultimaFala?: string },
): Promise<TurnResult> {
  const check = validateInput(input.mensagem, deps.limits ?? DEFAULT_LIMITS);
  if (!check.ok) return { avancou: false, fala: REFUSAL_LINE };
  const out = await deps.brain.reply({ ...input, mensagem: check.text });
  return { avancou: true, fala: out.fala };
}
