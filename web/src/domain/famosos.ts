// Escolha deterministica de aniversariante famoso por dia e mes (ADR-0018).
// Puro: sem rede, sem Date, sem importar brain/, chat/ ou infra/.
import type { Rng } from "./rng";

export type Pessoa = {
  nome: string;
  ano: number;
  ocupacao: string;
  brasil?: boolean;
};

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
