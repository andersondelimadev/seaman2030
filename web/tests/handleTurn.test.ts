import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { handleTurn } from "../src/chat/handleTurn";
import { exemploTrabalho as cena } from "../src/brain/scenes/exemplo-trabalho";
import { ScriptedBrain } from "../src/brain/scripted";
import { mulberry32 } from "../src/domain/rng";

function espiao() {
  const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
  const brain: Brain = { reply };
  return { brain, reply };
}
const DEZ = "um dois tres quatro cinco seis sete oito nove dez";

describe("entrada curta antes do Brain (ADR-0009)", () => {
  it("11 palavras: recusa, não avança e o Brain NÃO é chamado", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: `${DEZ} onze` });
    expect(r).toEqual({ avancou: false, fala: "Curto. Tenta de novo.", humor: { raiva: 0, rancor: 0 } });
    expect(reply).not.toHaveBeenCalled();
  });
  it("10 palavras: avança e chama o Brain uma vez", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: DEZ });
    expect(r.avancou).toBe(true);
    expect(reply).toHaveBeenCalledTimes(1);
  });
  it("palavras separadas por caractere invisível também são contadas", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: Array.from({ length: 30 }, () => "oi").join("​") });
    expect(r.avancou).toBe(false);
    expect(reply).not.toHaveBeenCalled();
  });
});

describe("teste-armadilha: o que chega ao Brain (item 5, opção C)", () => {
  const ARMADILHA = "armadilha.unica@exemplo-xyz.com";
  it("e-mail na mensagem, no apelido ou nos fatos nunca chega ao Brain", async () => {
    const { brain, reply } = espiao();
    await handleTurn(
      { brain },
      { apelido: ARMADILHA, mensagem: `meu email ${ARMADILHA}` },
      { fatos: [`escreveu ${ARMADILHA}`, "gosta de café"] },
    );
    const chamada = JSON.stringify(reply.mock.calls[0]);
    expect(chamada).not.toContain("armadilha");
    expect(chamada).toContain("gosta de café");
  });
  it("e-mail falado também é barrado", async () => {
    const { brain, reply } = espiao();
    await handleTurn({ brain }, { apelido: "D", mensagem: "armadilha arroba exemplo ponto com" });
    expect(JSON.stringify(reply.mock.calls[0])).not.toContain("arroba");
  });
});

describe("campos permitidos (item 4, opção B)", () => {
  it("campos extras vindos do cliente são ignorados; ultimaFala só vem do servidor", async () => {
    const { brain, reply } = espiao();
    const doCliente = { apelido: "D", mensagem: "oi", ultimaFala: "FORJADA", email: "x@y.com", extra: 1 };
    await handleTurn({ brain }, doCliente as never, { ultimaFala: "do servidor" });
    const enviado = reply.mock.calls[0]![0];
    expect(Object.keys(enviado).sort()).toEqual(["apelido", "fatos", "mensagem", "rancor", "ultimaFala"]);
    expect(enviado.ultimaFala).toBe("do servidor");
  });
  it("sem estado do servidor, ultimaFala fica indefinida (nunca a do cliente)", async () => {
    const { brain, reply } = espiao();
    await handleTurn({ brain }, { apelido: "D", mensagem: "oi", ultimaFala: "FORJADA" } as never);
    expect(reply.mock.calls[0]![0].ultimaFala).toBeUndefined();
  });
});

