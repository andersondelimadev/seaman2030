// Configuracao unica e validacao estrita (ADR-0024, ADR-0025, ADR-0026).
// Modulo puro: sem relogio de sistema nem aleatoriedade global.
import { CONFIG_COLONIA_INICIAL, type ConfigColonia } from "./colonia";
import { CONFIG_VIDA_INICIAL, type ConfigVida, type Necessidade } from "./vida";

export type EstagioJogo = "ovo" | "larval" | "juvenil" | "quase-adulto";
export type ModoEvolucao = "idade" | "campanha";

export type ConfigColoniaJogo = ConfigColonia & {
  /** Suposicao inicial, ajustavel (ADR-0022). */
  intervaloMedioAbsorcaoMs: number;
  /** Suposicao inicial, ajustavel (ADR-0022). */
  interlocutorParticipaDaReproducao: boolean;
};

export type ConfigObservacao = {
  /** Suposicao inicial, ajustavel (ADR-0025). */
  atrasoEventoMinMs: number;
  /** Suposicao inicial, ajustavel (ADR-0025). */
  atrasoEventoMaxMs: number;
  /** Suposicao inicial, ajustavel (ADR-0023). */
  gracaMorteMs: number;
};

export type ConfigEvolucao = {
  /** Suposicao inicial, ajustavel (ADR-0026). */
  modoEvolucao: ModoEvolucao;
  /** Suposicao inicial, ajustavel (ADR-0026). */
  faixasIdadeEfetivaMs: {
    juvenil: number;
    quaseAdulto: number;
  };
  /** Suposicao inicial, ajustavel (ADR-0026): dias 1 a 22 de jogo. */
  fatoresPorDia: Record<number, number>;
  /** Suposicao inicial, ajustavel (ADR-0026): dias 1 a 22 de jogo. */
  tabelaDiaEstagio: Record<number, EstagioJogo>;
};

export type ConfigJogo = {
  vida: ConfigVida;
  colonia: ConfigColoniaJogo;
  observacao: ConfigObservacao;
  evolucao: ConfigEvolucao;
};

export type ResultadoValidacaoConfig =
  | { ok: true; config: ConfigJogo }
  | { ok: false; erros: Record<string, string> };

const MIN_MS = 60 * 1000;
const HORA_MS = 60 * MIN_MS;

function criarFatoresIniciais(): Record<number, number> {
  const fatores: Record<number, number> = {};
  for (let d = 1; d <= 22; d++) {
    fatores[d] = d <= 7 ? 1 : d <= 14 ? 2 : 3;
  }
  return fatores;
}

function criarTabelaDiaEstagioInicial(): Record<number, EstagioJogo> {
  const tabela: Record<number, EstagioJogo> = {};
  for (let d = 1; d <= 22; d++) {
    tabela[d] = d === 1 ? "ovo" : d <= 7 ? "larval" : d <= 14 ? "juvenil" : "quase-adulto";
  }
  return tabela;
}

/** Valores iniciais da configuracao unica (suposicoes iniciais, ajustaveis). */
export const CONFIG_JOGO_INICIAL: ConfigJogo = {
  vida: {
    porNecessidade: {
      luz: { ...CONFIG_VIDA_INICIAL.porNecessidade.luz },
      gramado: { ...CONFIG_VIDA_INICIAL.porNecessidade.gramado },
      agua: { ...CONFIG_VIDA_INICIAL.porNecessidade.agua },
      comida: { ...CONFIG_VIDA_INICIAL.porNecessidade.comida },
    },
    limiares: [...CONFIG_VIDA_INICIAL.limiares] as [number, number, number, number],
    carenciaMs: CONFIG_VIDA_INICIAL.carenciaMs,
    janelaPresencaMs: CONFIG_VIDA_INICIAL.janelaPresencaMs,
  },
  colonia: {
    ...CONFIG_COLONIA_INICIAL,
    // Suposicao inicial, ajustavel (ADR-0022): 24 h reais de intervalo medio.
    intervaloMedioAbsorcaoMs: 24 * HORA_MS,
    // Suposicao inicial, ajustavel (ADR-0022): interlocutor fora da reproducao.
    interlocutorParticipaDaReproducao: false,
  },
  observacao: {
    // Suposicao inicial, ajustavel (ADR-0025): 1 a 5 min de presenca.
    atrasoEventoMinMs: 1 * MIN_MS,
    atrasoEventoMaxMs: 5 * MIN_MS,
    // Suposicao inicial, ajustavel (ADR-0023): 3 min de presenca antes de aplicar morte.
    gracaMorteMs: 3 * MIN_MS,
  },
  evolucao: {
    // Suposicao inicial, ajustavel (ADR-0026).
    modoEvolucao: "idade",
    // Suposicao inicial, ajustavel (ADR-0026): juvenil a partir de 48 h, quase-adulto 120 h.
    faixasIdadeEfetivaMs: {
      juvenil: 48 * HORA_MS,
      quaseAdulto: 120 * HORA_MS,
    },
    // Suposicao inicial, ajustavel (ADR-0026): 1 (1-7), 2 (8-14), 3 (15-22).
    fatoresPorDia: criarFatoresIniciais(),
    // Suposicao inicial, ajustavel (ADR-0026): ovo (1), larval (2-7), juvenil (8-14), quase-adulto (15-22).
    tabelaDiaEstagio: criarTabelaDiaEstagioInicial(),
  },
};

