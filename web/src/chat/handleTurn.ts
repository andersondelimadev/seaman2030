// Um turno de conversa. Ordem importa:
//  1) valida a entrada ANTES do Brain (ADR-0009): mensagem longa não custa nada, não avança e não irrita;
//  2) lê a resposta e decide (ADR-0014): resposta inapropriada NÃO chega ao Brain; o motor repete a pergunta com mais raiva;
//  3) monta o ENVELOPE seguro (ADR-0007): único ponto por onde o texto chega ao Brain;
//  4) só aceita do cliente apelido e mensagem (item 4, opção B): ultimaFala, fatos e humor vêm do SERVIDOR.
import type { Brain } from "../brain/brain";
import { ID_CAMPO } from "../brain/scenes/dia1-cadastro";
import { montarFalaFamoso, textoDono } from "../brain/scenes/falas-famosos";
import { montarFalaCasal, montarFalaRelacao, montarFalaTrio } from "../brain/scenes/falas-signos";
import famososJson from "../data/famosos.json";
import { lerCampo, podePerguntar, type Coletado } from "../domain/campos";
import { idadeEm, type Hoje } from "../domain/data";
import { escolherFamoso, type TabelaFamosos } from "../domain/famosos";
import { validarFala } from "../domain/guard";
import { falaDeRepeticao, normalizarHumor, proximoHumor, respostaApropriada, tomDoBicho, type Humor } from "../domain/humor";
import { DEFAULT_LIMITS, REFUSAL_LINE, validateInput, type InputLimits } from "../domain/input";
import { buildLlmPayload } from "../domain/payload";
import { readAnswer } from "../domain/reader";
import type { Rng } from "../domain/rng";
import type { Scene } from "../domain/scene";
import { lerTrio, relacaoEntre, signoDe, type Signo } from "../domain/signos";

const TABELA_PADRAO: TabelaFamosos = famososJson;

export type TurnInput = { apelido: string; mensagem: string }; // vem do cliente
export type TurnState = {
  ultimaFala?: string;
  fatos?: readonly string[];
  humor?: Humor;
  consentimentoSensivel?: boolean;
  famososUsados?: readonly string[];
  ficha?: Readonly<Record<string, Coletado>>;
}; // vem do servidor
/** `avancou` = o passo do roteiro avançou (a resposta foi apropriada). */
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
  /** Sem cena, não há regra de resposta apropriada: tudo avança. */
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
      return {
        avancou: false,
        fala: falaDeRepeticao(deps.scene, humor.raiva, rng, tomDoBicho(humor.rancor)),
        humor,
      };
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
        coletado: { campo: campo.id, valor: null, motivo: "idade-minima" },
      };
    }

    const semDado = leitura.motivo === "recusou" || leitura.motivo === "desconhecido";
    const opcoesFala = semDado && deps.scene.semDado?.length ? deps.scene.semDado : deps.scene.confirmacoes;
    let fala = sortearFala(opcoesFala, deps.scene.neutra, rng);
    let famosoUsado: string | undefined;

    const tom = tomDoBicho(humorAtual.rancor);

    if (
      (campo.tipo === "data-completa" || campo.tipo === "dia-mes") &&
      leitura.valor !== null &&
      typeof leitura.valor === "object" &&
      "dia" in leitura.valor
    ) {
      const dono = textoDono(campo.dono);

      if (campo.tipo === "dia-mes") {
        const jogVal = estado.ficha?.[ID_CAMPO.jogador]?.valor;
        if (jogVal !== null && jogVal !== undefined && typeof jogVal === "object" && "dia" in jogVal) {
          const signo = signoDe(leitura.valor.dia, leitura.valor.mes);
          const outro = signoDe(jogVal.dia, jogVal.mes);
          const rel = relacaoEntre(signo, outro);
          const falaSigno =
            campo.dono === "conjuge"
              ? montarFalaCasal(signo, outro, rel, tom, rng)
              : montarFalaRelacao(signo, outro, dono, rel, tom, rng);
          const combSigno = `${fala} ${falaSigno}`;
          if (validarFala(combSigno).ok) fala = combSigno;
        }
      }

      const tabela = deps.tabelaFamosos ?? TABELA_PADRAO;
      const pessoa = escolherFamoso(leitura.valor.dia, leitura.valor.mes, rng, estado.famososUsados, tabela);
      if (pessoa) {
        const extra = montarFalaFamoso(pessoa, dono, tom, rng);
        const combinada = `${fala} ${extra}`;
        if (validarFala(combinada).ok) {
          fala = combinada;
          famosoUsado = pessoa.nome;
        }
      }
    }

    if (campo.dono === "mae") {
      const signoDeValor = (v: unknown): Signo | null =>
        v !== null && v !== undefined && typeof v === "object" && "dia" in v && "mes" in v
          ? signoDe((v as { dia: number; mes: number }).dia, (v as { dia: number; mes: number }).mes)
          : null;
      const sJog = signoDeValor(estado.ficha?.[ID_CAMPO.jogador]?.valor);
      const sPai = signoDeValor(estado.ficha?.[ID_CAMPO.pai]?.valor);
      const sMae = signoDeValor(leitura.valor);
      const trio = lerTrio([sJog, sPai, sMae]);
      const combTrio = `${fala} ${montarFalaTrio(trio, tom, rng)}`;
      if (validarFala(combTrio).ok) fala = combTrio;
    }

    return {
      avancou: true,
      fala,
      humor: proximoHumor(humorAtual, true),
      coletado: leitura.motivo
        ? { campo: campo.id, valor: leitura.valor, motivo: leitura.motivo }
        : { campo: campo.id, valor: leitura.valor },
      ...(famosoUsado ? { famosoUsado } : {}),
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
