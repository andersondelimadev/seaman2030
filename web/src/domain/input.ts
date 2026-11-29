// ADR-0009: entrada do jogador curta e rígida. Validada SEMPRE no servidor.
export type InputLimits = { maxWords: number; maxChars: number };
export const DEFAULT_LIMITS: InputLimits = { maxWords: 10, maxChars: 120 };
export const REFUSAL_LINE = "Curto. Tenta de novo.";

export type InputCheck =
  | { ok: true; text: string }
  | { ok: false; reason: "vazio" | "palavras" | "caracteres" };

export function countWords(text: string): number {
  const t = text.trim();
  return t === "" ? 0 : t.split(/\s+/).length;
}

export function validateInput(raw: string, limits: InputLimits = DEFAULT_LIMITS): InputCheck {
  const text = raw.trim();
  if (text === "") return { ok: false, reason: "vazio" };
  if (text.length > limits.maxChars) return { ok: false, reason: "caracteres" };
  if (countWords(text) > limits.maxWords) return { ok: false, reason: "palavras" };
  return { ok: true, text };
}
