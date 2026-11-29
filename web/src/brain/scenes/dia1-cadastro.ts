// Cenas de cadastro do Dia 1 (ADR-0016, ADR-0019). Texto provisorio; o dono reescreve depois.
import { IDADE_MINIMA } from "../../domain/data";
import type { Scene } from "../../domain/scene";

export const ID_CAMPO = {
  jogador: "nascimento-jogador",
  pai: "nascimento-pai",
  mae: "nascimento-mae",
  conjuge: "conjuge",
  conjugeNasc: "nascimento-conjuge",
  preferencia: "preferencia",
} as const;

export const dia1Cadastro: Scene[] = [
  {
    id: ID_CAMPO.jogador,
    abertura: "Quando você nasceu? Diga dia, mês e ano.",
    neutra: "Certo. Anotado.",
    reacoes: {},
    campo: {
      id: ID_CAMPO.jogador,
      tipo: "data-completa",
      dono: "jogador",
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
        "Não entendi quando você nasceu. Diga o dia, o mês e o ano com quatro dígitos.",
        "Isso não parece a data do seu nascimento. Diga o dia, o mês e o ano.",
      ],
      [
        "Fala direito quando você nasceu. Preciso do dia, do mês e do ano com quatro dígitos.",
        "Ainda não deu seu nascimento. Sem isso eu não continuo. Diga o dia, o mês e o ano.",
      ],
      [
        "Última chance para o seu nascimento. Sem isso eu não continuo. Diga o dia, o mês e o ano com quatro dígitos.",
        "Não complica. Só o dia, o mês e o ano do seu nascimento.",
      ],
    ],
    repetePassivo: [
      [
        "Tudo bem, devagar sobre quando você nasceu. Diga o dia, o mês e o ano com quatro dígitos.",
        "Sem pressa, eu espero seu nascimento. Diga o dia, o mês e o ano.",
      ],
      [
        "A gente continua aqui esperando seu nascimento, claro. Diga o dia, o mês e o ano com quatro dígitos.",
        "Que difícil lembrar seu nascimento, né. Sem isso eu não continuo. Diga o dia, o mês e o ano.",
      ],
      [
        "Eu tenho o dia todo pelo seu nascimento, pelo visto. Diga o dia, o mês e o ano com quatro dígitos.",
        "Quando quiser dizer quando você nasceu, diga o dia, o mês e o ano.",
      ],
    ],
  },
  {
    id: ID_CAMPO.pai,
    abertura: "E o seu pai? Quando ele nasceu? Só o dia e o mês.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: ID_CAMPO.pai, tipo: "dia-mes", dono: "pai" },
    confirmacoes: ["Anotado. Só dia e mês, como deve ser.", "Certo. Guardei."],
    semDado: ["Tudo bem, fica sem a data dele.", "Certo. Vamos pular essa."],
    repete: [
      [
        "Não peguei a data do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem enrolar sobre o seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "De novo, sobre o seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Não preciso do ano do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Difícil lembrar do seu pai assim? Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Para de chutar a data do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
    repetePassivo: [
      [
        "Se lembrar do seu pai, me ajuda. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem pressão sobre o seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Não precisa inventar a data do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Ainda estamos na data do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Pode admitir se esqueceu a do seu pai. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Quando quiser seguir sem a do seu pai, só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
  },
  {
    id: ID_CAMPO.mae,
    abertura: "E a sua mãe? Dia e mês.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: ID_CAMPO.mae, tipo: "dia-mes", dono: "mae" },
    confirmacoes: ["Anotado.", "Certo. Seguimos."],
    semDado: ["Certo, seguimos sem essa data.", "Sem problema. Pulando."],
    repete: [
      [
        "Não entendi a data da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Direto ao ponto sobre a sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Tenta de novo sobre a sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Da sua mãe, só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Não é difícil lembrar da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Vamos lá, a data da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
    repetePassivo: [
      [
        "Tudo bem com a data da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Se não lembrar a da sua mãe, tudo certo. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Eu espero mais um pouco pela da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem pressa nenhuma sobre a sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "A gente pode ficar aqui pela data da sua mãe. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Só me diga o dia e o mês da sua mãe. Se não sabe, diga que não sabe.",
      ],
    ],
  },
  {
    id: ID_CAMPO.conjuge,
    abertura: "Tem alguém? Um cônjuge, digo.",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: ID_CAMPO.conjuge, tipo: "sim-nao" },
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
    id: ID_CAMPO.conjugeNasc,
    abertura: "E o seu cônjuge? Quando nasceu? Só o dia e o mês.",
    neutra: "Certo.",
    reacoes: {},
    condicao: { campo: ID_CAMPO.conjuge, igual: "sim" },
    campo: { id: ID_CAMPO.conjugeNasc, tipo: "dia-mes", dono: "conjuge" },
    confirmacoes: ["Anotado. Só dia e mês do seu cônjuge.", "Certo. Guardei."],
    semDado: ["Tudo bem, fica sem a data do seu cônjuge.", "Certo. Seguimos sem essa data."],
    repete: [
      [
        "Não peguei a data do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem enrolar sobre o seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "De novo, sobre o seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Não preciso do ano do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Difícil lembrar do seu cônjuge assim? Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Para de chutar a data do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
    repetePassivo: [
      [
        "Se lembrar do seu cônjuge, me ajuda. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Sem pressão sobre o seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Não precisa inventar a data do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Ainda estamos na data do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
      [
        "Pode admitir se esqueceu a do seu cônjuge. Só o dia e o mês. Se não sabe, diga que não sabe.",
        "Quando quiser seguir sem a do seu cônjuge, só o dia e o mês. Se não sabe, diga que não sabe.",
      ],
    ],
  },
  {
    id: ID_CAMPO.preferencia,
    abertura: "E você prefere homens ou mulheres?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: ID_CAMPO.preferencia, tipo: "preferencia", sensivel: true },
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
