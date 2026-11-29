// ADR-0007: nível A de contexto. Nunca sai e-mail nem nome do Google.
export type Profile = { apelido: string; email: string; nomeGoogle: string };
export type LlmPayload = { apelido: string; mensagem: string; fatos: string[] };

export function buildLlmPayload(profile: Profile, mensagem: string, fatos: readonly string[], maxFatos = 5): LlmPayload {
  const proibidos = [profile.email, profile.nomeGoogle].map((s) => s.toLowerCase()).filter((s) => s !== "");
  const seguros = fatos.filter((f) => !proibidos.some((p) => f.toLowerCase().includes(p)));
  return { apelido: profile.apelido, mensagem, fatos: seguros.slice(0, maxFatos) };
}
