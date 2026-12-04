// Escolha deterministica de aniversariante famoso por dia e mes (ADR-0018, ADR-0029).
// Puro: sem rede, sem Date, sem importar brain/, chat/ ou infra/.
import type { Rng } from "./rng";

export type AreaComFala =
  | "musica"
  | "cinema-tv"
  | "desenho-artes"
  | "culinaria"
  | "esporte"
  | "ciencia"
  | "literatura"
  | "politica";

export type Area = AreaComFala | "outros";

export type Pessoa = {
  nome: string;
  ano: number;
  brasil?: boolean;
  area: Area | (string & {});
};

export const AREAS_TODAS: readonly Area[] = [
  "musica",
  "cinema-tv",
  "desenho-artes",
  "culinaria",
  "esporte",
  "ciencia",
  "literatura",
  "politica",
  "outros",
];

const AREAS_VALIDAS = new Set<string>([
  "musica",
  "cinema-tv",
  "desenho-artes",
  "culinaria",
  "esporte",
  "ciencia",
  "literatura",
  "politica",
]);

/** Tabela configuravel area -> expressao falada (ADR-0024, T26.5.1). */
export const EXPRESSOES_AREA: Readonly<Record<Area, string>> = {
  musica: "da música",
  "cinema-tv": "do cinema ou da TV",
  "desenho-artes": "das artes",
  culinaria: "da culinária",
  esporte: "do esporte",
  ciencia: "da ciência",
  literatura: "da literatura",
  politica: "da política",
  outros: "figura conhecida",
};

export function validarExpressoesArea(
  mapa: Readonly<Record<string, string>>,
): Readonly<Record<Area, string>> {
  for (const area of AREAS_TODAS) {
    const expr = mapa[area];
    if (typeof expr !== "string" || expr.trim().length === 0) {
      throw new Error(`Expressao ausente ou vazia para area: ${area}`);
    }
  }
  return mapa as Readonly<Record<Area, string>>;
}

export function expressaoDaArea(
  area: string | undefined,
  mapa: Readonly<Record<string, string>> = EXPRESSOES_AREA,
): string {
  const validada = validarExpressoesArea(mapa);
  if (area && area in validada) {
    return validada[area as Area];
  }
  return validada.outros;
}

export type TabelaFamosos = Readonly<Record<string, readonly Pessoa[]>>;

export function chaveDiaMes(dia: number, mes: number): string {
  return `${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function escolherFamoso(
  dia: number,
  mes: number,
  rng: Rng,
  jaUsados: readonly string[] = [],
  tabela: TabelaFamosos = {},
): Pessoa | null {
  const lista = tabela[chaveDiaMes(dia, mes)];
  if (!lista || lista.length === 0) return null;

  const usados = new Set(jaUsados);
  const disponiveis = lista.filter((p) => !usados.has(p.nome));
  if (disponiveis.length === 0) return null;

  return disponiveis[Math.floor(rng() * disponiveis.length)] ?? null;
}

function contarAreas(lista: readonly Pessoa[]): Map<AreaComFala, number> {
  const contagem = new Map<AreaComFala, number>();
  for (const p of lista) {
    const area = p.area ?? "outros";
    if (!AREAS_VALIDAS.has(area)) continue;
    const valida = area as AreaComFala;
    contagem.set(valida, (contagem.get(valida) ?? 0) + 1);
  }
  return contagem;
}

export function areaDominante(lista: readonly Pessoa[], minimo: number): Area | null {
  const contagem = contarAreas(lista);
  let melhor: Area | null = null;
  let max = 0;
  let empate = false;

  for (const [area, qtd] of contagem.entries()) {
    if (qtd > max) {
      melhor = area;
      max = qtd;
      empate = false;
    } else if (qtd === max) {
      empate = true;
    }
  }

  if (empate || max < minimo) return null;
  return melhor;
}
