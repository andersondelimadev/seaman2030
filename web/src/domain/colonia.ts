// Modulo puro de colonia e reproducao (ADR-0022).
// Relogio, diaDeJogo e Rng entram por parametro (sem relogio de sistema nem aleatoriedade global).
import type { Rng } from "./rng";

export type Gestacao = {
  inicioMs: number;
};

export type Membro = {
  id: number;
  vivo: boolean;
  nascidoEmMs: number;
  interlocutor: boolean;
  gestacao?: Gestacao;
};

export type Colonia = {
  membros: readonly Membro[];
  proximoId: number;
};

export type ConfigColonia = {
  protegerInterlocutor: boolean;
  gestacaoMs: number;
  /** Suposicao inicial ajustavel: tempo minimo apos nascimento para elegibilidade (nao fechado no ADR-0022). */
  elegibilidadeFilhoteMs: number;
  filhotesMin: number;
  filhotesMax: number;
  reproducaoDesdeDiaDeJogo: number;
  /** Suposicao inicial ajustavel: probabilidade de absorcao por tick quando elegivel (nao fechada no ADR-0022). */
  chancePorTick: number;
};

const HORA_MS = 60 * 60 * 1000;

/** Valores iniciais ajustaveis do ADR-0022 (injetados por parametro). */
export const CONFIG_COLONIA_INICIAL: ConfigColonia = {
  protegerInterlocutor: true,
  gestacaoMs: 24 * HORA_MS,
  // Suposicao: 12 h reais para filhote se tornar elegivel (a definir no ADR-0022).
  elegibilidadeFilhoteMs: 12 * HORA_MS,
  filhotesMin: 2,
  filhotesMax: 3,
  reproducaoDesdeDiaDeJogo: 3,
  // Suposicao: 0.25 por tick elegivel (a definir no ADR-0022).
  chancePorTick: 0.25,
};

export type EventoColonia =
  | { tipo: "absorcao"; absorvidoId: number; absorvedorId: number }
  | { tipo: "parto"; gestanteId: number; filhotesIds: readonly number[] }
  | {
      tipo: "morte";
      membroId: number;
      motivo: "absorvido" | "parto" | "necessidade";
      eraInterlocutor: boolean;
      eraGestante: boolean;
    }
  | { tipo: "nascimento"; membroId: number; maeId?: number }
  | { tipo: "interlocutorEscolhido"; membroId: number };

export type ResultadoColonia = {
  colonia: Colonia;
  eventos: readonly EventoColonia[];
};

export function coloniaInicial(quantidade: number, agoraMs: number): Colonia {
  const membros: Membro[] = [];
  for (let i = 1; i <= quantidade; i++) {
    membros.push({
      id: i,
      vivo: true,
      nascidoEmMs: agoraMs,
      interlocutor: false,
    });
  }
  return { membros, proximoId: quantidade + 1 };
}

export function membrosElegiveis(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
): readonly Membro[] {
  return colonia.membros.filter(
    (m) =>
      m.vivo &&
      m.gestacao === undefined &&
      agoraMs - m.nascidoEmMs >= cfg.elegibilidadeFilhoteMs,
  );
}

function sortearIndice(tamanho: number, rng: Rng): number {
  const idx = Math.floor(rng() * tamanho);
  return idx >= tamanho ? tamanho - 1 : idx;
}

