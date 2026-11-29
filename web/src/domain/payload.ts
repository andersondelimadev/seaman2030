// ADR-0007: o ENVELOPE (payload) que sai para a LLM. Só 3 campos.
// Decisão do item 1: o servidor nunca carrega o nome do Google nem o e-mail do perfil;
// o que o jogador DIZ (inclusive o próprio nome) é voluntário. Mas e-mails e links nunca saem.
import { limparTexto } from "./patterns";

export type LlmPayload = { apelido: string; mensagem: string; fatos: string[] };

export function buildLlmPayload(
  entrada: { apelido: string; mensagem: string; fatos: readonly string[] },
  maxFatos = 5,
): LlmPayload {
  // Fato que contenha e-mail/link é DESCARTADO (um fato cortado confundiria o bicho).
  const seguros = entrada.fatos.filter((f) => limparTexto(f) === f);
  return {
    apelido: limparTexto(entrada.apelido),
    mensagem: limparTexto(entrada.mensagem),
    fatos: seguros.slice(0, maxFatos),
  };
}
