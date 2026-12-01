// Leitura deterministica de campos do cadastro do Dia 1 (ADR-0016).
import { parseDataCompleta, parseDiaMes, type DataCompleta, type DiaMes, type Hoje } from "./data";
import { normalizar } from "./input";

export type TipoCampo = "data-completa" | "dia-mes" | "sim-nao" | "preferencia";
export type DonoCampo = "jogador" | "pai" | "mae" | "conjuge";

export type Campo = {
  id: string;
  tipo: TipoCampo;
  dono?: DonoCampo;
  obrigatorio?: boolean;
  sensivel?: boolean;
  /** So em data-completa: idade minima para jogar */
  idadeMinima?: number;
};

export type Valor =
  | DataCompleta
  | DiaMes
  | "sim"
  | "nao"
  | "complicado"
  | "homens"
  | "mulheres"
  | "ambos"
  | "nenhum";

export type Coletado = {
  campo: string;
  valor: Valor | null;
  dono?: DonoCampo;
  motivo?: "recusou" | "desconhecido" | "sem-consentimento" | "idade-minima";
};

export function valorPorDono(
  ficha: Readonly<Record<string, Coletado>> | undefined,
  dono: DonoCampo,
): Valor | null {
  if (!ficha) return null;
  const achado = Object.values(ficha).find((c) => c.dono === dono);
  return achado ? achado.valor : null;
}

export type LeituraCampo =
  | { ok: true; valor: Valor | null; motivo?: "recusou" | "desconhecido" }
  | { ok: false };

const RECUSA_FRASES = [
  "prefiro nao",
  "nao quero dizer",
  "nao quero responder",
  "nao vou dizer",
  "nao informar",
  "sem resposta",
];
const RECUSA_TOKENS = new Set(["passo", "pular"]);
const DESCONHECIDO_FRASES = ["nao sei", "nao lembro", "esqueci"];

const SIM_PALAVRAS = new Set(["sim", "tenho", "casado", "casada", "claro", "uniao"]);
const NAO_PALAVRAS = new Set(["nao", "solteiro", "solteira", "sozinho", "sozinha", "nunca"]);
const SOLTEIRO_PALAVRAS = new Set(["solteiro", "solteira", "sozinho", "sozinha"]);
const CASADO_NEGAVEL = new Set(["tenho", "casado", "casada"]);

const HOMENS_PALAVRAS = new Set(["homem", "homens", "rapaz", "rapazes", "menino", "meninos"]);
const MULHERES_PALAVRAS = new Set(["mulher", "mulheres", "moca", "mocas", "menina", "meninas"]);
const AMBOS_TOKENS = new Set(["ambos", "ambas", "tanto", "qualquer"]);
const AMBOS_FRASES = ["os dois", "as duas"];
const NENHUM_PALAVRAS = new Set(["nenhum", "nenhuma", "ninguem"]);

