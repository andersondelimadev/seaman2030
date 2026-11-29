// Guard (revisão, item 6): a fala do bicho precisa funcionar numa VOZ (TTS).
// Sem link, e-mail, emoji, markdown nem símbolos que a voz leria mal; nada vazio nem longo.
import { normalizar } from "./input";
import { temEmail, temLink } from "./patterns";

export type MotivoGuard = "vazia" | "longa" | "email" | "link" | "simbolo";
export type GuardResult = { ok: true; fala: string } | { ok: false; motivo: MotivoGuard };

export const MAX_CHARS_FALA = 280;
const SIMBOLO = /[*_#`~|<>[\]{}\\^=/]|\p{Extended_Pictographic}/u;

export function validarFala(raw: string, maxChars: number = MAX_CHARS_FALA): GuardResult {
  const fala = normalizar(raw);
  if (fala === "") return { ok: false, motivo: "vazia" };
  if (Array.from(fala).length > maxChars) return { ok: false, motivo: "longa" };
  if (temEmail(fala)) return { ok: false, motivo: "email" };
  if (temLink(fala)) return { ok: false, motivo: "link" };
  if (SIMBOLO.test(fala)) return { ok: false, motivo: "simbolo" };
  return { ok: true, fala };
}
