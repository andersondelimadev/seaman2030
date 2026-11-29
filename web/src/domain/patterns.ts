// Padrões de e-mail e link, escritos E falados (voz: "fulano arroba site ponto com").
const SEM_G = (re: RegExp): RegExp => new RegExp(re.source, re.flags.replace("g", ""));

export const EMAIL_FALADO = /[\p{L}\p{N}._%+-]+\s+arroba\s+[\p{L}\p{N}-]+(?:\s+ponto\s+[\p{L}\p{N}-]+)+/giu;
export const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.[\p{L}]{2,}/giu;
export const LINK_ESCRITO =
  /(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}@.-])[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:com|net|org|br|io|dev|app|gov|edu)(?![\p{L}\p{N}])(?:\/\S*)?/giu;
export const LINK_FALADO = /[\p{L}\p{N}-]+\s+ponto\s+(?:com|net|org|br|io|dev|app)(?![\p{L}\p{N}])/giu;

export const REMOVIDO = "[removido]";

export function contem(texto: string, re: RegExp): boolean {
  return SEM_G(re).test(texto);
}
export function temEmail(texto: string): boolean {
  return contem(texto, EMAIL_FALADO) || contem(texto, EMAIL);
}
export function temLink(texto: string): boolean {
  return contem(texto, LINK_ESCRITO) || contem(texto, LINK_FALADO);
}

/** Troca e-mails e links (escritos ou falados) por [removido]. A ordem importa: e-mail antes de link. */
export function limparTexto(texto: string): string {
  return texto
    .replace(EMAIL_FALADO, REMOVIDO)
    .replace(EMAIL, REMOVIDO)
    .replace(LINK_ESCRITO, REMOVIDO)
    .replace(LINK_FALADO, REMOVIDO);
}
