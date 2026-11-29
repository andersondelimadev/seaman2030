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
  repetePassivo: [
    ["Ah, agora é assim? Tudo bem. Eu pergunto de novo.", "Claro, ignore. Eu repito, sem problema."],
    ["Não, imagina, sem pressa. Responda.", "Eu tenho a eternidade. Você, nem tanto. Responda."],
    ["Tudo bem. Eu só fico aqui esperando, como sempre.", "Faça como quiser. Eu só pergunto de novo."],
  ],
  reacoes: {
    concorda: [
      { peso: 3, tipo: "concordar", fala: "Raro. Anote isso." },
      { peso: 2, tipo: "discordar", fala: "Suspeito. Ninguém gosta tanto assim." },
      { peso: 2, tipo: "perguntar", fala: "O que você faria se parasse?" },
      { peso: 3, tipo: "concordar", tom: "passivo-agressivo", fala: "Que bom. Finalmente uma resposta decente." },
      { peso: 2, tipo: "discordar", tom: "passivo-agressivo", fala: "Olha só, você sabe responder quando quer." },
    ],
    discorda: [
      { peso: 3, tipo: "concordar", fala: "Pelo menos você é sincero." },
      { peso: 2, tipo: "discordar", fala: "Reclamar é fácil. Mudar dá trabalho." },
      { peso: 2, tipo: "perguntar", fala: "E por que não muda?" },
      { peso: 3, tipo: "concordar", tom: "passivo-agressivo", fala: "Claro. Reclamar agora você consegue." },
      { peso: 2, tipo: "discordar", tom: "passivo-agressivo", fala: "Interessante. Eu não esperava tanta sinceridade de você." },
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
