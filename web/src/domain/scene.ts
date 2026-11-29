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
