// Leitura simples da resposta (sem LLM). Compara PALAVRAS INTEIRAS, nunca trechos:
// o protótipo antigo lia "descansado" como negativo por conter "cansad".
import type { Reading } from "./scene";

const NEG = new Set(["nao", "nunca", "nem", "jamais"]);
const POS = new Set(["sim", "gosto", "amo", "adoro", "curto", "claro"]);
const OFENSA = new Set(["idiota", "burro", "otario", "merda"]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// Frases de incerteza (comparadas por palavras inteiras): "não sei" NÃO é discordância.
const INCERTEZA = ["nao sei", "sei la", "talvez", "depende", "nao tenho certeza", "tanto faz", "nao lembro", "nao faco ideia"];

export function readAnswer(text: string): Reading {
  const t = tokens(text);
  if (t.some((w) => OFENSA.has(w))) return "ofensivo";
  if (text.includes("?")) return "pergunta";
  const frase = ` ${t.join(" ")} `;
  if (INCERTEZA.some((i) => frase.includes(` ${i} `))) return "incerto";
  if (t.some((w) => NEG.has(w))) return "discorda";
  if (t.some((w) => POS.has(w))) return "concorda";
  return "vago";
}
