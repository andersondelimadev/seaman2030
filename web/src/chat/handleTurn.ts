// Um turno de conversa. Ordem importa:
//  1) valida a entrada ANTES do Brain (ADR-0009): mensagem longa não custa nada, não avança e não irrita;
//  2) se a cena tem campo (ADR-0016), lê deterministicamente sem chamar o Brain;
//  3) lê a resposta e decide (ADR-0014): resposta inapropriada NÃO chega ao Brain;
//  4) monta o ENVELOPE seguro (ADR-0007): único ponto por onde o texto chega ao Brain.
import type { Brain } from "../brain/brain";
import { lerCampo, podePerguntar, type Coletado } from "../domain/campos";
import { idadeEm, type Hoje } from "../domain/data";
import type { TabelaFamosos } from "../domain/famosos";
import { falaDeRepeticao, normalizarHumor, proximoHumor, respostaApropriada, tomDoBicho, type Humor } from "../domain/humor";
import { DEFAULT_LIMITS, REFUSAL_LINE, validateInput, type InputLimits } from "../domain/input";
import { buildLlmPayload } from "../domain/payload";
import { readAnswer } from "../domain/reader";
import type { Rng } from "../domain/rng";
import type { Scene } from "../domain/scene";
import { montarComplemento } from "./complementos";

export type TurnInput = { apelido: string; mensagem: string }; // vem do cliente
export type TurnState = {
  ultimaFala?: string;
  fatos?: readonly string[];
  humor?: Humor;
  consentimentoSensivel?: boolean;
  famososUsados?: readonly string[];
  ficha?: Readonly<Record<string, Coletado>>;
}; // vem do servidor
export type TurnResult = {
  avancou: boolean;
  fala: string;
  humor: Humor;
  coletado?: Coletado;
  bloqueado?: boolean;
  famosoUsado?: string;
};
export type TurnDeps = {
  brain: Brain;
  limits?: InputLimits;
  scene?: Scene;
  rng?: Rng;
  hoje?: Hoje;
  tabelaFamosos?: TabelaFamosos;
};

function sortearFala(opcoes: readonly string[] | undefined, fallback: string, rng: Rng): string {
  if (!opcoes || opcoes.length === 0) return fallback;
  return opcoes[Math.floor(rng() * opcoes.length)] ?? fallback;
}

export async function handleTurn(deps: TurnDeps, input: TurnInput, estado: TurnState = {}): Promise<TurnResult> {
  const humorAtual = normalizarHumor(estado.humor);
  const check = validateInput(input.mensagem, deps.limits ?? DEFAULT_LIMITS);
  if (!check.ok) return { avancou: false, fala: REFUSAL_LINE, humor: humorAtual };

  const rng = deps.rng ?? (() => 0);

  if (deps.scene?.campo) {
    const campo = deps.scene.campo;

    if (!podePerguntar(campo, Boolean(estado.consentimentoSensivel))) {
      return {
        avancou: true,
        fala: sortearFala(deps.scene.pulou, deps.scene.neutra, rng),
        humor: proximoHumor(humorAtual, true),
        coletado: { campo: campo.id, valor: null, motivo: "sem-consentimento" },
      };
    }

    const leitura = lerCampo(campo, check.text, deps.hoje);
    if (!leitura.ok) {
      const humor = proximoHumor(humorAtual, false, { contaRancor: false });
      return { avancou: false, fala: falaDeRepeticao(deps.scene, humor.raiva, rng, tomDoBicho(humor.rancor)), humor };
    }

    if (
      campo.idadeMinima !== undefined &&
      leitura.valor !== null &&
      typeof leitura.valor === "object" &&
      "ano" in leitura.valor &&
      idadeEm(leitura.valor, deps.hoje!) < campo.idadeMinima
    ) {
      return {
        avancou: false,
        bloqueado: true,
        fala: sortearFala(deps.scene.recusaIdade, deps.scene.neutra, rng),
        humor: humorAtual,
        coletado: { campo: campo.id, valor: null, ...(campo.dono ? { dono: campo.dono } : {}), motivo: "idade-minima" },
      };
    }

    const semDado = leitura.motivo === "recusou" || leitura.motivo === "desconhecido";
    const opcoesFala = semDado && deps.scene.semDado?.length ? deps.scene.semDado : deps.scene.confirmacoes;
    const comp = montarComplemento({
      falaBase: sortearFala(opcoesFala, deps.scene.neutra, rng),
      campo,
      valor: leitura.valor,
      ficha: estado.ficha,
      tom: tomDoBicho(humorAtual.rancor),
      rng,
      tabelaFamosos: deps.tabelaFamosos,
      famososUsados: estado.famososUsados,
    });

    return {
      avancou: true,
      fala: comp.fala,
      humor: proximoHumor(humorAtual, true),
      coletado: {
        campo: campo.id,
        valor: leitura.valor,
        ...(campo.dono ? { dono: campo.dono } : {}),
        ...(leitura.motivo ? { motivo: leitura.motivo } : {}),
      },
      ...(comp.famosoUsado ? { famosoUsado: comp.famosoUsado } : {}),
    };
  }

  if (deps.scene && !respostaApropriada(deps.scene, readAnswer(check.text))) {
    const humor = proximoHumor(humorAtual, false);
    return { avancou: false, fala: falaDeRepeticao(deps.scene, humor.raiva, rng, tomDoBicho(humor.rancor)), humor };
  }

  const payload = buildLlmPayload({ apelido: input.apelido, mensagem: check.text, fatos: estado.fatos ?? [] });
  const out = await deps.brain.reply({ ...payload, ultimaFala: estado.ultimaFala, rancor: humorAtual.rancor });
  return { avancou: true, fala: out.fala, humor: proximoHumor(humorAtual, true) };
}
