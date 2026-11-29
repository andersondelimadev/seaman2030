// ADR-0010: cena = abertura + leitura + reação (dados, não código).
import type { Campo, Coletado } from "./campos";
import { pickWeighted, type Rng, type Weighted } from "./rng";

export type Reading = "concorda" | "discorda" | "pergunta" | "incerto" | "vago" | "ofensivo";
export type ReactionKind = "concordar" | "discordar" | "perguntar" | "opinar" | "desviar" | "imprevisivel";
export type SceneLine = Weighted & { tipo: ReactionKind; tom?: Tom };
/** ADR-0015: jeito de falar. Falas sem `tom` são "normal". */
export type Tom = "normal" | "passivo-agressivo";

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
  /** ADR-0015: o mesmo que `repete`, para o tom passivo-agressivo. */
  repetePassivo?: readonly (readonly string[])[];
  /** ADR-0016: coleta deterministica de dado pessoal em cena. */
  campo?: Campo;
  /** ADR-0019: cena so entra se a ficha tiver este campo com este valor. */
  condicao?: { campo: string; valor: string };
  confirmacoes?: readonly string[];
  semDado?: readonly string[];
  pulou?: readonly string[];
  recusaIdade?: readonly string[];
};

export function cenaAtendeCondicao(scene: Scene, ficha: Readonly<Record<string, Coletado>>): boolean {
  if (!scene.condicao) return true;
  return ficha[scene.condicao.campo]?.valor === scene.condicao.valor;
}

/** Falas do tom pedido; se a cena não tem nenhuma desse tom, cai nas normais. */
export function linhasDoTom(lines: readonly SceneLine[], tom: Tom): SceneLine[] {
  const doTom = lines.filter((l) => (l.tom ?? "normal") === tom);
  return doTom.length > 0 ? doTom : lines.filter((l) => (l.tom ?? "normal") === "normal");
}

export function chooseReaction(
  scene: Scene,
  reading: Reading,
  rng: Rng,
  lastLine?: string,
  tom: Tom = "normal",
): { fala: string; tipo: ReactionKind | "neutra" } {
  const lines = linhasDoTom(scene.reacoes[reading] ?? [], tom);
  const picked = pickWeighted(lines, rng, lastLine);
  return picked ? { fala: picked.fala, tipo: picked.tipo } : { fala: scene.neutra, tipo: "neutra" };
}
