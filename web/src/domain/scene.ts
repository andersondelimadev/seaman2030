// ADR-0010: cena = abertura + leitura + reação (dados, não código).
import { pickWeighted, type Rng, type Weighted } from "./rng";

export type Reading = "concorda" | "discorda" | "pergunta" | "incerto" | "vago" | "ofensivo";
export type ReactionKind = "concordar" | "discordar" | "perguntar" | "opinar" | "desviar" | "imprevisivel";
export type SceneLine = Weighted & { tipo: ReactionKind };

export type Scene = {
  id: string;
  abertura: string;
  /** Fala neutra quando não há reação para a leitura (ex.: "Hm. Continue."). */
  neutra: string;
  reacoes: Partial<Record<Reading, SceneLine[]>>;
  /** ADR-0014: leituras que contam como resposta apropriada. Ausente = aceita tudo. */
  espera?: readonly Reading[];
  /** ADR-0014: frases de irritação por nível de raiva (índice 0 = nível 1). */
  repete?: readonly (readonly string[])[];
};

export function chooseReaction(
  scene: Scene,
  reading: Reading,
  rng: Rng,
  lastLine?: string,
): { fala: string; tipo: ReactionKind | "neutra" } {
  const lines = scene.reacoes[reading] ?? [];
  const picked = pickWeighted(lines, rng, lastLine);
  return picked ? { fala: picked.fala, tipo: picked.tipo } : { fala: scene.neutra, tipo: "neutra" };
}
