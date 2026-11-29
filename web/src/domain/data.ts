// Parser e validacao deterministica de datas e idade (ADR-0016).
// Puro: o relogio entra por parametro (`hoje`), nunca via `Date`.
import { normalizar } from "./input";

export type Hoje = { ano: number; mes: number; dia: number };
export type DataCompleta = { dia: number; mes: number; ano: number };
export type DiaMes = { dia: number; mes: number };

export const IDADE_MINIMA = 16;

const PALAVRAS_DESCARTADAS = new Set(["dia", "de", "do", "da", "em", "no", "na", "nasci"]);

const UNIDADES: Record<string, number> = {
  primeiro: 1,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
};

const NUMEROS_DIA: Record<string, number> = {
  ...UNIDADES,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  catorze: 14,
  quatorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
};

const MESES: Record<string, number> = {
  janeiro: 1,
  jan: 1,
  fevereiro: 2,
  fev: 2,
  marco: 3,
  mar: 3,
  abril: 4,
  abr: 4,
  maio: 5,
  mai: 5,
  junho: 6,
  jun: 6,
  julho: 7,
  jul: 7,
  agosto: 8,
  ago: 8,
  setembro: 9,
  set: 9,
  outubro: 10,
  out: 10,
  novembro: 11,
  nov: 11,
  dezembro: 12,
  dez: 12,
};

const DIAS_POR_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function ehBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMes(mes: number, bissexto: boolean): number {
  if (mes === 2 && bissexto) return 29;
  return DIAS_POR_MES[mes - 1] ?? 0;
}

function tokenizar(texto: string): string[] {
  const limpo = normalizar(texto.replace(/[º°ª]/g, ""))
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[/.,-]/g, " ");

  const tokens = limpo
    .split(/\s+/)
    .filter((t) => t.length > 0 && !PALAVRAS_DESCARTADAS.has(t));

  const primeiro = tokens[0];
  if (tokens.length === 1 && primeiro && /^\d{8}$/.test(primeiro)) {
    return [primeiro.slice(0, 2), primeiro.slice(2, 4), primeiro.slice(4, 8)];
  }
  return tokens;
}

function lerDia(tokens: string[], pos: number): { dia: number; prox: number } | null {
  const t = tokens[pos];
  if (!t) return null;

  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t);
    return n >= 1 && n <= 31 ? { dia: n, prox: pos + 1 } : null;
  }

  if ((t === "vinte" || t === "trinta") && tokens[pos + 1] === "e") {
    const unitToken = tokens[pos + 2];
    const unidade = unitToken ? UNIDADES[unitToken] : undefined;
    if (unidade !== undefined && unitToken !== "primeiro") {
      const n = (t === "vinte" ? 20 : 30) + unidade;
      if (n <= 31) return { dia: n, prox: pos + 3 };
    }
    return null;
  }

  const n = NUMEROS_DIA[t];
  return n !== undefined ? { dia: n, prox: pos + 1 } : null;
}

function lerMes(tokens: string[], pos: number): { mes: number; prox: number } | null {
  const t = tokens[pos];
  if (!t) return null;

  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t);
    return n >= 1 && n <= 12 ? { mes: n, prox: pos + 1 } : null;
  }

  const m = MESES[t];
  return m !== undefined ? { mes: m, prox: pos + 1 } : null;
}

function lerAno(tokens: string[], pos: number): { ano: number; prox: number } | null {
  const t = tokens[pos];
  if (!t || !/^\d{4}$/.test(t)) return null;
  return { ano: Number(t), prox: pos + 1 };
}

function ehFutura(data: DataCompleta, hoje: Hoje): boolean {
  if (data.ano !== hoje.ano) return data.ano > hoje.ano;
  if (data.mes !== hoje.mes) return data.mes > hoje.mes;
  return data.dia > hoje.dia;
}

export function parseDataCompleta(texto: string, hoje: Hoje): DataCompleta | null {
  const tokens = tokenizar(texto);
  const d = lerDia(tokens, 0);
  if (!d) return null;
  const m = lerMes(tokens, d.prox);
  if (!m) return null;
  const a = lerAno(tokens, m.prox);
  if (!a || a.prox !== tokens.length) return null;

  if (a.ano < hoje.ano - 120 || a.ano > hoje.ano) return null;
  if (d.dia > diasNoMes(m.mes, ehBissexto(a.ano))) return null;

  const resultado: DataCompleta = { dia: d.dia, mes: m.mes, ano: a.ano };
  if (ehFutura(resultado, hoje)) return null;
  return resultado;
}

export function parseDiaMes(texto: string): DiaMes | null {
  const tokens = tokenizar(texto);
  const d = lerDia(tokens, 0);
  if (!d) return null;
  const m = lerMes(tokens, d.prox);
  if (!m) return null;

  let prox = m.prox;
  if (prox < tokens.length) {
    const a = lerAno(tokens, prox);
    if (!a) return null;
    prox = a.prox;
  }
  if (prox !== tokens.length) return null;

  if (d.dia > diasNoMes(m.mes, true)) return null;
  return { dia: d.dia, mes: m.mes };
}

export function idadeEm(nasc: DataCompleta, hoje: Hoje): number {
  const antes = hoje.mes < nasc.mes || (hoje.mes === nasc.mes && hoje.dia < nasc.dia);
  return hoje.ano - nasc.ano - (antes ? 1 : 0);
}

export function podeJogar(nasc: DataCompleta, hoje: Hoje): boolean {
  return idadeEm(nasc, hoje) >= IDADE_MINIMA;
}