const NECESSIDADES: readonly Necessidade[] = ["luz", "gramado", "agua", "comida"];
const ESTAGIOS: readonly EstagioJogo[] = ["ovo", "larval", "juvenil", "quase-adulto"];
const DIAS_CAMPANHA = Array.from({ length: 22 }, (_, i) => String(i + 1));

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isFinitePositive(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

function isPositiveInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 1;
}

function isBoolean(v: unknown): v is boolean {
  return typeof v === "boolean";
}

function definirPropriedade(alvo: Record<string, unknown>, chave: string, valor: unknown): void {
  Object.defineProperty(alvo, chave, {
    value: valor,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

function rejeitarChavesDesconhecidas(
  obj: Record<string, unknown>,
  permitidas: readonly string[],
  prefixo: string,
  erros: Record<string, string>,
): void {
  for (const chave of Object.getOwnPropertyNames(obj)) {
    if (!permitidas.includes(chave)) {
      const path = prefixo ? `${prefixo}.${chave}` : chave;
      definirPropriedade(erros, path, "chave desconhecida");
    }
  }
}

function validarVida(raw: unknown, erros: Record<string, string>): void {
  if (!isPlainObject(raw)) {
    erros["vida"] = "deve ser um objeto";
    return;
  }
  rejeitarChavesDesconhecidas(
    raw,
    ["porNecessidade", "limiares", "carenciaMs", "janelaPresencaMs"],
    "vida",
    erros,
  );

  if (!isFinitePositive(raw.carenciaMs)) {
    erros["vida.carenciaMs"] = "deve ser numero finito > 0";
  }
  if (!isFinitePositive(raw.janelaPresencaMs)) {
    erros["vida.janelaPresencaMs"] = "deve ser numero finito > 0";
  }

  if (!Array.isArray(raw.limiares) || raw.limiares.length !== 4) {
    erros["vida.limiares"] = "deve ser array com 4 numeros";
  } else {
    const validos = raw.limiares.every(
      (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1,
    );
    if (!validos) {
      erros["vida.limiares"] = "limiares devem ser numeros finitos em [0, 1]";
    } else {
      for (let i = 1; i < raw.limiares.length; i++) {
        if ((raw.limiares[i] as number) >= (raw.limiares[i - 1] as number)) {
          erros["vida.limiares"] = "limiares devem ser estritamente decrescentes";
          break;
        }
      }
    }
  }

  if (!isPlainObject(raw.porNecessidade)) {
    erros["vida.porNecessidade"] = "deve ser um objeto";
    return;
  }
  rejeitarChavesDesconhecidas(raw.porNecessidade, NECESSIDADES, "vida.porNecessidade", erros);

  for (const nec of NECESSIDADES) {
    const item = raw.porNecessidade[nec];
    const base = `vida.porNecessidade.${nec}`;
    if (!isPlainObject(item)) {
      erros[base] = "necessidade obrigatoria deve ser objeto";
      continue;
    }
    rejeitarChavesDesconhecidas(item, ["letal", "limiteMs"], base, erros);
    if (!isBoolean(item.letal)) {
      erros[`${base}.letal`] = "deve ser booleano";
    }
    if (!isFinitePositive(item.limiteMs)) {
      erros[`${base}.limiteMs`] = "deve ser numero finito > 0";
    }
  }
}

function validarColonia(raw: unknown, erros: Record<string, string>): void {
  if (!isPlainObject(raw)) {
    erros["colonia"] = "deve ser um objeto";
    return;
  }
  rejeitarChavesDesconhecidas(
    raw,
    [
      "protegerInterlocutor",
      "gestacaoMs",
      "elegibilidadeFilhoteMs",
      "filhotesMin",
      "filhotesMax",
      "reproducaoDesdeDiaDeJogo",
      "chancePorTick",
      "intervaloMedioAbsorcaoMs",
      "interlocutorParticipaDaReproducao",
    ],
    "colonia",
    erros,
  );

  if (!isBoolean(raw.protegerInterlocutor)) {
    erros["colonia.protegerInterlocutor"] = "deve ser booleano";
  }
  if (!isBoolean(raw.interlocutorParticipaDaReproducao)) {
    erros["colonia.interlocutorParticipaDaReproducao"] = "deve ser booleano";
  }
  if (!isFinitePositive(raw.gestacaoMs)) {
    erros["colonia.gestacaoMs"] = "deve ser numero finito > 0";
  }
  if (!isFinitePositive(raw.elegibilidadeFilhoteMs)) {
    erros["colonia.elegibilidadeFilhoteMs"] = "deve ser numero finito > 0";
  }
  if (!isFinitePositive(raw.intervaloMedioAbsorcaoMs)) {
    erros["colonia.intervaloMedioAbsorcaoMs"] = "deve ser numero finito > 0";
  }
  if (
    typeof raw.chancePorTick !== "number" ||
    !Number.isFinite(raw.chancePorTick) ||
    raw.chancePorTick < 0 ||
    raw.chancePorTick > 1
  ) {
    erros["colonia.chancePorTick"] = "deve ser numero finito em [0, 1]";
  }
  if (!isPositiveInt(raw.reproducaoDesdeDiaDeJogo)) {
    erros["colonia.reproducaoDesdeDiaDeJogo"] = "deve ser inteiro >= 1";
  }

  const minOk = isPositiveInt(raw.filhotesMin);
  const maxOk = isPositiveInt(raw.filhotesMax);
  if (!minOk) erros["colonia.filhotesMin"] = "deve ser inteiro >= 1";
  if (!maxOk) erros["colonia.filhotesMax"] = "deve ser inteiro >= 1";
  if (minOk && maxOk && (raw.filhotesMin as number) > (raw.filhotesMax as number)) {
    erros["colonia.filhotesMin"] = "filhotesMin deve ser <= filhotesMax";
  }
}

function validarObservacao(raw: unknown, erros: Record<string, string>): void {
  if (!isPlainObject(raw)) {
    erros["observacao"] = "deve ser um objeto";
    return;
  }
  rejeitarChavesDesconhecidas(
    raw,
    ["atrasoEventoMinMs", "atrasoEventoMaxMs", "gracaMorteMs"],
    "observacao",
    erros,
  );

  const minOk = isFinitePositive(raw.atrasoEventoMinMs);
  const maxOk = isFinitePositive(raw.atrasoEventoMaxMs);
  if (!minOk) erros["observacao.atrasoEventoMinMs"] = "deve ser numero finito > 0";
  if (!maxOk) erros["observacao.atrasoEventoMaxMs"] = "deve ser numero finito > 0";
  if (minOk && maxOk && (raw.atrasoEventoMinMs as number) > (raw.atrasoEventoMaxMs as number)) {
    erros["observacao.atrasoEventoMinMs"] = "atrasoEventoMinMs deve ser <= atrasoEventoMaxMs";
  }
  if (!isFinitePositive(raw.gracaMorteMs)) {
    erros["observacao.gracaMorteMs"] = "deve ser numero finito > 0";
  }
}

function validarEvolucao(raw: unknown, erros: Record<string, string>): void {
  if (!isPlainObject(raw)) {
    erros["evolucao"] = "deve ser um objeto";
    return;
  }
  rejeitarChavesDesconhecidas(
    raw,
    ["modoEvolucao", "faixasIdadeEfetivaMs", "fatoresPorDia", "tabelaDiaEstagio"],
    "evolucao",
    erros,
  );

  if (raw.modoEvolucao !== "idade" && raw.modoEvolucao !== "campanha") {
    erros["evolucao.modoEvolucao"] = 'deve ser "idade" ou "campanha"';
  }

  if (!isPlainObject(raw.faixasIdadeEfetivaMs)) {
    erros["evolucao.faixasIdadeEfetivaMs"] = "deve ser um objeto";
  } else {
    rejeitarChavesDesconhecidas(
      raw.faixasIdadeEfetivaMs,
      ["juvenil", "quaseAdulto"],
      "evolucao.faixasIdadeEfetivaMs",
      erros,
    );
    const juvOk = isFinitePositive(raw.faixasIdadeEfetivaMs.juvenil);
    const qaOk = isFinitePositive(raw.faixasIdadeEfetivaMs.quaseAdulto);
    if (!juvOk) erros["evolucao.faixasIdadeEfetivaMs.juvenil"] = "deve ser numero finito > 0";
    if (!qaOk) erros["evolucao.faixasIdadeEfetivaMs.quaseAdulto"] = "deve ser numero finito > 0";
    if (
      juvOk &&
      qaOk &&
      (raw.faixasIdadeEfetivaMs.juvenil as number) >= (raw.faixasIdadeEfetivaMs.quaseAdulto as number)
    ) {
      erros["evolucao.faixasIdadeEfetivaMs.juvenil"] = "faixas devem ser estritamente crescentes";
    }
  }

  if (!isPlainObject(raw.fatoresPorDia)) {
    erros["evolucao.fatoresPorDia"] = "deve ser um objeto";
  } else {
    rejeitarChavesDesconhecidas(raw.fatoresPorDia, DIAS_CAMPANHA, "evolucao.fatoresPorDia", erros);
    let anterior: number | undefined;
    for (const dia of DIAS_CAMPANHA) {
      const val = raw.fatoresPorDia[dia];
      const path = `evolucao.fatoresPorDia.${dia}`;
      if (!isFinitePositive(val)) {
        erros[path] = "deve ser numero finito > 0";
      } else {
        if (anterior !== undefined && val < anterior) {
          erros[path] = "fatoresPorDia deve ser nao decrescente";
        }
        anterior = val;
      }
    }
  }

  if (!isPlainObject(raw.tabelaDiaEstagio)) {
    erros["evolucao.tabelaDiaEstagio"] = "deve ser um objeto";
  } else {
    rejeitarChavesDesconhecidas(raw.tabelaDiaEstagio, DIAS_CAMPANHA, "evolucao.tabelaDiaEstagio", erros);
    for (const dia of DIAS_CAMPANHA) {
      const val = raw.tabelaDiaEstagio[dia];
      if (typeof val !== "string" || !ESTAGIOS.includes(val as EstagioJogo)) {
        erros[`evolucao.tabelaDiaEstagio.${dia}`] = "estagio invalido";
      }
    }
  }
}

export function validarConfig(config: unknown): ResultadoValidacaoConfig {
  const erros: Record<string, string> = {};
  if (!isPlainObject(config)) {
    return { ok: false, erros: { "": "configuracao deve ser um objeto" } };
  }

  rejeitarChavesDesconhecidas(config, ["vida", "colonia", "observacao", "evolucao"], "", erros);
  validarVida(config.vida, erros);
  validarColonia(config.colonia, erros);
  validarObservacao(config.observacao, erros);
  validarEvolucao(config.evolucao, erros);

  if (Object.keys(erros).length > 0) {
    return { ok: false, erros };
  }
  return { ok: true, config: clonarObjeto(config) as ConfigJogo };
}

function clonarObjeto(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(clonarObjeto);
  if (isPlainObject(valor)) {
    const out: Record<string, unknown> = {};
    for (const k of Object.getOwnPropertyNames(valor)) {
      definirPropriedade(out, k, clonarObjeto(valor[k]));
    }
    return out;
  }
  return valor;
}

function mesclarSemMutar(base: unknown, parcial: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(parcial)) {
    return clonarObjeto(parcial);
  }
  const out: Record<string, unknown> = clonarObjeto(base) as Record<string, unknown>;
  for (const k of Object.getOwnPropertyNames(parcial)) {
    const v = parcial[k];
    const temPropria =
      k !== "__proto__" &&
      k !== "constructor" &&
      Object.prototype.hasOwnProperty.call(out, k);
    if (temPropria && isPlainObject(v) && isPlainObject(out[k])) {
      definirPropriedade(out, k, mesclarSemMutar(out[k], v));
    } else {
      definirPropriedade(out, k, clonarObjeto(v));
    }
  }
  return out;
}

export function aplicarConfig(base: ConfigJogo, parcial: unknown): ResultadoValidacaoConfig {
  if (!isPlainObject(parcial)) {
    return { ok: false, erros: { "": "parcial deve ser um objeto" } };
  }
  const mesclada = mesclarSemMutar(base, parcial);
  return validarConfig(mesclada);
}
