// Modulo puro de colonia, postura de ovos, incubacao e regra de observacao (ADR-0022, ADR-0025).
// Relogio, diaDeJogo, presenca e Rng entram por parametro (sem relogio de sistema nem aleatoriedade global).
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

export type Ovo = {
  id: number;
  botadoEmMs: number;
  eclodeEmMs: number;
};

export type Colonia = {
  membros: readonly Membro[];
  ovos: readonly Ovo[];
  proximoId: number;
  proximoOvoId: number;
  proximaAbsorcaoEmMs?: number;
  presencaAtiva?: boolean;
  liberadoParaEventoEmMs?: number;
};

export type ConfigColonia = {
  /** Obsoleto: mantido ate o dono confirmar a regra unica (ADR-0022). A logica nova le apenas interlocutorParticipaDaReproducao. */
  protegerInterlocutor: boolean;
  /** Suposicao inicial, ajustavel (ADR-0022). */
  interlocutorParticipaDaReproducao: boolean;
  gestacaoMs: number;
  /** Decidido em 2026-12-01: 5 min reais iniciais, provisorio e ajustavel pelo debug (ADR-0022). */
  incubacaoMs: number;
  /** Suposicao inicial, ajustavel (ADR-0022). */
  elegibilidadeFilhoteMs: number;
  filhotesMin: number;
  filhotesMax: number;
  reproducaoDesdeDiaDeJogo: number;
  /** Suposicao inicial, ajustavel (ADR-0022): media exponencial entre ciclos. */
  intervaloMedioAbsorcaoMs: number;
  /** Suposicao a revisar (ADR-0022): se true, gestante morta por necessidade antes da postura perde os ovos. */
  perdeOvosSeMaeMorrerAntes: boolean;
};

export type ConfigAtrasoObservacao = {
  atrasoEventoMinMs: number;
  atrasoEventoMaxMs: number;
};

const MIN_MS = 60 * 1000;
const HORA_MS = 60 * MIN_MS;

/** Valores iniciais ajustaveis do ADR-0022 (injetados por parametro). */
export const CONFIG_COLONIA_INICIAL: ConfigColonia = {
  protegerInterlocutor: true,
  interlocutorParticipaDaReproducao: false,
  gestacaoMs: 24 * HORA_MS,
  incubacaoMs: 5 * MIN_MS,
  // Suposicao: 12 h reais para filhote se tornar elegivel (ADR-0022).
  elegibilidadeFilhoteMs: 12 * HORA_MS,
  filhotesMin: 2,
  filhotesMax: 3,
  reproducaoDesdeDiaDeJogo: 3,
  // Suposicao: 24 h reais de intervalo medio de absorcao (ADR-0022).
  intervaloMedioAbsorcaoMs: 24 * HORA_MS,
  // Suposicao a revisar (ADR-0022).
  perdeOvosSeMaeMorrerAntes: true,
};

/** Atraso curto de presenca inicial do ADR-0025 (1 a 5 min). */
export const CONFIG_ATRASO_OBSERVACAO_INICIAL: ConfigAtrasoObservacao = {
  atrasoEventoMinMs: 1 * MIN_MS,
  atrasoEventoMaxMs: 5 * MIN_MS,
};

export type EventoColonia =
  | { tipo: "absorcao"; absorvidoId: number; absorvedorId: number }
  | { tipo: "postura"; gestanteId: number; ovosIds: readonly number[]; eclodeEmMs: number }
  | { tipo: "morteDaMae"; gestanteId: number; ovosIds: readonly number[]; eraInterlocutor: boolean }
  | { tipo: "eclosao"; ovosIds: readonly number[]; filhotesIds: readonly number[] }
  | {
      tipo: "morte";
      membroId: number;
      motivo: "absorvido" | "postura" | "necessidade";
      eraInterlocutor: boolean;
      eraGestante: boolean;
    }
  | { tipo: "nascimento"; membroId: number; ovoId: number }
  | { tipo: "novoOvoExtincao"; ovoId: number; eclodeEmMs: number }
  | { tipo: "interlocutorEscolhido"; membroId: number };

export type ResultadoColonia = {
  colonia: Colonia;
  eventos: readonly EventoColonia[];
};

export function coloniaInicial(quantidade = 5, agoraMs = 0): Colonia {
  const membros: Membro[] = [];
  for (let i = 1; i <= quantidade; i++) {
    membros.push({
      id: i,
      vivo: true,
      nascidoEmMs: agoraMs,
      interlocutor: false,
    });
  }
  return {
    membros,
    ovos: [],
    proximoId: quantidade + 1,
    proximoOvoId: 1,
  };
}

