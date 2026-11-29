// Cenas de cadastro do Dia 1 (ADR-0016). Texto provisorio; o dono reescreve depois.
import { IDADE_MINIMA } from "../../domain/data";
import type { Scene } from "../../domain/scene";

export const dia1Cadastro: Scene[] = [
  {
    id: "nascimento-jogador",
    abertura: "Quando você nasceu? Diga dia, mês e ano.",
    neutra: "Certo. Anotado.",
    reacoes: {},
    campo: {
      id: "nascimento-jogador",
      tipo: "data-completa",
      obrigatorio: true,
      idadeMinima: IDADE_MINIMA,
    },
    confirmacoes: ["Anotado. Não vou esquecer.", "Certo. Data guardada."],
    recusaIdade: [
      "Novo demais para isso. Volte quando crescer.",
      "Ainda não tem dezesseis. Esse lugar não é para você.",
    ],
    repete: [
      [
        "Não entendi. Diga o dia, o mês e o ano com quatro dígitos.",
        "Isso não parece uma data. Diga o dia, o mês e o ano.",
      ],
      [
        "Fala direito. Preciso do dia, do mês e do ano com quatro dígitos.",
        "Ainda não deu. Sem isso eu não continuo. Diga o dia, o mês e o ano.",
      ],
      [
        "Última chance. Sem isso eu não continuo. Diga o dia, o mês e o ano com quatro dígitos.",
        "Não complica. Só o dia, o mês e o ano.",
      ],
    ],
    repetePassivo: [
      [
        "Tudo bem, devagar. Diga o dia, o mês e o ano com quatro dígitos.",
        "Sem pressa, eu espero. Diga o dia, o mês e o ano.",
      ],
      [
        "A gente continua aqui, claro. Diga o dia, o mês e o ano com quatro dígitos.",
        "Que difícil, né. Sem isso eu não continuo. Diga o dia, o mês e o ano.",
      ],
      [
        "Eu tenho o dia todo, pelo visto. Diga o dia, o mês e o ano com quatro dígitos.",
        "Quando quiser colaborar, diga o dia, o mês e o ano.",
      ],
    ],
  },
  {
    id: "nascimento-pai",
    abertura: "E o seu pai? Quando ele nasceu? Só o dia e o mês.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-pai", tipo: "dia-mes" },
    confirmacoes: ["Anotado. Só dia e mês, como deve ser.", "Certo. Guardei."],
    semDado: ["Tudo bem, fica sem a data dele.", "Certo. Vamos pular essa."],
    repete: [
      [
        "Não peguei. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem enrolar. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "De novo. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Não preciso do ano. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Difícil assim? Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Para de chutar. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
    repetePassivo: [
      [
        "Se lembrar, me ajuda. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem pressão. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Não precisa inventar. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Ainda estamos nessa. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Pode admitir se esqueceu. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Quando quiser seguir, só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
  },
  {
    id: "nascimento-mae",
    abertura: "E a sua mãe? Dia e mês.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-mae", tipo: "dia-mes" },
    confirmacoes: ["Anotado.", "Certo. Seguimos."],
    semDado: ["Certo, seguimos sem essa data.", "Sem problema. Pulando."],
    repete: [
      [
        "Não entendi. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Direto ao ponto. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Tenta de novo. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "De sua mãe, só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Não é difícil. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Vamos lá. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
    repetePassivo: [
      [
        "Tudo bem. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Se não lembrar, tudo certo. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Eu espero mais um pouco. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem pressa nenhuma. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "A gente pode ficar aqui o dia todo. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Só me diga o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
  },
  {
    id: "conjuge",
    abertura: "Tem alguém? Um cônjuge, digo.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "conjuge", tipo: "sim-nao" },
    confirmacoes: ["Entendi. Seguimos.", "Certo. Não vou julgar. Muito."],
    semDado: ["Certo, não precisa contar.", "Tudo bem, seguimos em frente."],
    repete: [
      [
        "Não entendi. Responda sim ou não.",
        "Sem rodeios. Responda sim ou não.",
      ],
      [
        "Fala claro. Responda sim ou não.",
        "Não complique. Responda sim ou não.",
      ],
      [
        "É uma pergunta simples. Responda sim ou não.",
        "Só preciso saber. Responda sim ou não.",
      ],
    ],
    repetePassivo: [
      [
        "Sem mistério, por favor. Responda sim ou não.",
        "Se preferir pular, diga. Ou responda sim ou não.",
      ],
      [
        "Não precisa fazer suspense. Responda sim ou não.",
        "A gente ainda não saiu daqui. Responda sim ou não.",
      ],
      [
        "Eu não mordo. Só responda sim ou não.",
        "Quando estiver pronto, responda sim ou não.",
      ],
    ],
  },
  {
    id: "preferencia",
    abertura: "E você prefere homens ou mulheres?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "preferencia", tipo: "preferencia", sensivel: true },
    confirmacoes: ["Anotado. Vamos em frente.", "Certo. Guardado."],
    semDado: ["Certo, respeito sua escolha. Seguimos.", "Tudo bem, não anotei nada. Vamos adiante."],
    pulou: [
      "Pulei essa. Sem problema.",
      "Não vou perguntar isso agora. Seguimos.",
    ],
    repete: [
      [
        "Não entendi. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
        "Seja direto. Responda homens, mulheres, os dois ou nenhum.",
      ],
      [
        "Sem negação vaga. Responda homens, mulheres, os dois ou nenhum.",
        "Fala claro. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
      ],
      [
        "Só uma resposta direta. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
        "Não precisa complicar. Responda homens, mulheres, os dois ou nenhum.",
      ],
    ],
    repetePassivo: [
      [
        "Tudo bem se não quiser. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
        "Sem pressa. Responda homens, mulheres, os dois ou nenhum.",
      ],
      [
        "Não precisa dar voltas. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
        "Eu continuo esperando. Responda homens, mulheres, os dois ou nenhum.",
      ],
      [
        "Pode pular se quiser. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",
        "Quando decidir, responda homens, mulheres, os dois ou nenhum.",
      ],
    ],
  },
];