function tokenizar(texto: string): string[] {
  return normalizar(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function contemFrase(frase: string, alvos: readonly string[]): boolean {
  return alvos.some((a) => frase.includes(` ${a} `));
}

type SinalSimNao = "sim" | "nao" | "complicado";

type SinaisSimNao = Record<SinalSimNao, boolean>;

/** "nao" seguido (em ate 2 tokens) de solteiro vira "sim"; de casado/tenho vira "nao". */
function casarNegacao(tokens: string[], i: number): { sinal: "sim" | "nao"; proximo: number } | null {
  for (let d = 1; d <= 2 && i + d < tokens.length; d += 1) {
    const prox = tokens[i + d];
    if (prox && SOLTEIRO_PALAVRAS.has(prox)) return { sinal: "sim", proximo: i + d + 1 };
    if (prox && CASADO_NEGAVEL.has(prox)) return { sinal: "nao", proximo: i + d + 1 };
  }
  return null;
}

function sinalDaPalavra(w: string): SinalSimNao | null {
  if (SIM_PALAVRAS.has(w)) return "sim";
  if (NAO_PALAVRAS.has(w)) return "nao";
  if (w === "complicado") return "complicado";
  return null;
}

function decidirSimNao(s: SinaisSimNao): LeituraCampo {
  if (s.sim && s.nao) return { ok: false };
  if (s.complicado) return s.sim || s.nao ? { ok: false } : { ok: true, valor: "complicado" };
  if (s.sim) return { ok: true, valor: "sim" };
  if (s.nao) return { ok: true, valor: "nao" };
  return { ok: false };
}

export function lerSimNao(tokens: string[]): LeituraCampo {
  const sinais: SinaisSimNao = { sim: false, nao: false, complicado: false };
  let i = 0;
  while (i < tokens.length) {
    const w = tokens[i] ?? "";
    const negacao = w === "nao" ? casarNegacao(tokens, i) : null;
    if (negacao) {
      sinais[negacao.sinal] = true;
      i = negacao.proximo;
      continue;
    }
    const sinal = sinalDaPalavra(w);
    if (sinal) sinais[sinal] = true;
    i += 1;
  }
  return decidirSimNao(sinais);
}

function lerPreferencia(tokens: string[], frase: string): LeituraCampo {
  if (tokens.some((w) => w === "nao" || w === "nunca" || w === "nem" || w === "jamais")) {
    return { ok: false };
  }

  const temHomens = tokens.some((w) => HOMENS_PALAVRAS.has(w));
  const temMulheres = tokens.some((w) => MULHERES_PALAVRAS.has(w));
  const temAmbos = tokens.some((w) => AMBOS_TOKENS.has(w)) || contemFrase(frase, AMBOS_FRASES) || (temHomens && temMulheres);
  const temNenhum = tokens.some((w) => NENHUM_PALAVRAS.has(w));

  if (temAmbos && !temNenhum) return { ok: true, valor: "ambos" };
  if (temNenhum && !temHomens && !temMulheres && !temAmbos) return { ok: true, valor: "nenhum" };
  if (temHomens && !temMulheres && !temNenhum) return { ok: true, valor: "homens" };
  if (temMulheres && !temHomens && !temNenhum) return { ok: true, valor: "mulheres" };
  return { ok: false };
}

type ParserCampo = (texto: string, tokens: string[], frase: string, hoje?: Hoje) => LeituraCampo;

const PARSERS: Record<TipoCampo, ParserCampo> = {
  "data-completa": (texto, _tokens, _frase, hoje) => {
    if (!hoje) throw new Error("deps.hoje e obrigatorio para cena com campo data-completa");
    const valor = parseDataCompleta(texto, hoje);
    return valor ? { ok: true, valor } : { ok: false };
  },
  "dia-mes": (texto) => {
    const valor = parseDiaMes(texto);
    return valor ? { ok: true, valor } : { ok: false };
  },
  "sim-nao": (_texto, tokens) => lerSimNao(tokens),
  preferencia: (_texto, tokens, frase) => lerPreferencia(tokens, frase),
};

export const PARSERS_CAMPO: ReadonlySet<TipoCampo> = new Set(Object.keys(PARSERS) as TipoCampo[]);

export function temParserCampo(tipo: string): boolean {
  return PARSERS_CAMPO.has(tipo as TipoCampo);
}

export function podePerguntar(campo: Campo, consentimentoSensivel: boolean): boolean {
  return campo.sensivel ? consentimentoSensivel : true;
}

export function lerCampo(campo: Campo, texto: string, hoje?: Hoje): LeituraCampo {
  const tokens = tokenizar(texto);
  const frase = ` ${tokens.join(" ")} `;

  if (tokens.some((w) => RECUSA_TOKENS.has(w)) || contemFrase(frase, RECUSA_FRASES)) {
    return campo.obrigatorio ? { ok: false } : { ok: true, valor: null, motivo: "recusou" };
  }

  if (contemFrase(frase, DESCONHECIDO_FRASES)) {
    return campo.tipo === "dia-mes" ? { ok: true, valor: null, motivo: "desconhecido" } : { ok: false };
  }

  return PARSERS[campo.tipo](texto, tokens, frase, hoje);
}