function sortearIndice(tamanho: number, rng: Rng): number {
  const idx = Math.floor(rng() * tamanho);
  return idx >= tamanho ? tamanho - 1 : idx < 0 ? 0 : idx;
}

export function sortearIntervaloExponencial(mediaMs: number, rng: Rng): number {
  const u = Math.min(1 - 1e-12, Math.max(1e-12, 1 - rng()));
  return Math.max(1, Math.round(-Math.log(u) * mediaMs));
}

export function sortearAtrasoPresenca(
  obs: ConfigAtrasoObservacao,
  rng: Rng,
): number {
  const faixa = Math.max(1, Math.floor(obs.atrasoEventoMaxMs - obs.atrasoEventoMinMs) + 1);
  const valor = obs.atrasoEventoMinMs + sortearIndice(faixa, rng);
  return Math.min(obs.atrasoEventoMaxMs, Math.max(obs.atrasoEventoMinMs, valor));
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
      agoraMs - m.nascidoEmMs >= cfg.elegibilidadeFilhoteMs &&
      (cfg.interlocutorParticipaDaReproducao || !m.interlocutor),
  );
}

function temGestanteViva(colonia: Colonia): boolean {
  return colonia.membros.some((m) => m.vivo && m.gestacao !== undefined);
}

function garantirAgendamentoAbsorcao(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  diaDeJogo: number,
  rng: Rng,
): Colonia {
  if (diaDeJogo < cfg.reproducaoDesdeDiaDeJogo) return colonia;
  if (temGestanteViva(colonia)) return colonia;
  if (colonia.proximaAbsorcaoEmMs !== undefined) return colonia;
  return {
    ...colonia,
    proximaAbsorcaoEmMs: agoraMs + sortearIntervaloExponencial(cfg.intervaloMedioAbsorcaoMs, rng),
  };
}

export function tentarAbsorcao(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  diaDeJogo: number,
  jogadorPresente: boolean,
  rng: Rng,
): ResultadoColonia {
  if (diaDeJogo < cfg.reproducaoDesdeDiaDeJogo || temGestanteViva(colonia)) {
    return { colonia, eventos: [] };
  }

  const agendada = garantirAgendamentoAbsorcao(colonia, cfg, agoraMs, diaDeJogo, rng);
  if (!jogadorPresente) {
    return { colonia: agendada, eventos: [] };
  }

  if (agendada.proximaAbsorcaoEmMs === undefined || agoraMs < agendada.proximaAbsorcaoEmMs) {
    return { colonia: agendada, eventos: [] };
  }

  const elegiveis = membrosElegiveis(agendada, cfg, agoraMs);
  if (elegiveis.length < 2) {
    return { colonia: agendada, eventos: [] };
  }

  // Com interlocutorParticipaDaReproducao=true, interlocutor fica protegido de ser absorvido enquanto houver outro;
  // com false, membrosElegiveis ja excluiu o interlocutor.
  const naoInterlocutores = elegiveis.filter((m) => !m.interlocutor);
  const poolAbsorvido = naoInterlocutores.length > 0 ? naoInterlocutores : elegiveis;
  const absorvido = poolAbsorvido[sortearIndice(poolAbsorvido.length, rng)]!;

  const poolAbsorvedor = elegiveis.filter((m) => m.id !== absorvido.id);
  const absorvedor = poolAbsorvedor[sortearIndice(poolAbsorvedor.length, rng)]!;

  const membros = agendada.membros.map((m) => {
    if (m.id === absorvido.id) {
      return { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false };
    }
    if (m.id === absorvedor.id) {
      return { ...m, gestacao: { inicioMs: agoraMs } };
    }
    return m;
  });

  const { proximaAbsorcaoEmMs: _limpo, ...resto } = agendada;
  void _limpo;

  return {
    colonia: { ...resto, membros },
    eventos: [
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
    ],
  };
}

function criarNinhadaOvos(
  proximoOvoIdInicial: number,
  cfg: ConfigColonia,
  agoraMs: number,
  rng: Rng,
): { ovos: Ovo[]; ovosIds: number[]; proximoOvoId: number; eclodeEmMs: number } {
  const faixa = cfg.filhotesMax - cfg.filhotesMin + 1;
  const qtd = cfg.filhotesMin + sortearIndice(faixa, rng);
  const eclodeEmMs = agoraMs + cfg.incubacaoMs;
  const ovos: Ovo[] = [];
  const ovosIds: number[] = [];
  let proximoOvoId = proximoOvoIdInicial;

  for (let i = 0; i < qtd; i++) {
    const id = proximoOvoId++;
    ovosIds.push(id);
    ovos.push({ id, botadoEmMs: agoraMs, eclodeEmMs });
  }
  return { ovos, ovosIds, proximoOvoId, eclodeEmMs };
}

