// Signos, elementos, relacoes simetricas e leitura de trio (ADR-0019).
// Puro: sem Date, sem importar brain/, chat/ ou infra/.
export type Elemento = "fogo" | "terra" | "ar" | "agua";

export type Signo =
  | "Áries"
  | "Touro"
  | "Gêmeos"
  | "Câncer"
  | "Leão"
  | "Virgem"
  | "Libra"
  | "Escorpião"
  | "Sagitário"
  | "Capricórnio"
  | "Aquário"
  | "Peixes";

export const SIGNOS_ORDEM: readonly Signo[] = [
  "Áries",
  "Touro",
  "Gêmeos",
  "Câncer",
  "Leão",
  "Virgem",
  "Libra",
  "Escorpião",
  "Sagitário",
  "Capricórnio",
  "Aquário",
  "Peixes",
];

const ELEMENTOS: Record<Signo, Elemento> = {
  Áries: "fogo",
  Leão: "fogo",
  Sagitário: "fogo",
  Touro: "terra",
  Virgem: "terra",
  Capricórnio: "terra",
  Gêmeos: "ar",
  Libra: "ar",
  Aquário: "ar",
  Câncer: "agua",
  Escorpião: "agua",
  Peixes: "agua",
};

const FAIXAS: readonly { signo: Signo; inicio: [number, number]; fim: [number, number] }[] = [
  { signo: "Aquário", inicio: [1, 20], fim: [2, 18] },
  { signo: "Peixes", inicio: [2, 19], fim: [3, 20] },
  { signo: "Áries", inicio: [3, 21], fim: [4, 19] },
  { signo: "Touro", inicio: [4, 20], fim: [5, 20] },
  { signo: "Gêmeos", inicio: [5, 21], fim: [6, 20] },
  { signo: "Câncer", inicio: [6, 21], fim: [7, 22] },
  { signo: "Leão", inicio: [7, 23], fim: [8, 22] },
  { signo: "Virgem", inicio: [8, 23], fim: [9, 22] },
  { signo: "Libra", inicio: [9, 23], fim: [10, 22] },
  { signo: "Escorpião", inicio: [10, 23], fim: [11, 21] },
  { signo: "Sagitário", inicio: [11, 22], fim: [12, 21] },
];

export function signoDe(dia: number, mes: number): Signo {
  const md = mes * 100 + dia;
  for (const f of FAIXAS) {
    const ini = f.inicio[0] * 100 + f.inicio[1];
    const fim = f.fim[0] * 100 + f.fim[1];
    if (md >= ini && md <= fim) return f.signo;
  }
  return "Capricórnio";
}

export function elementoDe(signo: Signo): Elemento {
  return ELEMENTOS[signo];
}

export type RelacaoSignos = "mesmo-elemento" | "combinam" | "atrito" | "opostos";

/** Precedencia: opostos (6 posicoes) > mesmo-elemento > combinam (fogo-ar, terra-agua) > atrito. */
export function relacaoEntre(a: Signo, b: Signo): RelacaoSignos {
  const dist = Math.abs(SIGNOS_ORDEM.indexOf(a) - SIGNOS_ORDEM.indexOf(b));
  if (dist === 6) return "opostos";

  const ea = ELEMENTOS[a];
  const eb = ELEMENTOS[b];
  if (ea === eb) return "mesmo-elemento";

  if ((ea === "fogo" && eb === "ar") || (ea === "ar" && eb === "fogo")) return "combinam";
  if ((ea === "terra" && eb === "agua") || (ea === "agua" && eb === "terra")) return "combinam";
  return "atrito";
}

export type TrioSignos = "todos-iguais" | "dois-iguais" | "todos-diferentes" | "incompleto";

export function lerTrio(signos: readonly (Signo | null | undefined)[]): TrioSignos {
  const validos = signos.filter((s): s is Signo => s !== null && s !== undefined);
  if (validos.length < 3) return "incompleto";
  const unicos = new Set(validos).size;
  if (unicos === 1) return "todos-iguais";
  if (unicos === 2) return "dois-iguais";
  return "todos-diferentes";
}
