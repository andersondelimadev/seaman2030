import { readFileSync } from "node:fs";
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
    expect(t4.json.cena).toBe("preferencia");

    const t5 = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s1",
      apelido: "Anderson",
      mensagem: "homens",
      consentimentoSensivel: true,
    });
    expect(t5.json.avancou).toBe(true);
    expect(t5.json.cena).toBe("exemplo-trabalho");
    expect(t5.json.fim).toBe(false);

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

  it("preferencia sem consentimento e pulada", async () => {
    const app = criarApp({ hoje: () => HOJE_TESTE, rng: mulberry32(1) });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "15/03/1995" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não sei" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não sei" });
    await reqJson(app.handler, "POST", "/turn", { sessao: "s", apelido: "A", mensagem: "não" });

    const pref = await reqJson(app.handler, "POST", "/turn", {
      sessao: "s",
      apelido: "A",
      mensagem: "homens",
      consentimentoSensivel: false,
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
    await reqJson(app.handler, "POST", "/turn", { sessao: "priv", apelido: "A", mensagem: "ambos", consentimentoSensivel: true });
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
    const c = await reqJson(app.handler, "POST", "/turn", { sessao: "sens", apelido: "A", mensagem: "sim" });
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
});
