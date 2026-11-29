// Modelos de fala tipados para signos, conexoes, casal e trio por tom (ADR-0019).
import type { Rng } from "../../domain/rng";
import type { Tom } from "../../domain/scene";
import type { RelacaoSignos, Signo, TrioSignos } from "../../domain/signos";

export type ModeloRelacao = (signo: Signo, outro: Signo, dono: string) => string;
export type ModeloCasal = (signo: Signo, outro: Signo) => string;

export const MODELOS_RELACAO: Record<Tom, Record<RelacaoSignos, readonly ModeloRelacao[]>> = {
  normal: {
    "mesmo-elemento": [
      (signo, outro, dono) => `${dono} é de ${signo}, mesmo elemento de ${outro}.`,
      (signo, outro, dono) => `${signo} e ${outro} dividem o mesmo elemento, curioso para ${dono}.`,
      (signo, outro, dono) => `${dono} tem ${signo}, mesma base elemental de ${outro}.`,
    ],
    combinam: [
      (signo, outro, dono) => `${dono} é de ${signo}, que combina com ${outro}.`,
      (signo, outro, dono) => `${signo} com ${outro} costuma fluir bem para ${dono}.`,
      (signo, outro, dono) => `${dono} em ${signo} faz boa dupla elemental com ${outro}.`,
    ],
    atrito: [
      (signo, outro, dono) => `${dono} é de ${signo}, elemento que dá atrito com ${outro}.`,
      (signo, outro, dono) => `${signo} e ${outro} batem de frente, interessante para ${dono}.`,
      (signo, outro, dono) => `${dono} em ${signo} costuma ter faísca com ${outro}.`,
    ],
    opostos: [
      (signo, outro, dono) => `${dono} é de ${signo}, oposto exato de ${outro}.`,
      (signo, outro, dono) => `${signo} e ${outro} ficam em pontas opostas, curioso para ${dono}.`,
      (signo, outro, dono) => `${dono} em ${signo} espelha o outro lado de ${outro}.`,
    ],
  },
  "passivo-agressivo": {
    "mesmo-elemento": [
      (signo, outro, dono) => `${dono} é de ${signo}, igualzinho ao elemento de ${outro}. Criativo.`,
      (signo, outro, dono) => `${signo} e ${outro} no mesmo elemento. Que surpresa para ${dono}.`,
      (signo, outro, dono) => `${dono} em ${signo}, repetindo o elemento de ${outro}.`,
    ],
    combinam: [
      (signo, outro, dono) => `${dono} é de ${signo}, que até combina com ${outro}.`,
      (signo, outro, dono) => `${signo} com ${outro} funciona, pelo menos na teoria, para ${dono}.`,
      (signo, outro, dono) => `Olha só, ${dono} em ${signo} combina com ${outro}.`,
    ],
    atrito: [
      (signo, outro, dono) => `${dono} é de ${signo}, atrito puro com ${outro}. Explica muita coisa.`,
      (signo, outro, dono) => `${signo} e ${outro} em atrito. Deve ser animado com ${dono}.`,
      (signo, outro, dono) => `Claro que ${dono} seria de ${signo}, batendo com ${outro}.`,
    ],
    opostos: [
      (signo, outro, dono) => `${dono} é de ${signo}, o oposto de ${outro}. Tinha que ser.`,
      (signo, outro, dono) => `${signo} e ${outro} em lados opostos. Boa sorte com ${dono}.`,
      (signo, outro, dono) => `Oposto exato: ${dono} em ${signo} contra ${outro}.`,
    ],
  },
};

