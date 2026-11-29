// ADR-0009: entrada do jogador curta e rígida. Validada SEMPRE no servidor.
// Revisão (item 3): caracteres invisíveis viram espaço ANTES de contar, para não burlar o limite.
export type InputLimits = { maxWords: number; maxChars: number };
export const DEFAULT_LIMITS: InputLimits = { maxWords: 10, maxChars: 120 };
export const REFUSAL_LINE = "Curto. Tenta de novo.";

export type InputCheck =
  | { ok: true; text: string }
  | { ok: false; reason: "vazio" | "palavras" | "caracteres" };

/** NFKC + invisíveis/controle viram espaço + espaços colapsados + aparado. */
export function normalizar(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\p{Cf}\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string): number {
  const t = normalizar(text);
  return t === "" ? 0 : t.split(" ").length;
}

export function validateInput(raw: string, limits: InputLimits = DEFAULT_LIMITS): InputCheck {
  const text = normalizar(raw);
  if (text === "") return { ok: false, reason: "vazio" };
  if (Array.from(text).length > limits.maxChars) return { ok: false, reason: "caracteres" };
  if (text.split(" ").length > limits.maxWords) return { ok: false, reason: "palavras" };
  return { ok: true, text };
}