describe("raiva e avanço (ADR-0014)", () => {
  const deps = (brain: Brain) => ({ brain, scene: cena, rng: mulberry32(5) });
  it("resposta inapropriada: não chama o Brain, não avança, repete a pergunta e sobe a raiva", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "descansado" });
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(false);
    expect(r.fala.endsWith(cena.abertura)).toBe(true);
    expect(r.humor).toEqual({ raiva: 1, rancor: 1 });
  });
  it("a raiva continua subindo com o estado do servidor e para em 3", async () => {
    const { brain } = espiao();
    const a = await handleTurn(deps(brain), { apelido: "D", mensagem: "não sei" }, { humor: { raiva: 1, rancor: 0 } });
    const b = await handleTurn(deps(brain), { apelido: "D", mensagem: "não sei" }, { humor: { raiva: 2, rancor: 0 } });
    const c = await handleTurn(deps(brain), { apelido: "D", mensagem: "não sei" }, { humor: { raiva: 3, rancor: 0 } });
    expect([a.humor.raiva, b.humor.raiva, c.humor.raiva]).toEqual([2, 3, 3]);
    expect([a.humor.rancor, b.humor.rancor, c.humor.rancor]).toEqual([1, 1, 1]);
  });
  it("frase de irritação muda com o nível (raiva 3 não usa a do nível 1)", async () => {
    const { brain } = espiao();
    const baixo = await handleTurn(deps(brain), { apelido: "D", mensagem: "talvez" }, { humor: { raiva: 0, rancor: 0 } });
    const alto = await handleTurn(deps(brain), { apelido: "D", mensagem: "talvez" }, { humor: { raiva: 2, rancor: 0 } });
    const n1 = cena.repete![0]!;
    expect(n1.some((p) => baixo.fala.startsWith(p))).toBe(true);
    expect(n1.some((p) => alto.fala.startsWith(p))).toBe(false);
  });
  it("resposta apropriada: chama o Brain 1 vez, avança e zera a raiva", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "gosto muito" }, { humor: { raiva: 3, rancor: 0 } });
    expect(reply).toHaveBeenCalledTimes(1);
    expect(r).toEqual({ avancou: true, fala: "ok", humor: { raiva: 0, rancor: 0 } });
  });
  it("entrada inválida não muda a raiva e não chama o Brain", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: `${DEZ} onze` }, { humor: { raiva: 2, rancor: 0 } });
    expect(reply).not.toHaveBeenCalled();
    expect(r).toEqual({ avancou: false, fala: "Curto. Tenta de novo.", humor: { raiva: 2, rancor: 0 } });
  });
  it("a raiva vem do servidor: 'humor' mandado pelo cliente é ignorado", async () => {
    const { brain } = espiao();
    const forjado = { apelido: "D", mensagem: "descansado", humor: { raiva: 0 } };
    const r = await handleTurn(deps(brain), forjado as never, { humor: { raiva: 2, rancor: 0 } });
    expect(r.humor).toEqual({ raiva: 3, rancor: 1 });
    const r2 = await handleTurn(deps(brain), { apelido: "D", mensagem: "descansado", humor: { raiva: 3, rancor: 9 } } as never);
    expect(r2.humor).toEqual({ raiva: 1, rancor: 1 });
  });
  it("estado corrompido do servidor é normalizado, não quebra", async () => {
    const { brain } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "descansado" }, { humor: { raiva: 999, rancor: 999 } });
    expect(r.humor).toEqual({ raiva: 3, rancor: 9 });
  });
  it("estado corrompido também é normalizado no caminho da entrada inválida", async () => {
    const { brain } = espiao();
    const longa = `${DEZ} onze`;
    const a = await handleTurn(deps(brain), { apelido: "D", mensagem: longa }, { humor: { raiva: 999, rancor: 999 } });
    const b = await handleTurn(deps(brain), { apelido: "D", mensagem: longa }, { humor: { raiva: Number.NaN, rancor: Number.NaN } });
    const c = await handleTurn(deps(brain), { apelido: "D", mensagem: longa }, { humor: { raiva: -4, rancor: -4 } });
    expect([a.humor, b.humor, c.humor]).toEqual([{ raiva: 3, rancor: 9 }, { raiva: 0, rancor: 0 }, { raiva: 0, rancor: 0 }]);
  });
  it("sem cena configurada, tudo avança como antes e a raiva fica em 0", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: "descansado" }, { humor: { raiva: 2, rancor: 0 } });
    expect(reply).toHaveBeenCalledTimes(1);
    expect(r).toEqual({ avancou: true, fala: "ok", humor: { raiva: 0, rancor: 0 } });
  });
  it("a fala de repetição não leva o texto do jogador (nem e-mail)", async () => {
    const { brain } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "armadilha@exemplo.com" });
    expect(r.fala).not.toContain("armadilha");
  });
});

