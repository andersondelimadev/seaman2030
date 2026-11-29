// Cena de EXEMPLO (docs/roteiro/cena-exemplo-trabalho.md). Não é o Dia 1 final.
import type { Scene } from "../../domain/scene";

export const exemploTrabalho: Scene = {
  id: "exemplo-trabalho",
  abertura: "Gosta disso ou só aguenta?",
  neutra: "Hm. Continue.",
  espera: ["concorda", "discorda"],
  repete: [
    ["Não foi isso que eu perguntei.", "Responda o que eu perguntei."],
    ["De novo. Preste atenção.", "Está me ouvindo? Responda."],
    ["Já chega. Responda agora.", "Minha paciência acabou. Responda."],
  ],
  reacoes: {
    concorda: [
      { peso: 3, tipo: "concordar", fala: "Raro. Anote isso." },
      { peso: 2, tipo: "discordar", fala: "Suspeito. Ninguém gosta tanto assim." },
      { peso: 2, tipo: "perguntar", fala: "O que você faria se parasse?" },
    ],
    discorda: [
      { peso: 3, tipo: "concordar", fala: "Pelo menos você é sincero." },
      { peso: 2, tipo: "discordar", fala: "Reclamar é fácil. Mudar dá trabalho." },
      { peso: 2, tipo: "perguntar", fala: "E por que não muda?" },
    ],
    incerto: [
      { peso: 3, tipo: "discordar", fala: "Não sabe? Pense melhor. Eu espero." },
      { peso: 2, tipo: "perguntar", fala: "Nada passa pela sua cabeça? Nada?" },
    ],
    vago: [
      { peso: 3, tipo: "desviar", fala: "Hm. Continue." },
      { peso: 1, tipo: "desviar", fala: "Falamos disso outro dia." },
    ],
    ofensivo: [{ peso: 1, tipo: "desviar", fala: "Fale direito comigo." }],
  },
};
