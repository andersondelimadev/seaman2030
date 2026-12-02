// Montagem de complementos deterministicos (signo, famoso, area, trio) para cenas de campo (ADR-0018, ADR-0019, ADR-0029).
import { montarFalaArea, montarFalaFamoso, textoDono } from "../brain/scenes/falas-famosos";
import { montarFalaCasal, montarFalaRelacao, montarFalaTrio } from "../brain/scenes/falas-signos";
import { valorPorDono, type Campo, type Coletado, type Valor } from "../domain/campos";
import { MINIMO_AREA } from "../domain/config";
import { areaDominante, chaveDiaMes, escolherFamoso, type TabelaFamosos } from "../domain/famosos";
import { validarFala } from "../domain/guard";
import type { Rng } from "../domain/rng";
import type { Tom } from "../domain/scene";
import { lerTrio, relacaoEntre, signoDe, type Signo } from "../domain/signos";

export type ComplementoInput = {
  falaBase: string;
  campo: Campo;
  valor: Valor | null;
  ficha?: Readonly<Record<string, Coletado>>;
  tom: Tom;
  rng: Rng;
  tabelaFamosos?: TabelaFamosos;
  famososUsados?: readonly string[];
  jaComentouArea?: boolean;
};

type DiaMesValor = { dia: number; mes: number };

function diaMesDeValor(v: unknown): DiaMesValor | null {
  if (v !== null && v !== undefined && typeof v === "object" && "dia" in v && "mes" in v) {
    return v as DiaMesValor;
  }
  return null;
}

function signoDeValor(v: unknown): Signo | null {
  const dm = diaMesDeValor(v);
  return dm ? signoDe(dm.dia, dm.mes) : null;
}

function anexarSeValida(falaAtual: string, extra: string): string {
  const combinada = `${falaAtual} ${extra}`;
  return validarFala(combinada).ok ? combinada : falaAtual;
}

function anexarSigno(falaAtual: string, input: ComplementoInput, dm: DiaMesValor, dono: string): string {
  if (input.campo.tipo !== "dia-mes") return falaAtual;
  const outro = signoDeValor(valorPorDono(input.ficha, "jogador"));
  if (!outro) return falaAtual;

  const signo = signoDe(dm.dia, dm.mes);
  const rel = relacaoEntre(signo, outro);
  const falaSigno =
    input.campo.dono === "conjuge"
      ? montarFalaCasal(signo, outro, rel, input.tom, input.rng)
      : montarFalaRelacao(signo, outro, dono, rel, input.tom, input.rng);
  return anexarSeValida(falaAtual, falaSigno);
}

function jaUsouDataNaSessao(input: ComplementoInput, lista: readonly { nome: string }[]): boolean {
  if (input.jaComentouArea !== undefined) return input.jaComentouArea;
  const usados = new Set(input.famososUsados ?? []);
  return lista.some((p) => usados.has(p.nome));
}

function anexarComentarioArea(
  falaAtual: string,
  input: ComplementoInput,
  dm: DiaMesValor,
  dono: string,
  tabelaFamosos: TabelaFamosos,
): string {
  if (input.campo.dono !== "jogador") return falaAtual;
  const lista = tabelaFamosos[chaveDiaMes(dm.dia, dm.mes)];
  if (!lista || jaUsouDataNaSessao(input, lista)) return falaAtual;

  const area = areaDominante(lista, MINIMO_AREA);
  if (!area || area === "outros") return falaAtual;

  return anexarSeValida(falaAtual, montarFalaArea(area, dono, input.tom, input.rng));
}

function anexarFamosoEArea(
  falaAtual: string,
  input: ComplementoInput,
  dm: DiaMesValor,
  dono: string,
): { fala: string; famosoUsado?: string } {
  if (!input.tabelaFamosos) return { fala: falaAtual };
  const pessoa = escolherFamoso(dm.dia, dm.mes, input.rng, input.famososUsados, input.tabelaFamosos);
  if (!pessoa) return { fala: falaAtual };

  const comFamoso = anexarSeValida(falaAtual, montarFalaFamoso(pessoa, dono, input.tom, input.rng));
  if (comFamoso === falaAtual) return { fala: falaAtual };

  const comArea = anexarComentarioArea(comFamoso, input, dm, dono, input.tabelaFamosos);
  return { fala: comArea, famosoUsado: pessoa.nome };
}

function anexarTrio(falaAtual: string, input: ComplementoInput): string {
  if (input.campo.dono !== "mae") return falaAtual;
  const sJog = signoDeValor(valorPorDono(input.ficha, "jogador"));
  const sPai = signoDeValor(valorPorDono(input.ficha, "pai"));
  const sMae = signoDeValor(input.valor);
  const trio = lerTrio([sJog, sPai, sMae]);
  return anexarSeValida(falaAtual, montarFalaTrio(trio, input.tom, input.rng));
}

export function montarComplemento(input: ComplementoInput): { fala: string; famosoUsado?: string } {
  let fala = input.falaBase;
  let famosoUsado: string | undefined;

  const dm = diaMesDeValor(input.valor);
  const ehData = input.campo.tipo === "data-completa" || input.campo.tipo === "dia-mes";
  if (ehData && dm) {
    const dono = textoDono(input.campo.dono);
    fala = anexarSigno(fala, input, dm, dono);
    const resFamoso = anexarFamosoEArea(fala, input, dm, dono);
    fala = resFamoso.fala;
    famosoUsado = resFamoso.famosoUsado;
  }

  fala = anexarTrio(fala, input);
  return famosoUsado ? { fala, famosoUsado } : { fala };
}