export const MODELOS_CASAL: Record<Tom, Record<RelacaoSignos, readonly ModeloCasal[]>> = {
  normal: {
    "mesmo-elemento": [
      (signo, outro) => `Casal de ${signo} e ${outro}, mesmo elemento.`,
      (signo, outro) => `${signo} com ${outro}: os dois no mesmo elemento.`,
      (signo, outro) => `Mesma base elemental entre ${signo} e ${outro}.`,
    ],
    combinam: [
      (signo, outro) => `${signo} e ${outro} combinam bem como casal.`,
      (signo, outro) => `Boa mistura elemental entre ${signo} e ${outro}.`,
      (signo, outro) => `${signo} com ${outro} costuma somar.`,
    ],
    atrito: [
      (signo, outro) => `${signo} e ${outro} têm elementos de atrito.`,
      (signo, outro) => `${signo} com ${outro} pede paciência dos dois lados.`,
      (signo, outro) => `Atrito elemental entre ${signo} e ${outro}.`,
    ],
    opostos: [
      (signo, outro) => `${signo} e ${outro} são signos opostos no zodíaco.`,
      (signo, outro) => `Opostos que se encaram: ${signo} e ${outro}.`,
      (signo, outro) => `${signo} de um lado, ${outro} bem na ponta oposta.`,
    ],
  },
  "passivo-agressivo": {
    "mesmo-elemento": [
      (signo, outro) => `Dois do mesmo elemento: ${signo} e ${outro}. Ninguém cede.`,
      (signo, outro) => `${signo} com ${outro}, tudo igual no elemento.`,
      (signo, outro) => `Mesmo elemento entre ${signo} e ${outro}. Deve ser calmo.`,
    ],
    combinam: [
      (signo, outro) => `${signo} e ${outro} até combinam, pelo menos no papel.`,
      (signo, outro) => `Olha, ${signo} com ${outro} funciona em teoria.`,
      (signo, outro) => `Sorte a sua: ${signo} e ${outro} combinam.`,
    ],
    atrito: [
      (signo, outro) => `${signo} e ${outro} em atrito. Clima leve em casa.`,
      (signo, outro) => `Elementos em choque entre ${signo} e ${outro}.`,
      (signo, outro) => `${signo} com ${outro}: faísca garantida.`,
    ],
    opostos: [
      (signo, outro) => `Signos opostos: ${signo} e ${outro}. Corajoso.`,
      (signo, outro) => `${signo} e ${outro} em pontas opostas. Boa sorte.`,
      (signo, outro) => `Oposto exato entre ${signo} e ${outro}. Interessante.`,
    ],
  },
};

export const MODELOS_TRIO: Record<Tom, Record<TrioSignos, readonly string[]>> = {
  normal: {
    "todos-iguais": ["Os três do mesmo signo. Coincidência rara."],
    "dois-iguais": ["Dois signos iguais na família."],
    "todos-diferentes": ["Três signos diferentes em casa."],
    incompleto: ["Faltou uma data para fechar o trio."],
  },
  "passivo-agressivo": {
    "todos-iguais": ["Os três do mesmo signo. Pouca variedade aí."],
    "dois-iguais": ["Dois iguais na família. Já deu para notar."],
    "todos-diferentes": ["Cada um de um signo. Deve ser bem tranquilo."],
    incompleto: ["Sem todas as datas, o trio fica pela metade."],
  },
};

function escolherModelo<T>(modelos: readonly T[], rng: Rng): T {
  return modelos[Math.floor(rng() * modelos.length)] ?? modelos[0]!;
}

export function montarFalaRelacao(
  signo: Signo,
  outro: Signo,
  dono: string,
  relacao: RelacaoSignos,
  tom: Tom,
  rng: Rng,
): string {
  return escolherModelo(MODELOS_RELACAO[tom][relacao], rng)(signo, outro, dono);
}

export function montarFalaCasal(
  signo: Signo,
  outro: Signo,
  relacao: RelacaoSignos,
  tom: Tom,
  rng: Rng,
): string {
  return escolherModelo(MODELOS_CASAL[tom][relacao], rng)(signo, outro);
}

export function montarFalaTrio(trio: TrioSignos, tom: Tom, rng: Rng): string {
  return escolherModelo(MODELOS_TRIO[tom][trio], rng);
}