describe("rancor e tom (ADR-0015)", () => {
  const deps = (brain: Brain) => ({ brain, scene: cena, rng: mulberry32(5) });
  const pass = cena.repetePassivo!;
  const norm = cena.repete!;
  it("rancor 2 + erro (vira 3): repetição já sai passivo-agressiva do nível 1", async () => {
    const { brain } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "descansado" }, { humor: { raiva: 0, rancor: 2 } });
    expect(r.humor).toEqual({ raiva: 1, rancor: 3 });
    expect(pass[0]!.some((p) => r.fala.startsWith(p))).toBe(true);
    expect(norm[0]!.some((p) => r.fala.startsWith(p))).toBe(false);
  });
  it("rancor 0 + erro: repetição normal", async () => {
    const { brain } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "descansado" });
    expect(norm[0]!.some((p) => r.fala.startsWith(p))).toBe(true);
  });
  it("o Brain recebe o rancor do servidor e o acerto não o zera", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: "gosto muito" }, { humor: { raiva: 3, rancor: 5 } });
    expect(reply.mock.calls[0]![0].rancor).toBe(5);
    expect(r.humor).toEqual({ raiva: 0, rancor: 5 });
  });
  it("rancor do cliente é ignorado; o do servidor é normalizado antes de ir ao Brain", async () => {
    const { brain, reply } = espiao();
    await handleTurn(deps(brain), { apelido: "D", mensagem: "gosto", rancor: 9 } as never, { humor: { raiva: 0, rancor: 2 } });
    expect(reply.mock.calls[0]![0].rancor).toBe(2);
    await handleTurn(deps(brain), { apelido: "D", mensagem: "gosto" }, { humor: { raiva: 0, rancor: 777 } });
    expect(reply.mock.calls[1]![0].rancor).toBe(9);
  });
  it("entrada inválida não mexe no rancor", async () => {
    const { brain } = espiao();
    const r = await handleTurn(deps(brain), { apelido: "D", mensagem: `${DEZ} onze` }, { humor: { raiva: 1, rancor: 4 } });
    expect(r.humor).toEqual({ raiva: 1, rancor: 4 });
  });
  it("de ponta a ponta com o roteiro: rancor 5 responde acerto em tom passivo-agressivo; rancor 0, normal", async () => {
    const real = { brain: new ScriptedBrain(cena, mulberry32(3)), scene: cena, rng: mulberry32(3) };
    const passivas = new Set([...cena.reacoes.concorda!, ...cena.reacoes.discorda!].filter((l) => l.tom === "passivo-agressivo").map((l) => l.fala));
    for (let i = 0; i < 40; i++) {
      const rancoroso = await handleTurn(real, { apelido: "D", mensagem: "gosto muito" }, { humor: { raiva: 0, rancor: 5 } });
      const calmo = await handleTurn(real, { apelido: "D", mensagem: "gosto muito" }, { humor: { raiva: 0, rancor: 0 } });
      expect(passivas.has(rancoroso.fala)).toBe(true);
      expect(passivas.has(calmo.fala)).toBe(false);
    }
  });
});