export function avancarPostura(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  jogadorPresente: boolean,
  rng: Rng,
): ResultadoColonia {
  if (!jogadorPresente) {
    return { colonia, eventos: [] };
  }

  const vencidas = colonia.membros
    .filter((m) => m.vivo && m.gestacao !== undefined && agoraMs - m.gestacao.inicioMs >= cfg.gestacaoMs)
    .sort((a, b) => a.gestacao!.inicioMs - b.gestacao!.inicioMs);

  const mae = vencidas[0];
  if (!mae) {
    return { colonia, eventos: [] };
  }

  const ninhada = criarNinhadaOvos(colonia.proximoOvoId, cfg, agoraMs, rng);
  const membros = colonia.membros.map((m) =>
    m.id === mae.id ? { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false } : m,
  );

  const proximaAbsorcaoEmMs =
    agoraMs + sortearIntervaloExponencial(cfg.intervaloMedioAbsorcaoMs, rng);

  const eventos: EventoColonia[] = [
    {
      tipo: "morte",
      membroId: mae.id,
      motivo: "postura",
      eraInterlocutor: mae.interlocutor,
      eraGestante: true,
    },
    {
      tipo: "morteDaMae",
      gestanteId: mae.id,
      ovosIds: ninhada.ovosIds,
      eraInterlocutor: mae.interlocutor,
    },
    {
      tipo: "postura",
      gestanteId: mae.id,
      ovosIds: ninhada.ovosIds,
      eclodeEmMs: ninhada.eclodeEmMs,
    },
  ];

  return {
    colonia: {
      ...colonia,
      membros,
      ovos: [...colonia.ovos, ...ninhada.ovos],
      proximoOvoId: ninhada.proximoOvoId,
      proximaAbsorcaoEmMs,
    },
    eventos,
  };
}

export function avancarEclosao(
  colonia: Colonia,
  agoraMs: number,
  jogadorPresente: boolean,
): ResultadoColonia {
  if (!jogadorPresente) {
    return { colonia, eventos: [] };
  }

  const vencidos = colonia.ovos.filter((o) => agoraMs >= o.eclodeEmMs);
  if (vencidos.length === 0) {
    return { colonia, eventos: [] };
  }

  const minEclode = Math.min(...vencidos.map((o) => o.eclodeEmMs));
  const rachando = vencidos.filter((o) => o.eclodeEmMs === minEclode);
  const idsRachando = new Set(rachando.map((o) => o.id));

  let proximoId = colonia.proximoId;
  const nascidos: Membro[] = [];
  const filhotesIds: number[] = [];
  const eventos: EventoColonia[] = [];

  for (const ovo of rachando) {
    const id = proximoId++;
    filhotesIds.push(id);
    nascidos.push({ id, vivo: true, nascidoEmMs: agoraMs, interlocutor: false });
    eventos.push({ tipo: "nascimento", membroId: id, ovoId: ovo.id });
  }

  eventos.push({
    tipo: "eclosao",
    ovosIds: rachando.map((o) => o.id),
    filhotesIds,
  });

  return {
    colonia: {
      ...colonia,
      membros: [...colonia.membros, ...nascidos],
      ovos: colonia.ovos.filter((o) => !idsRachando.has(o.id)),
      proximoId,
    },
    eventos,
  };
}

