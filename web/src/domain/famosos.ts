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
  ocupacao: string;
  brasil?: boolean;
  area?: Area | (string & {});
};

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
