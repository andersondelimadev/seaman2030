// ADR-0014 e ADR-0015: raiva (do momento), rancor (memória) e tom. Puro e determinístico (decisão do motor).
import type { Rng } from "./rng";
import type { Reading, Scene, Tom } from "./scene";

export const MAX_RAIVA = 3;
export const MAX_RANCOR = 9;
/** Tabela de tom por rancor: a primeira linha cujo mínimo foi atingido vale. Tom novo = linha nova. */
export const TABELA_DE_TOM: readonly { min: number; tom: Tom }[] = [
  { min: 3, tom: "passivo-agressivo" },
  { min: 0, tom: "normal" },
];
export const LIMIAR_PASSIVO = 3;

export type Humor = { raiva: number; rancor: number };
export const HUMOR_INICIAL: Humor = { raiva: 0, rancor: 0 };

/** Inteiro entre 0 e `max`; qualquer coisa estranha (NaN, ausente) vira 0. */
function limitar(valor: number | undefined, max: number): number {
  if (typeof valor !== "number" || Number.isNaN(valor)) return 0;
  return Math.min(max, Math.max(0, Math.trunc(valor)));
}

/** O estado vem do servidor, mas é normalizado mesmo assim (e estado antigo sem rancor vale 0). */
export function normalizarHumor(humor: Partial<Humor> | undefined): Humor {
  return { raiva: limitar(humor?.raiva, MAX_RAIVA), rancor: limitar(humor?.rancor, MAX_RANCOR) };
}

export function tomDoBicho(rancor: number): Tom {
  const r = limitar(rancor, MAX_RANCOR);
  return TABELA_DE_TOM.find((linha) => r >= linha.min)?.tom ?? "normal";
}

/** Cena sem `espera` aceita qualquer leitura (compatível com cenas antigas). */
export function respostaApropriada(scene: Scene, leitura: Reading): boolean {
  return scene.espera === undefined || scene.espera.includes(leitura);
}

/** Apropriada zera a raiva e mantém o rancor; inapropriada sobe os dois (raiva até 3, rancor até 9, salvo contaRancor: false). */
export function proximoHumor(
  humor: Partial<Humor>,
  apropriada: boolean,
  opcoes?: { contaRancor?: boolean },
): Humor {
  const atual = normalizarHumor(humor);
  if (apropriada) return { raiva: 0, rancor: atual.rancor };
  const contaRancor = opcoes?.contaRancor ?? true;
  return {
    raiva: Math.min(MAX_RAIVA, atual.raiva + 1),
    rancor: contaRancor ? Math.min(MAX_RANCOR, atual.rancor + 1) : atual.rancor,
  };
}

/** Frases de irritação possíveis para o nível (1..3) e o tom; passivo sem frases próprias cai no normal. */
export function prefixosDeRepeticao(scene: Scene, raiva: number, tom: Tom = "normal"): readonly string[] {
  const nivel = Math.max(1, limitar(raiva, MAX_RAIVA));
  const proprias = tom === "passivo-agressivo" ? scene.repetePassivo?.[nivel - 1] : undefined;
  return proprias && proprias.length > 0 ? proprias : (scene.repete?.[nivel - 1] ?? []);
}

/** Frase de irritação do nível + a pergunta da cena repetida (em cena de campo, o prefixo já traz a dica). */
export function falaDeRepeticao(scene: Scene, raiva: number, rng: Rng, tom: Tom = "normal"): string {
  const variantes = prefixosDeRepeticao(scene, raiva, tom);
  const prefixo = variantes.length > 0 ? variantes[Math.floor(rng() * variantes.length)] : undefined;
  if (!prefixo) return scene.abertura;
  return scene.campo ? prefixo : `${prefixo} ${scene.abertura}`;
}
