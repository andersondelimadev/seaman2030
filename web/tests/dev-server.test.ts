import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { ScriptedBrain } from "../src/brain/scripted";
import { criarApp } from "../src/dev/server";
import { mulberry32 } from "../src/domain/rng";

const HOJE_TESTE = { ano: 2026, mes: 11, dia: 29 };

async function reqJson(
  handler: (req: never, res: never) => Promise<void>,
  method: string,
  url: string,
  body?: unknown,
): Promise<{ status: number; json: Record<string, unknown> }> {
  const payload = body !== undefined ? JSON.stringify(body) : "";
  const chunks = payload ? [Buffer.from(payload)] : [];
  const req = {
    method,
    url,
    async *[Symbol.asyncIterator]() {
      for (const c of chunks) yield c;
    },
  };
  let status = 200;
  let text = "";
  const res = {
    writeHead(s: number) {
      status = s;
    },
    end(chunk?: string | Buffer) {
      if (chunk) text += chunk.toString();
    },
  };
  await handler(req as never, res as never);
  return { status, json: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
}

describe("servidor dev descartavel (ADR-0017)", () => {
  it("fluxo feliz das 5 cenas de cadastro ate exemplo-trabalho e fim", async () => {
    const chamadasBrain: BrainInput[] = [];
    const app = criarApp({
      hoje: () => HOJE_TESTE,
      rng: mulberry32(1),
      criarBrain: (scene, rng) => {
        const real = new ScriptedBrain(scene, rng);
        const spy: Brain = {
          async reply(input) {
            chamadasBrain.push(input);
            return real.reply(input);
          },
        };
        return spy;
      },
    });

    const a1 = await reqJson(app.handler, "GET", "/abertura?sessao=s1");
    expect(a1.json.cena).toBe("nascimento-jogador");

    const t1 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "15 de marco de 1995",
    });
    expect(t1.status).toBe(200);
    expect(t1.json.avancou).toBe(true);
    expect(t1.json.cena).toBe("nascimento-pai");

    const t2 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "10/04/1965",
    });
    expect(t2.json.avancou).toBe(true);
    expect(t2.json.cena).toBe("nascimento-mae");

    const t3 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "não sei",
    });
    expect(t3.json.avancou).toBe(true);
    expect(t3.json.cena).toBe("conjuge");

    const t4 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "não sou solteiro",
    });
    expect(t4.json.avancou).toBe(true);
    expect(t4.json.cena).toBe("nascimento-conjuge");

    const t4b = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "20/08",
    });
    expect(t4b.json.avancou).toBe(true);
    expect(t4b.json.cena).toBe("preferencia");

    const t5 = await reqJson(app.handler, "POST", "/consentimento", {
      sessao: "s1",
      consentimentoSensivel: true,
    });
    expect(t5.status).toBe(200);

    const t5Turn = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "homens",
    });
    expect(t5Turn.json.avancou).toBe(true);
    expect(t5Turn.json.cena).toBe("exemplo-trabalho");
    expect(t5Turn.json.fim).toBe(false);

    // Ate aqui Brain nao foi chamado nenhuma vez
    expect(chamadasBrain).toHaveLength(0);

    // Cena exemplo-trabalho (agora chama ScriptedBrain)
    const t6 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "gosto muito",
    });
    expect(t6.json.avancou).toBe(true);
    expect(t6.json.fim).toBe(true);
    expect(chamadasBrain).toHaveLength(1);
    expect(JSON.stringify(chamadasBrain)).not.toContain("1995");
    expect(JSON.stringify(chamadasBrain)).not.toContain("homens");
  });

  it("menor de 16 bloqueia, trava a sessao e nao guarda a data", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    const r = await reqJson(app.handler, "POST", "/turn", {
      sessao: "menor",
      apelido: "Jovem",
      mensagem: "10/05/2015",
    });
    expect(r.json.avancou).toBe(false);
    expect(r.json.bloqueado).toBe(true);
    expect(JSON.stringify(r.json)).not.toContain("2015");
    expect(app.obterFicha("menor")).toEqual({});

    // Sessao continua travada mesmo tentando outra resposta
    const depois = await reqJson(app.handler, "POST", "/turn", {
      sessao: "menor",
      apelido: "Jovem",
      mensagem: "15/03/1990",
    });
    expect(depois.json.bloqueado).toBe(true);
    expect(depois.json.avancou).toBe(false);
  });

  it("preferencia sem consentimento e pulada mesmo com consentimento forjado no /turn (T11)", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "15/03/1995" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não sei" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não sei" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não" });

    const pref = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s",
      apelido: "A",
      mensagem: "homens",
      consentimentoSensivel: true,
    });
    expect(pref.json.avancou).toBe(true);
    expect(pref.json.cena).toBe("exemplo-trabalho");
    expect(app.obterFicha("s").preferencia).toEqual({
      campo: "preferencia",
      valor: null,
      motivo: "sem-consentimento",
    });
  });

  it("11 palavras nao avanca e nao muda o humor", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    const r = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s11",
      apelido: "A",
      mensagem: "um dois tres quatro cinco seis sete oito nove dez onze",
    });
    expect(r.json.avancou).toBe(false);
    expect(r.json.humor).toEqual({ raiva: 0, rancor: 0 });
    expect(r.json.cena).toBe("nascimento-jogador");
  });

  it("sessoes isoladas e reset limpa estado", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    await reqJson(app.handler, "POST", "/turn", { sessao: "A", apelido: "A", mensagem: "15/03/1995" });
    const abA = await reqJson(app.handler, "GET", "/abertura?sessao=A");
    const abB = await reqJson(app.handler, "GET", "/abertura?sessao=B");
    expect(abA.json.cena).toBe("nascimento-pai");
    expect(abB.json.cena).toBe("nascimento-jogador");

    await reqJson(app.handler, "POST", "/reset", { sessao: "A" });
    const abA2 = await reqJson(app.handler, "GET", "/abertura?sessao=A");
    expect(abA2.json.cena).toBe("nascimento-jogador");
  });

  it("Brain nunca recebe ficha nem e-mail", async () => {
    const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
    const app = criarApp({
      hoje: () => HOJE_TESTE,
      rng: mulberry32(1),
      criarBrain: () => ({ reply }),
    });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "15/03/1995" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "01/02" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "03/04" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "sim" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "25/09" });
    await reqJson(app.handler, "POST", "/consentimento", { sessao: "priv", consentimentoSensivel: true });
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "ambos" });
    await reqJson(app.handler, "POST", "/turn", {
      sessao: "priv",
      apelido: "teste@exemplo.com",
      mensagem: "gosto muito email@exemplo.com",
    });

    expect(reply).toHaveBeenCalledTimes(1);
    const enviado = JSON.stringify(reply.mock.calls[0]);
    expect(enviado).not.toContain("1995");
    expect(enviado).not.toContain("ambos");
    expect(enviado).not.toContain("exemplo.com");
  });

  it("hoje padrao usa data atual do servidor (nao ano 2000 fixo)", async () => {
    const app = criarApp({ rng: mulberry32(1) });
    const r = await reqJson(app.handler, "POST", "/turn", {
      sessao: "hoje-real",
      apelido: "A",
      mensagem: "01/01/2005",
    });
    expect(r.json.avancou).toBe(true);
    expect(r.json.bloqueado).toBe(false);
  });

  it("sessao simulada com humor subindo (raiva em erro de leitura e humor em exemplo-trabalho)", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    const e1 = await reqJson(app.handler, "POST", "/turn", { sessao: "sim", apelido: "A", mensagem: "banana" });
    expect(e1.json.humor).toEqual({ raiva: 1, rancor: 0 });
    const e2 = await reqJson(app.handler, "POST", "/turn", { sessao: "sim", apelido: "A", mensagem: "abacaxi" });
    expect(e2.json.humor).toEqual({ raiva: 2, rancor: 0 });
  });

  it("abertura e turn sinalizam cena sensivel para a UI controlar o microfone", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    await reqJson(app.handler, "POST", "/turn", { sessao: "sens", apelido: "A", mensagem: "15/03/1995" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "sens", apelido: "A", mensagem: "nao sei" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "sens", apelido: "A", mensagem: "nao sei" });
    const c = await reqJson(app.handler, "POST", "/turn", { sessao: "sens", apelido: "A", mensagem: "nao" });
    expect(c.json.cena).toBe("preferencia");
    expect(c.json.sensivel).toBe(true);

    const ab = await reqJson(app.handler, "GET", "/abertura?sessao=sens");
    expect(ab.json.cena).toBe("preferencia");
    expect(ab.json.sensivel).toBe(true);
  });

  it("nao grava ficha em disco nem registra mensagem do jogador em log", async () => {
    const codigo = readFileSync(new URL("../src/dev/server.ts", import.meta.url), "utf8");
    expect(codigo).not.toMatch(/\b(writeFileSync|writeFile|appendFileSync|appendFile)\b/);

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
      await reqJson(app.handler, "POST", "/turn", {
        sessao: "log-test",
        apelido: "A",
        mensagem: "MENSAGEM_SECRETA_JOGADOR",
      });
      const logs = [...logSpy.mock.calls, ...infoSpy.mock.calls].flat().join(" ");
      expect(logs).not.toContain("MENSAGEM_SECRETA_JOGADOR");
    } finally {
      logSpy.mockRestore();
      infoSpy.mockRestore();
    }
  });

  it("/consentimento valida tipo booleano e sessao, isola sessoes e zera no /reset (T14)", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });

    // valor nao booleano -> 400
    for (const invalido of ["sim", 1, null, undefined]) {
      const r = await reqJson(app.handler, "POST", "/consentimento", {
        sessao: "c1",
        consentimentoSensivel: invalido,
      });
      expect(r.status).toBe(400);
    }

    // sessao vazia ou > 80 chars -> 400
    for (const sessaoRuim of ["", "   ", "a".repeat(81)]) {
      const r = await reqJson(app.handler, "POST", "/consentimento", {
        sessao: sessaoRuim,
        consentimentoSensivel: true,
      });
      expect(r.status).toBe(400);
    }

    // consentimento numa sessao NAO vale em outra
    const ok = await reqJson(app.handler, "POST", "/consentimento", {
      sessao: "c-sim",
      consentimentoSensivel: true,
    });
    expect(ok.status).toBe(200);
    const abSim = await reqJson(app.handler, "GET", "/abertura?sessao=c-sim");
    const abNao = await reqJson(app.handler, "GET", "/abertura?sessao=c-nao");
    expect(abSim.json.consentimentoSensivel).toBe(true);
    expect(abNao.json.consentimentoSensivel).toBe(false);

    // /reset zera o consentimento
    await reqJson(app.handler, "POST", "/reset", { sessao: "c-sim" });
    const abReset = await reqJson(app.handler, "GET", "/abertura?sessao=c-sim");
    expect(abReset.json.consentimentoSensivel).toBe(false);
  });

  it("index.html avisa sobre servico externo e aborta SpeechRecognition em cena sensivel sem consentimento", async () => {
    const html = readFileSync(new URL("../src/dev/index.html", import.meta.url), "utf8");
    expect(html).toMatch(/servi[cç]o externo/i);

    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(scriptMatch).not.toBeNull();
    const script = scriptMatch![1]!;

    const makeEl = (id: string) => {
      const listeners: Record<string, Array<(e?: unknown) => void>> = {};
      return {
        id,
        value: id === "apelido" ? "D" : "",
        checked: false,
        disabled: false,
        textContent: "",
        innerHTML: "",
        scrollTop: 0,
        scrollHeight: 0,
        style: {} as Record<string, string>,
        className: "",
        appendChild() {},
        addEventListener(ev: string, fn: (e?: unknown) => void) {
          listeners[ev] ??= [];
          listeners[ev]!.push(fn);
        },
        trigger(ev: string, payload?: unknown) {
          for (const fn of listeners[ev] ?? []) fn(payload);
        },
      };
    };

    const els: Record<string, ReturnType<typeof makeEl>> = {
      chat: makeEl("chat"),
      msg: makeEl("msg"),
      apelido: makeEl("apelido"),
      consent: makeEl("consent"),
      erro: makeEl("erro"),
      avisoSensivel: makeEl("avisoSensivel"),
      cenaId: makeEl("cenaId"),
      raiva: makeEl("raiva"),
      rancor: makeEl("rancor"),
      tom: makeEl("tom"),
      btnEnviar: makeEl("btnEnviar"),
      btnMic: makeEl("btnMic"),
      btnReset: makeEl("btnReset"),
      form: makeEl("form"),
    };

    const abortSpy = vi.fn();
    const startSpy = vi.fn();
    class MockSpeechRecognition {
      lang = "";
      interimResults = false;
      start = startSpy;
      abort = abortSpy;
    }

    let proximaCenaSensivel = false;
    const fetchMock = vi.fn(async (url: string) => {
      if (url.startsWith("/abertura")) {
        return {
          ok: true,
          json: async () => ({
            cena: proximaCenaSensivel ? "preferencia" : "conjuge",
            abertura: "Pergunta?",
            fim: false,
            bloqueado: false,
            sensivel: proximaCenaSensivel,
            humor: { raiva: 0, rancor: 0 },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          fala: "Certo.",
          humor: { raiva: 0, rancor: 0 },
          avancou: true,
          bloqueado: false,
          cena: "preferencia",
          sensivel: true,
          fim: false,
        }),
      };
    });

    const ctx = vm.createContext({
      document: {
        getElementById: (id: string) => els[id] ?? makeEl(id),
        createElement: () => makeEl("div"),
      },
      window: {
        SpeechRecognition: MockSpeechRecognition,
      },
      sessionStorage: {
        getItem: () => "sessao-teste",
        setItem: () => {},
      },
      fetch: fetchMock,
      encodeURIComponent,
      Math,
    });
    (ctx as Record<string, unknown>).window = {
      ...(ctx.window as object),
      SpeechRecognition: MockSpeechRecognition,
    };

    vm.runInContext(script, ctx);
    await new Promise((r) => setTimeout(r, 10));

    // 1) Inicia mic em cena nao sensivel e entra em cena sensivel sem consentimento -> aborta
    els.btnMic!.trigger("click");
    expect(startSpy).toHaveBeenCalledTimes(1);
    proximaCenaSensivel = true;
    els.msg!.value = "sim";
    els.form!.trigger("submit", { preventDefault() {} });
    await new Promise((r) => setTimeout(r, 10));
    expect(abortSpy).toHaveBeenCalledTimes(1);
    expect(els.btnMic!.disabled).toBe(true);

    // 2) Marca consentimento, inicia mic na cena sensivel e depois desmarca -> aborta
    els.consent!.checked = true;
    els.consent!.trigger("change");
    expect(els.btnMic!.disabled).toBe(false);
    els.btnMic!.trigger("click");
    expect(startSpy).toHaveBeenCalledTimes(2);
    els.consent!.checked = false;
    els.consent!.trigger("change");
    expect(abortSpy).toHaveBeenCalledTimes(2);
    expect(els.btnMic!.disabled).toBe(true);
  });
});
