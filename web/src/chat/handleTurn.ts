// Um turno de conversa. Ordem importa:
//  1) valida a entrada ANTES do Brain (ADR-0009): mensagem longa não custa nada, não avança e não irrita;
//  2) lê a resposta e decide (ADR-0014): resposta inapropriada NÃO chega ao Brain; o motor repete a pergunta com mais raiva;
//  3) monta o ENVELOPE seguro (ADR-0007): único ponto por onde o texto chega ao Brain;
//  4) só aceita do cliente apelido e mensagem (item 4, opção B): ultimaFala, fatos e humor vêm do SERVIDOR.
import type { Brain } from "../brain/brain";
import { falaDeRepeticao, normalizarHumor, proximoHumor, respostaApropriada, tomDoBicho, type Humor } from "../domain/humor";
import { DEFAULT_LIMITS, REFUSAL_LINE, validateInput, type InputLimits } from "../domain/input";
import { buildLlmPayload } from "../domain/payload";
import { readAnswer } from "../domain/reader";
import type { Rng } from "../domain/rng";
import type { Scene } from "../domain/scene";

export type TurnInput = { apelido: string; mensagem: string }; // vem do cliente
export type TurnState = { ultimaFala?: string; fatos?: readonly string[]; humor?: Humor }; // vem do servidor
/** `avancou` = o passo do roteiro avançou (a resposta foi apropriada). */
export type TurnResult = { avancou: boolean; fala: string; humor: Humor };
export type TurnDeps = {
  brain: Brain;
  limits?: InputLimits;
  /** Sem cena, não há regra de resposta apropriada: tudo avança. */
  scene?: Scene;
  rng?: Rng;
};

export async function handleTurn(deps: TurnDeps, input: TurnInput, estado: TurnState = {}): Promise<TurnResult> {
  const humorAtual = normalizarHumor(estado.humor);
  const check = validateInput(input.mensagem, deps.limits ?? DEFAULT_LIMITS);
  if (!check.ok) return { avancou: false, fala: REFUSAL_LINE, humor: humorAtual };

  if (deps.scene && !respostaApropriada(deps.scene, readAnswer(check.text))) {
    const humor = proximoHumor(humorAtual, false);
    return { avancou: false, fala: falaDeRepeticao(deps.scene, humor.raiva, deps.rng ?? (() => 0), tomDoBicho(humor.rancor)), humor };
  }

  const payload = buildLlmPayload({ apelido: input.apelido, mensagem: check.text, fatos: estado.fatos ?? [] });
  const out = await deps.brain.reply({ ...payload, ultimaFala: estado.ultimaFala, rancor: humorAtual.rancor });
  return { avancou: true, fala: out.fala, humor: proximoHumor(humorAtual, true) };
}
