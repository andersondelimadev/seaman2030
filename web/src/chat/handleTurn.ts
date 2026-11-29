// Um turno de conversa. Ordem importa:
//  1) valida a entrada ANTES do Brain (ADR-0009): mensagem longa não custa nada e não avança o passo;
//  2) monta o ENVELOPE seguro (ADR-0007): único ponto por onde o texto chega ao Brain;
//  3) só aceita do cliente apelido e mensagem (item 4, opção B): ultimaFala e fatos vêm do SERVIDOR.
import type { Brain } from "../brain/brain";
import { DEFAULT_LIMITS, REFUSAL_LINE, validateInput, type InputLimits } from "../domain/input";
import { buildLlmPayload } from "../domain/payload";

export type TurnInput = { apelido: string; mensagem: string }; // vem do cliente
export type TurnState = { ultimaFala?: string; fatos?: readonly string[] }; // vem do servidor
export type TurnResult = { avancou: boolean; fala: string };

export async function handleTurn(
  deps: { brain: Brain; limits?: InputLimits },
  input: TurnInput,
  estado: TurnState = {},
): Promise<TurnResult> {
  const check = validateInput(input.mensagem, deps.limits ?? DEFAULT_LIMITS);
  if (!check.ok) return { avancou: false, fala: REFUSAL_LINE };
  const payload = buildLlmPayload({ apelido: input.apelido, mensagem: check.text, fatos: estado.fatos ?? [] });
  const out = await deps.brain.reply({ ...payload, ultimaFala: estado.ultimaFala });
  return { avancou: true, fala: out.fala };
}