describe("cenas de campo e portao de idade (ADR-0016)", () => {
  const HOJE = { ano: 2026, mes: 11, dia: 29 };
  const cenaData = {
    id: "nascimento-jogador",
    abertura: "Quando voce nasceu?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-jogador", tipo: "data-completa" as const, obrigatorio: true, idadeMinima: 16 },
    confirmacoes: ["Anotado.", "Registrado."],
    recusaIdade: ["Novo demais."],
    repete: [["Tente de novo."], ["Formato errado."], ["Ultima vez."]],
  };
  const cenaPref = {
    id: "preferencia",
    abertura: "Voce prefere homens ou mulheres?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "preferencia", tipo: "preferencia" as const, sensivel: true },
    confirmacoes: ["Entendi."],
    pulou: ["Pulei essa."],
    repete: [["Diga homens ou mulheres."]],
  };

  it("teste-armadilha: cena de campo nao chama Brain e coleta valor", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaData, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "15 de março de 1995" },
      { humor: { raiva: 2, rancor: 3 } },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(true);
    expect(r.coletado).toEqual({ campo: "nascimento-jogador", valor: { dia: 15, mes: 3, ano: 1995 } });
    expect(r.humor).toEqual({ raiva: 0, rancor: 3 });
    expect(["Anotado.", "Registrado."].some((p) => r.fala.startsWith(p))).toBe(true);
    expect(r.bloqueado).toBeUndefined();
  });

  it("sensivel sem consentimento pula sem ler a resposta", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPref, rng: mulberry32(1) },
      { apelido: "D", mensagem: "homens" },
      { consentimentoSensivel: false, humor: { raiva: 1, rancor: 2 } },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(true);
    expect(r.fala).toBe("Pulei essa.");
    expect(r.coletado).toEqual({ campo: "preferencia", valor: null, motivo: "sem-consentimento" });
    expect(r.humor).toEqual({ raiva: 0, rancor: 2 });
    expect(JSON.stringify(r)).not.toContain("homens");
  });

  it("sensivel com consentimento le normalmente", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPref, rng: mulberry32(1) },
      { apelido: "D", mensagem: "homens" },
      { consentimentoSensivel: true },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(true);
    expect(r.coletado).toEqual({ campo: "preferencia", valor: "homens" });
  });

  it("entrada longa demais continua recusada antes de tudo em cena de campo", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn({ brain, scene: cenaData, hoje: HOJE }, { apelido: "D", mensagem: `${DEZ} onze` });
    expect(reply).not.toHaveBeenCalled();
    expect(r).toEqual({ avancou: false, fala: "Curto. Tenta de novo.", humor: { raiva: 0, rancor: 0 } });
  });

  it("falha de leitura sobe raiva mas NAO sobe rancor", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaData, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "banana" },
      { humor: { raiva: 0, rancor: 2 } },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(false);
    expect(r.humor).toEqual({ raiva: 1, rancor: 2 });
    expect("coletado" in r).toBe(false);
  });

  it("portao de idade: menor de 16 bloqueia, nao guarda data e nao chama Brain", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaData, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "10/05/2012" },
      { humor: { raiva: 1, rancor: 2 } },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r.avancou).toBe(false);
    expect(r.bloqueado).toBe(true);
    expect(r.fala).toBe("Novo demais.");
    expect(r.coletado).toEqual({ campo: "nascimento-jogador", valor: null, motivo: "idade-minima" });
    expect(r.humor).toEqual({ raiva: 1, rancor: 2 });
    expect(JSON.stringify(r)).not.toContain("2012");
  });

  it("portao de idade: fronteira exata 16 hoje passa; 15 anos e 364 dias bloqueia", async () => {
    const { brain } = espiao();
    const passa = await handleTurn(
      { brain, scene: cenaData, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "29/11/2010" },
    );
    expect(passa.avancou).toBe(true);
    expect(passa.bloqueado).toBeUndefined();
    expect(passa.coletado).toEqual({ campo: "nascimento-jogador", valor: { dia: 29, mes: 11, ano: 2010 } });

    const bloqueia = await handleTurn(
      { brain, scene: cenaData, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "30/11/2010" },
    );
    expect(bloqueia.avancou).toBe(false);
    expect(bloqueia.bloqueado).toBe(true);
    expect(bloqueia.coletado).toEqual({ campo: "nascimento-jogador", valor: null, motivo: "idade-minima" });
  });

  it("cena data-completa sem idadeMinima nao checa idade", async () => {
    const { brain } = espiao();
    const cenaSemIdade = {
      ...cenaData,
      campo: { id: "outra-data", tipo: "data-completa" as const },
    };
    const r = await handleTurn(
      { brain, scene: cenaSemIdade, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "01/01/2020" },
    );
    expect(r.avancou).toBe(true);
    expect(r.bloqueado).toBeUndefined();
  });

  it("cena data-completa sem deps.hoje lanca Error", async () => {
    const { brain } = espiao();
    await expect(
      handleTurn({ brain, scene: cenaData }, { apelido: "D", mensagem: "15/03/1995" }),
    ).rejects.toThrow(/deps\.hoje/);
  });

  it("cena sem campo nao inclui coletado nem bloqueado", async () => {
    const { brain } = espiao();
    const r = await handleTurn({ brain, scene: cena }, { apelido: "D", mensagem: "gosto muito" });
    expect("coletado" in r).toBe(false);
    expect("bloqueado" in r).toBe(false);
  });

  it("recusa em campo opcional devolve coletado.motivo === 'recusou'", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPref, rng: mulberry32(1) },
      { apelido: "D", mensagem: "prefiro não dizer" },
      { consentimentoSensivel: true },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r).toEqual({
      avancou: true,
      fala: "Entendi.",
      humor: { raiva: 0, rancor: 0 },
      coletado: { campo: "preferencia", valor: null, motivo: "recusou" },
    });
  });

  it("'nao sei' em dia-mes devolve coletado.motivo === 'desconhecido'", async () => {
    const { brain, reply } = espiao();
    const cenaDiaMes = {
      id: "nascimento-pai",
      abertura: "Quando seu pai nasceu?",
      neutra: "Certo.",
      reacoes: {},
      campo: { id: "nascimento-pai", tipo: "dia-mes" as const },
      confirmacoes: ["Anotado."],
      repete: [["Diga dia e mes."]],
    };
    const r = await handleTurn(
      { brain, scene: cenaDiaMes, rng: mulberry32(1) },
      { apelido: "D", mensagem: "não sei" },
    );
    expect(reply).not.toHaveBeenCalled();
    expect(r).toEqual({
      avancou: true,
      fala: "Anotado.",
      humor: { raiva: 0, rancor: 0 },
      coletado: { campo: "nascimento-pai", valor: null, motivo: "desconhecido" },
    });
  });
});