export function avancarColonia(
  colonia: Colonia,
  cfg: ConfigColonia,
  obs: ConfigAtrasoObservacao,
  agoraMs: number,
  diaDeJogo: number,
  jogadorPresente: boolean,
  rng: Rng,
): ResultadoColonia {
  let base = garantirAgendamentoAbsorcao(colonia, cfg, agoraMs, diaDeJogo, rng);

  if (!jogadorPresente) {
    const { liberadoParaEventoEmMs: _lib, ...resto } = base;
    void _lib;
    return { colonia: { ...resto, presencaAtiva: false }, eventos: [] };
  }

  if (!base.presencaAtiva) {
    const atraso = sortearAtrasoPresenca(obs, rng);
    base = {
      ...base,
      presencaAtiva: true,
      liberadoParaEventoEmMs: agoraMs + atraso,
    };
  }

  if (base.liberadoParaEventoEmMs !== undefined && agoraMs < base.liberadoParaEventoEmMs) {
    return { colonia: base, eventos: [] };
  }

  type Candidato = { vencimento: number; prioridade: number; tipo: "postura" | "eclosao" | "absorcao" };
  const candidatos: Candidato[] = [];

  const gestanteVencida = base.membros
    .filter((m) => m.vivo && m.gestacao !== undefined && agoraMs - m.gestacao.inicioMs >= cfg.gestacaoMs)
    .sort((a, b) => a.gestacao!.inicioMs - b.gestacao!.inicioMs)[0];
  if (gestanteVencida) {
    candidatos.push({
      vencimento: gestanteVencida.gestacao!.inicioMs + cfg.gestacaoMs,
      prioridade: 1,
      tipo: "postura",
    });
  }

  const ovoVencido = base.ovos
    .filter((o) => agoraMs >= o.eclodeEmMs)
    .sort((a, b) => a.eclodeEmMs - b.eclodeEmMs)[0];
  if (ovoVencido) {
    candidatos.push({
      vencimento: ovoVencido.eclodeEmMs,
      prioridade: 2,
      tipo: "eclosao",
    });
  }

  if (
    diaDeJogo >= cfg.reproducaoDesdeDiaDeJogo &&
    !temGestanteViva(base) &&
    base.proximaAbsorcaoEmMs !== undefined &&
    agoraMs >= base.proximaAbsorcaoEmMs &&
    membrosElegiveis(base, cfg, agoraMs).length >= 2
  ) {
    candidatos.push({
      vencimento: base.proximaAbsorcaoEmMs,
      prioridade: 3,
      tipo: "absorcao",
    });
  }

  if (candidatos.length === 0) {
    return { colonia: base, eventos: [] };
  }

  candidatos.sort((a, b) => a.vencimento - b.vencimento || a.prioridade - b.prioridade);
  const escolhido = candidatos[0]!;

  let res: ResultadoColonia;
  if (escolhido.tipo === "postura") {
    res = avancarPostura(base, cfg, agoraMs, true, rng);
  } else if (escolhido.tipo === "eclosao") {
    res = avancarEclosao(base, agoraMs, true);
  } else {
    res = tentarAbsorcao(base, cfg, agoraMs, diaDeJogo, true, rng);
  }

  const proximoAtraso = sortearAtrasoPresenca(obs, rng);
  return {
    colonia: {
      ...res.colonia,
      presencaAtiva: true,
      liberadoParaEventoEmMs: agoraMs + proximoAtraso,
    },
    eventos: res.eventos,
  };
}

export function registrarMorteNecessidade(
  colonia: Colonia,
  cfg: ConfigColonia,
  id: number,
  agoraMs: number,
  jogadorPresente: boolean,
  rng: Rng,
): ResultadoColonia {
  if (!jogadorPresente) {
    return { colonia, eventos: [] };
  }

  const alvo = colonia.membros.find((m) => m.id === id);
  if (!alvo || !alvo.vivo) {
    return { colonia, eventos: [] };
  }

  const membros = colonia.membros.map((m) =>
    m.id === id ? { id: m.id, vivo: false, nascidoEmMs: m.nascidoEmMs, interlocutor: false } : m,
  );

  const eraGestante = alvo.gestacao !== undefined;
  const eventos: EventoColonia[] = [
    {
      tipo: "morte",
      membroId: id,
      motivo: "necessidade",
      eraInterlocutor: alvo.interlocutor,
      eraGestante,
    },
  ];

  if (eraGestante && !cfg.perdeOvosSeMaeMorrerAntes) {
    const ninhada = criarNinhadaOvos(colonia.proximoOvoId, cfg, agoraMs, rng);
    eventos.push({
      tipo: "morteDaMae",
      gestanteId: id,
      ovosIds: ninhada.ovosIds,
      eraInterlocutor: alvo.interlocutor,
    });
    eventos.push({
      tipo: "postura",
      gestanteId: id,
      ovosIds: ninhada.ovosIds,
      eclodeEmMs: ninhada.eclodeEmMs,
    });
    return {
      colonia: {
        ...colonia,
        membros,
        ovos: [...colonia.ovos, ...ninhada.ovos],
        proximoOvoId: ninhada.proximoOvoId,
      },
      eventos,
    };
  }

  return {
    colonia: { ...colonia, membros },
    eventos,
  };
}

export function reiniciarPorExtincao(
  colonia: Colonia,
  cfg: ConfigColonia,
  agoraMs: number,
  jogadorPresente: boolean,
): ResultadoColonia {
  if (!jogadorPresente || !coloniaExtinta(colonia)) {
    return { colonia, eventos: [] };
  }
  const ovoId = colonia.proximoOvoId;
  const eclodeEmMs = agoraMs + cfg.incubacaoMs;
  const novoOvo: Ovo = { id: ovoId, botadoEmMs: agoraMs, eclodeEmMs };
  return {
    colonia: {
      ...colonia,
      ovos: [novoOvo],
      proximoOvoId: ovoId + 1,
    },
    eventos: [{ tipo: "novoOvoExtincao", ovoId, eclodeEmMs }],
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
  return !colonia.membros.some((m) => m.vivo) && colonia.ovos.length === 0;
}
