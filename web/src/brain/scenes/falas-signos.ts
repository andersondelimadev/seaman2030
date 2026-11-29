// Modelos de fala para signos, conexoes, casal e trio por tom (ADR-0019).
import type { Rng } from "../../domain/rng";
import type { Tom } from "../../domain/scene";
import type { RelacaoSignos, Signo, TrioSignos } from "../../domain/signos";

export const MODELOS_RELACAO: Record<Tom, Record<RelacaoSignos, readonly string[]>> = {
  normal: {
    "mesmo-elemento": [
      "{dono} é de {signo}, mesmo elemento de {outro}.",
      "{signo} e {outro} dividem o mesmo elemento, curioso para {dono}.",
      "{dono} tem {signo}, mesma base elemental de {outro}.",
    ],
    combinam: [
      "{dono} é de {signo}, que combina com {outro}.",
      "{signo} com {outro} costuma fluir bem para {dono}.",
      "{dono} em {signo} faz boa dupla elemental com {outro}.",
    ],
    atrito: [
      "{dono} é de {signo}, elemento que dá atrito com {outro}.",
      "{signo} e {outro} batem de frente, interessante para {dono}.",
      "{dono} em {signo} costuma ter faísca com {outro}.",
    ],
    opostos: [
      "{dono} é de {signo}, oposto exato de {outro}.",
      "{signo} e {outro} ficam em pontas opostas, curioso para {dono}.",
      "{dono} em {signo} espelha o outro lado de {outro}.",
    ],
  },
  "passivo-agressivo": {
    "mesmo-elemento": [
      "{dono} é de {signo}, igualzinho ao elemento de {outro}. Criativo.",
      "{signo} e {outro} no mesmo elemento. Que surpresa para {dono}.",
      "{dono} em {signo}, repetindo o elemento de {outro}.",
    ],
    combinam: [
      "{dono} é de {signo}, que até combina com {outro}.",
      "{signo} com {outro} funciona, pelo menos na teoria, para {dono}.",
      "Olha só, {dono} em {signo} combina com {outro}.",
    ],
    atrito: [
      "{dono} é de {signo}, atrito puro com {outro}. Explica muita coisa.",
      "{signo} e {outro} em atrito. Deve ser animado com {dono}.",
      "Claro que {dono} seria de {signo}, batendo com {outro}.",
    ],
    opostos: [
      "{dono} é de {signo}, o oposto de {outro}. Tinha que ser.",
      "{signo} e {outro} em lados opostos. Boa sorte com {dono}.",
      "Oposto exato: {dono} em {signo} contra {outro}.",
    ],
  },
};

export const MODELOS_CASAL: Record<Tom, Record<RelacaoSignos, readonly string[]>> = {
  normal: {
    "mesmo-elemento": [
      "Casal de {signo} e {outro}, mesmo elemento.",
      "{signo} com {outro}: os dois no mesmo elemento.",
      "Mesma base elemental entre {signo} e {outro}.",
    ],
    combinam: [
      "{signo} e {outro} combinam bem como casal.",
      "Boa mistura elemental entre {signo} e {outro}.",
      "{signo} com {outro} costuma somar.",
    ],
    atrito: [
      "{signo} e {outro} têm elementos de atrito.",
      "{signo} com {outro} pede paciência dos dois lados.",
      "Atrito elemental entre {signo} e {outro}.",
    ],
    opostos: [
      "{signo} e {outro} são signos opostos no zodíaco.",
      "Opostos que se encaram: {signo} e {outro}.",
      "{signo} de um lado, {outro} bem na ponta oposta.",
    ],
  },
  "passivo-agressivo": {
    "mesmo-elemento": [
      "Dois do mesmo elemento: {signo} e {outro}. Ninguém cede.",
      "{signo} com {outro}, tudo igual no elemento.",
      "Mesmo elemento entre {signo} e {outro}. Deve ser calmo.",
    ],
    combinam: [
      "{signo} e {outro} até combinam, pelo menos no papel.",
      "Olha, {signo} com {outro} funciona em teoria.",
      "Sorte a sua: {signo} e {outro} combinam.",
    ],
    atrito: [
      "{signo} e {outro} em atrito. Clima leve em casa.",
      "Elementos em choque entre {signo} e {outro}.",
      "{signo} com {outro}: faísca garantida.",
    ],
    opostos: [
      "Signos opostos: {signo} e {outro}. Corajoso.",
      "{signo} e {outro} em pontas opostas. Boa sorte.",
      "Oposto exato entre {signo} e {outro}. Interessante.",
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

function escolherModelo(modelos: readonly string[], rng: Rng): string {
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
  return escolherModelo(MODELOS_RELACAO[tom][relacao], rng)
    .replaceAll("{signo}", signo)
    .replaceAll("{outro}", outro)
    .replaceAll("{dono}", dono);
}

export function montarFalaCasal(
  signo: Signo,
  outro: Signo,
  relacao: RelacaoSignos,
  tom: Tom,
  rng: Rng,
): string {
  return escolherModelo(MODELOS_CASAL[tom][relacao], rng)
    .replaceAll("{signo}", signo)
    .replaceAll("{outro}", outro);
}

export function montarFalaTrio(trio: TrioSignos, tom: Tom, rng: Rng): string {
  return escolherModelo(MODELOS_TRIO[tom][trio], rng);
}
