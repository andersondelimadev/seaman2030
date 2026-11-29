// ADR-0014: raiva do bicho e avanço só com resposta apropriada. Puro e determinístico (decisão do motor).
import type { Rng } from "./rng";
import type { Reading, Scene } from "./scene";

export const MAX_RAIVA = 3;
export type Humor = { raiva: number };
export const HUMOR_INICIAL: Humor = { raiva: 0 };

/** O estado vem do servidor, mas é normalizado mesmo assim: inteiro entre 0 e MAX_RAIVA. */
function raivaValida(raiva: number): number {
  if (Number.isNaN(raiva)) return 0;
  return Math.min(MAX_RAIVA, Math.max(0, Math.trunc(raiva)));
}
export function normalizarHumor(humor: Humor | undefined): Humor {
  return { raiva: raivaValida(humor?.raiva ?? 0) };
}

/** Cena sem `espera` aceita qualquer leitura (compatível com cenas antigas). */
export function respostaApropriada(scene: Scene, leitura: Reading): boolean {
  return scene.espera === undefined || scene.espera.includes(leitura);
}

/** Apropriada zera a raiva; inapropriada sobe 1 até o teto. */
export function proximoHumor(humor: Humor, apropriada: boolean): Humor {
  if (apropriada) return { raiva: 0 };
  return { raiva: Math.min(MAX_RAIVA, raivaValida(humor.raiva) + 1) };
}

/** Frase de irritação do nível (1..3) + a pergunta da cena repetida. */
export function falaDeRepeticao(scene: Scene, raiva: number, rng: Rng): string {
  const nivel = Math.max(1, raivaValida(raiva));
  const variantes = scene.repete?.[nivel - 1] ?? [];
  const prefixo = variantes.length > 0 ? variantes[Math.floor(rng() * variantes.length)] : undefined;
  return prefixo ? `${prefixo} ${scene.abertura}` : scene.abertura;
}
