// Sorteio com semente: mesma semente, mesma conversa (testável). ADR-0010.
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Weighted = { peso: number; fala: string };

/** Sorteia por peso, evitando repetir a última fala (a menos que seja a única). */
export function pickWeighted<T extends Weighted>(items: readonly T[], rng: Rng, avoid?: string): T | undefined {
  const pool = items.filter((i) => i.fala !== avoid);
  const usable = pool.length > 0 ? pool : items;
  const total = usable.reduce((s, i) => s + i.peso, 0);
  if (usable.length === 0 || total <= 0) return undefined;
  let r = rng() * total;
  for (const item of usable) {
    r -= item.peso;
    if (r < 0) return item;
  }
  return usable[usable.length - 1];
}