export function tentarAbsorcao(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  diaDeJogo: number,
  rng: Rng,
): ResultadoColonia {
  if (diaDeJogo < cfg.reproducaoDesdeDiaDeJogo) {
    return { colonia, eventos: [] };
  }

  const elegiveis = membrosElegiveis(colonia, cfg, agoraMs);
  if (elegiveis.length < 2) {
    return { colonia, eventos: [] };
  }

  if (rng() >= cfg.chancePorTick) {
    return { colonia, eventos: [] };
  }

  const candidatosAbsorvido = cfg.protegerInterlocutor
    ? elegiveis.filter((m) => !m.interlocutor)
    : elegiveis;
  const poolAbsorvido = candidatosAbsorvido.length > 0 ? candidatosAbsorvido : elegiveis;
  const absorvido = poolAbsorvido[sortearIndice(poolAbsorvido.length, rng)]!;

  const poolAbsorvedor = elegiveis.filter((m) => m.id !== absorvido.id);
  const absorvedor = poolAbsorvedor[sortearIndice(poolAbsorvedor.length, rng)]!;

  const membros = colonia.membros.map((m) => {
    if (m.id === absorvido.id) {
      return { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false };
    }
    if (m.id === absorvedor.id) {
      return { ...m, gestacao: { inicioMs: agoraMs } };
    }
    return m;
  });

  const eventos: EventoColonia[] = [
    {
      tipo: "morte",
      membroId: absorvido.id,
      motivo: "absorvido",
      eraInterlocutor: absorvido.interlocutor,
      eraGestante: false,
    },
    {
      tipo: "absorcao",
      absorvidoId: absorvido.id,
      absorvedorId: absorvedor.id,
    },
  ];

  return { colonia: { ...colonia, membros }, eventos };
}

export function avancarGestacao(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  rng: Rng,
): ResultadoColonia {
  const prontas = new Set(
    colonia.membros
      .filter((m) => m.vivo && m.gestacao !== undefined && agoraMs - m.gestacao.inicioMs >= cfg.gestacaoMs)
      .map((m) => m.id),
  );

  if (prontas.size === 0) {
    return { colonia, eventos: [] };
  }

  let proximoId = colonia.proximoId;
  const nascidos: Membro[] = [];
  const eventos: EventoColonia[] = [];

  const membros = colonia.membros.map((m) => {
    if (!prontas.has(m.id)) return m;

    const faixa = cfg.filhotesMax - cfg.filhotesMin + 1;
    const qtd = cfg.filhotesMin + sortearIndice(faixa, rng);
    const filhotesIds: number[] = [];

    eventos.push({
      tipo: "morte",
      membroId: m.id,
      motivo: "parto",
      eraInterlocutor: m.interlocutor,
      eraGestante: true,
    });

    for (let i = 0; i < qtd; i++) {
      const id = proximoId++;
      filhotesIds.push(id);
      nascidos.push({ id, vivo: true, nascidoEmMs: agoraMs, interlocutor: false });
      eventos.push({ tipo: "nascimento", membroId: id, maeId: m.id });
    }

    eventos.push({ tipo: "parto", gestanteId: m.id, filhotesIds });
    return { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false };
  });

  return {
    colonia: { membros: [...membros, ...nascidos], proximoId },
    eventos,
  };
}

export function registrarMorteNecessidade(colonia: Colonia, id: number): ResultadoColonia {
  const alvo = colonia.membros.find((m) => m.id === id);
  if (!alvo || !alvo.vivo) {
    return { colonia, eventos: [] };
  }

  const membros = colonia.membros.map((m) =>
    m.id === id ? { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false } : m,
  );

  return {
    colonia: { ...colonia, membros },
    eventos: [
      {
        tipo: "morte",
        membroId: id,
        motivo: "necessidade",
        eraInterlocutor: alvo.interlocutor,
        eraGestante: alvo.gestacao !== undefined,
      },
    ],
  };
}

export function escolherInterlocutor(colonia: Colonia, id: number): ResultadoColonia {
  const alvo = colonia.membros.find((m) => m.id === id);
  if (!alvo || !alvo.vivo) {
    return { colonia, eventos: [] };
  }

  const membros = colonia.membros.map((m) => ({
    ...m,
    interlocutor: m.id === id,
  }));

  return {
    colonia: { ...colonia, membros },
    eventos: [{ tipo: "interlocutorEscolhido", membroId: id }],
  };
}

export function precisaSucessor(colonia: Colonia): boolean {
  const temVivo = colonia.membros.some((m) => m.vivo);
  const temInterlocutor = colonia.membros.some((m) => m.vivo && m.interlocutor);
  return temVivo && !temInterlocutor;
}

export function coloniaExtinta(colonia: Colonia): boolean {
  return !colonia.membros.some((m) => m.vivo);
}
