// Modulo puro de necessidades, avisos e morte justa (ADR-0023).
// Relogio e presenca entram por parametro (puro e deterministico).
import type { Tom } from "./scene";

export type Necessidade = "luz" | "gramado" | "agua" | "comida";
export type NivelEntregavel = 1 | 2 | 3 | "critico";
export type NivelAviso = 0 | NivelEntregavel;

export type EstadoNecessidade = {
  necessidade: Necessidade;
  ultimoAtendimentoMs: number;
  niveisVistos: readonly NivelEntregavel[];
  criticoVistoEmMs?: number;
  pendentes: readonly NivelEntregavel[];
};

export type ConfigNecessidade = {
  letal: boolean;
  limiteMs: number;
};

export type ConfigVida = {
  porNecessidade: Record<Necessidade, ConfigNecessidade>;
  /** Fracoes do tempo restante: [0.60, 0.35, 0.15, 0.0] */
  limiares: readonly [number, number, number, number];
  carenciaMs: number;
  janelaPresencaMs: number;
};

const HORA_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

/** Valores iniciais ajustaveis do ADR-0023 (injetados por parametro). */
export const CONFIG_VIDA_INICIAL: ConfigVida = {
  porNecessidade: {
    // 24 h para luz e gramado e suposicao para nao letais (nao vem do ADR-0023).
    luz: { letal: false, limiteMs: 24 * HORA_MS },
    gramado: { letal: false, limiteMs: 24 * HORA_MS },
    agua: { letal: true, limiteMs: 48 * HORA_MS },
    comida: { letal: true, limiteMs: 120 * HORA_MS },
  },
  limiares: [0.60, 0.35, 0.15, 0.0],
  carenciaMs: 6 * HORA_MS,
  janelaPresencaMs: 5 * MIN_MS,
};

export function estadoInicialNecessidade(necessidade: Necessidade, agoraMs: number): EstadoNecessidade {
  return {
    necessidade,
    ultimoAtendimentoMs: agoraMs,
    niveisVistos: [],
    pendentes: [],
  };
}

export function jogadorEstaPresente(
  ultimaAtividadeMs: number | undefined,
  config: ConfigVida,
  agoraMs: number,
): boolean {
  if (ultimaAtividadeMs === undefined) return false;
  const diff = agoraMs - ultimaAtividadeMs;
  return diff >= 0 && diff <= config.janelaPresencaMs;
}

/** Nivel de aviso (0..3 ou "critico") pela fracao do tempo restante ate o limite. */
export function nivelAtual(estado: EstadoNecessidade, config: ConfigVida, agoraMs: number): NivelAviso {
  const limite = config.porNecessidade[estado.necessidade].limiteMs;
  const decorrido = Math.max(0, agoraMs - estado.ultimoAtendimentoMs);
  const fracaoRestante = Math.max(0, (limite - decorrido) / limite);
  const [n1, n2, n3, crit] = config.limiares;

  if (fracaoRestante <= crit) return "critico";
  if (fracaoRestante <= n3) return 3;
  if (fracaoRestante <= n2) return 2;
  if (fracaoRestante <= n1) return 1;
  return 0;
}

function adicionarUnico(lista: readonly NivelEntregavel[], nivel: NivelEntregavel): NivelEntregavel[] {
  return lista.includes(nivel) ? [...lista] : [...lista, nivel];
}

/** Registra aviso como visto apenas se jogadorPresente; caso contrario guarda em pendentes. */
export function entregarAviso(
  estado: EstadoNecessidade,
  config: ConfigVida,
  agoraMs: number,
  jogadorPresente: boolean,
): EstadoNecessidade {
  const atual = nivelAtual(estado, config, agoraMs);

  if (!jogadorPresente) {
    if (atual === 0 || estado.niveisVistos.includes(atual)) return estado;
    return {
      ...estado,
      pendentes: adicionarUnico(estado.pendentes, atual),
    };
  }

  let vistos = [...estado.niveisVistos];
  for (const p of estado.pendentes) {
    vistos = adicionarUnico(vistos, p);
  }
  if (atual !== 0) {
    vistos = adicionarUnico(vistos, atual);
  }

  const criticoVisto = vistos.includes("critico");
  const criticoVistoEmMs =
    estado.criticoVistoEmMs !== undefined
      ? estado.criticoVistoEmMs
      : criticoVisto
        ? agoraMs
        : undefined;

  return {
    necessidade: estado.necessidade,
    ultimoAtendimentoMs: estado.ultimoAtendimentoMs,
    niveisVistos: vistos,
    pendentes: [],
    ...(criticoVistoEmMs !== undefined ? { criticoVistoEmMs } : {}),
  };
}

/** Morte exige: necessidade letal, tempo >= limite, critico visto e carencia cumprida. */
export function avaliarMorte(estado: EstadoNecessidade, config: ConfigVida, agoraMs: number): boolean {
  const cfg = config.porNecessidade[estado.necessidade];
  if (!cfg.letal) return false;
  if (agoraMs - estado.ultimoAtendimentoMs < cfg.limiteMs) return false;
  if (!estado.niveisVistos.includes("critico") || estado.criticoVistoEmMs === undefined) return false;
  return agoraMs - estado.criticoVistoEmMs >= config.carenciaMs;
}

export function atender(estado: EstadoNecessidade, agoraMs: number): EstadoNecessidade {
  return estadoInicialNecessidade(estado.necessidade, agoraMs);
}

export type TomFisico = "medo" | "desconforto" | "normal";
export type TomFinal = "morte" | TomFisico | Tom;

export function tomFisico(
  estados: Readonly<Record<Necessidade, EstadoNecessidade>>,
  config: ConfigVida,
  agoraMs: number,
): TomFisico {
  if (nivelAtual(estados.luz, config, agoraMs) !== 0) return "medo";
  if (nivelAtual(estados.gramado, config, agoraMs) !== 0) return "desconforto";
  return "normal";
}

export function prioridadeDeTom(morteIminente: boolean, fisico: TomFisico, rancorTom: Tom): TomFinal {
  if (morteIminente) return "morte";
  if (fisico !== "normal") return fisico;
  return rancorTom;
}
