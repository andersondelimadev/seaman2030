// Montagem de complementos deterministicos (signo, famoso, trio) para cenas de campo (ADR-0018, ADR-0019).
import { ID_CAMPO } from "../brain/scenes/dia1-cadastro";
import { montarFalaFamoso, textoDono } from "../brain/scenes/falas-famosos";
import { montarFalaCasal, montarFalaRelacao, montarFalaTrio } from "../brain/scenes/falas-signos";
import type { Campo, Coletado, Valor } from "../domain/campos";
import { escolherFamoso, type TabelaFamosos } from "../domain/famosos";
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
};

function signoDeValor(v: unknown): Signo | null {
  if (v !== null && v !== undefined && typeof v === "object" && "dia" in v && "mes" in v) {
    const d = v as { dia: number; mes: number };
    return signoDe(d.dia, d.mes);
  }
  return null;
}

export function montarComplemento(input: ComplementoInput): { fala: string; famosoUsado?: string } {
  const { campo, valor, ficha, tom, rng, tabelaFamosos, famososUsados } = input;
  let fala = input.falaBase;
  let famosoUsado: string | undefined;

  if (
    (campo.tipo === "data-completa" || campo.tipo === "dia-mes") &&
    valor !== null &&
    typeof valor === "object" &&
    "dia" in valor
  ) {
    const dono = textoDono(campo.dono);

    if (campo.tipo === "dia-mes") {
      const outro = signoDeValor(ficha?.[ID_CAMPO.jogador]?.valor);
      if (outro) {
        const signo = signoDe(valor.dia, valor.mes);
        const rel = relacaoEntre(signo, outro);
        const falaSigno =
          campo.dono === "conjuge"
            ? montarFalaCasal(signo, outro, rel, tom, rng)
            : montarFalaRelacao(signo, outro, dono, rel, tom, rng);
        const combSigno = `${fala} ${falaSigno}`;
        if (validarFala(combSigno).ok) fala = combSigno;
      }
    }

    if (tabelaFamosos) {
      const pessoa = escolherFamoso(valor.dia, valor.mes, rng, famososUsados, tabelaFamosos);
      if (pessoa) {
        const extra = montarFalaFamoso(pessoa, dono, tom, rng);
        const combinada = `${fala} ${extra}`;
        if (validarFala(combinada).ok) {
          fala = combinada;
          famosoUsado = pessoa.nome;
        }
      }
    }
  }

  if (campo.dono === "mae") {
    const sJog = signoDeValor(ficha?.[ID_CAMPO.jogador]?.valor);
    const sPai = signoDeValor(ficha?.[ID_CAMPO.pai]?.valor);
    const sMae = signoDeValor(valor);
    const trio = lerTrio([sJog, sPai, sMae]);
    const combTrio = `${fala} ${montarFalaTrio(trio, tom, rng)}`;
    if (validarFala(combTrio).ok) fala = combTrio;
  }

  return famosoUsado ? { fala, famosoUsado } : { fala };
}
