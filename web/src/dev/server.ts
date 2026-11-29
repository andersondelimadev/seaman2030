// Prototipo local descartavel (ADR-0017): sem login, sem banco, sem LLM.
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Brain } from "../brain/brain";
import { FallbackBrain } from "../brain/fallback";
import { dia1Cadastro } from "../brain/scenes/dia1-cadastro";
import { exemploTrabalho } from "../brain/scenes/exemplo-trabalho";
import { ScriptedBrain } from "../brain/scripted";
import { handleTurn } from "../chat/handleTurn";
import famososJson from "../data/famosos.json";
import type { Coletado } from "../domain/campos";
import type { Hoje } from "../domain/data";
import { HUMOR_INICIAL, type Humor } from "../domain/humor";
import type { Rng } from "../domain/rng";
import { proximaCena, validarRoteiro, type Scene } from "../domain/scene";

const ROTEIRO: readonly Scene[] = [...dia1Cadastro, exemploTrabalho];
const FALA_FIM = exemploTrabalho.neutra;

type SessaoEstado = {
  indice: number;
  humor: Humor;
  ultimaFala?: string;
  fatos: string[];
  ficha: Record<string, Coletado>;
  famososUsados: string[];
  consentimentoSensivel: boolean;
  bloqueado: boolean;
  falaBloqueio?: string;
};

export type AppOpcoes = {
  hoje?: () => Hoje;
  rng?: Rng;
  criarBrain?: (scene: Scene, rng: Rng) => Brain;
};

function hojeDoServidor(): Hoje {
  const agora = new Date();
  return {
    ano: agora.getFullYear(),
    mes: agora.getMonth() + 1,
    dia: agora.getDate(),
  };
}

function brainPadrao(scene: Scene, rng: Rng): Brain {
  const scripted = new ScriptedBrain(scene, rng);
  return new FallbackBrain(scripted, scripted);
}

function estadoInicial(): SessaoEstado {
  return {
    indice: 0,
    humor: { ...HUMOR_INICIAL },
    fatos: [],
    ficha: {},
    famososUsados: [],
    consentimentoSensivel: false,
    bloqueado: false,
  };
}

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(dados));
}

async function lerBody(req: IncomingMessage): Promise<string> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer);
    total += buf.length;
    if (total > 16 * 1024) throw new Error("corpo muito grande");
    partes.push(buf);
  }
  return Buffer.concat(partes).toString("utf8");
}

function lerHtml(): string {
  const dir = dirname(fileURLToPath(import.meta.url));
  return readFileSync(join(dir, "index.html"), "utf8");
}

export function criarApp(opcoes: AppOpcoes = {}) {
  validarRoteiro(ROTEIRO);
  const sessoes = new Map<string, SessaoEstado>();
  const obterHoje = opcoes.hoje ?? hojeDoServidor;
  const rng: Rng = opcoes.rng ?? (() => Math.random());
  const criarBrain = opcoes.criarBrain ?? brainPadrao;

  function obterOuCriar(id: string): SessaoEstado {
    let st = sessoes.get(id);
    if (!st) {
      st = estadoInicial();
      sessoes.set(id, st);
    }
    return st;
  }

  async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const urlObj = new URL(req.url ?? "/", "http://127.0.0.1:3030");
      const path = urlObj.pathname;

      if (req.method === "GET" && path === "/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(lerHtml());
        return;
      }

      if (req.method === "GET" && path === "/abertura") {
        const sessaoId = urlObj.searchParams.get("sessao")?.trim() ?? "";
        if (!sessaoId || sessaoId.length > 80) {
          responderJson(res, 400, { erro: "sessao invalida" });
          return;
        }
        const st = obterOuCriar(sessaoId);
        if (st.bloqueado) {
          const cena = ROTEIRO[st.indice]?.id ?? null;
          responderJson(res, 200, {
            cena,
            abertura: st.falaBloqueio ?? "",
            fim: false,
            bloqueado: true,
            sensivel: false,
            humor: st.humor,
          });
          return;
        }
        const cena = ROTEIRO[st.indice];
        if (!cena) {
          responderJson(res, 200, {
            cena: null,
            abertura: FALA_FIM,
            fim: true,
            bloqueado: false,
            sensivel: false,
            humor: st.humor,
          });
          return;
        }
        responderJson(res, 200, {
          cena: cena.id,
          abertura: cena.abertura,
          fim: false,
          bloqueado: false,
          sensivel: Boolean(cena.campo?.sensivel),
          consentimentoSensivel: st.consentimentoSensivel,
          humor: st.humor,
        });
        return;
      }

      if (req.method === "POST" && path === "/consentimento") {
        let body: Record<string, unknown>;
        try {
          body = JSON.parse(await lerBody(req)) as Record<string, unknown>;
        } catch {
          responderJson(res, 400, { erro: "JSON invalido" });
          return;
        }
        const sessaoId = typeof body.sessao === "string" ? body.sessao.trim() : "";
        if (!sessaoId || sessaoId.length > 80) {
          responderJson(res, 400, { erro: "sessao invalida" });
          return;
        }
        if (typeof body.consentimentoSensivel !== "boolean") {
          responderJson(res, 400, { erro: "consentimentoSensivel deve ser booleano" });
          return;
        }
        const st = obterOuCriar(sessaoId);
        st.consentimentoSensivel = body.consentimentoSensivel;
        responderJson(res, 200, { ok: true, consentimentoSensivel: st.consentimentoSensivel });
        return;
      }

      if (req.method === "POST" && path === "/reset") {
        let body: Record<string, unknown>;
        try {
          body = JSON.parse(await lerBody(req)) as Record<string, unknown>;
        } catch {
          responderJson(res, 400, { erro: "JSON invalido" });
          return;
        }
        const sessaoId = typeof body.sessao === "string" ? body.sessao.trim() : "";
        if (!sessaoId || sessaoId.length > 80) {
          responderJson(res, 400, { erro: "sessao invalida" });
          return;
        }
        sessoes.delete(sessaoId);
        responderJson(res, 200, { ok: true });
        return;
      }

      if (req.method === "POST" && path === "/turn") {
        let body: Record<string, unknown>;
        try {
          body = JSON.parse(await lerBody(req)) as Record<string, unknown>;
        } catch {
          responderJson(res, 400, { erro: "JSON invalido" });
          return;
        }

        const sessaoId = typeof body.sessao === "string" ? body.sessao.trim() : "";
        const apelido = typeof body.apelido === "string" ? body.apelido.trim() : "";
        const mensagem = body.mensagem;

        if (!sessaoId || sessaoId.length > 80) {
          responderJson(res, 400, { erro: "sessao invalida" });
          return;
        }
        if (typeof body.apelido !== "string" || Array.from(apelido).length > 40) {
          responderJson(res, 400, { erro: "apelido invalido (max 40 caracteres)" });
          return;
        }
        if (typeof mensagem !== "string") {
          responderJson(res, 400, { erro: "mensagem deve ser texto" });
          return;
        }

        const st = obterOuCriar(sessaoId);
        if (st.bloqueado) {
          responderJson(res, 200, {
            fala: st.falaBloqueio ?? "",
            humor: st.humor,
            avancou: false,
            bloqueado: true,
            cena: ROTEIRO[st.indice]?.id ?? null,
            fim: false,
          });
          return;
        }

        const cenaAtual = ROTEIRO[st.indice];
        if (!cenaAtual) {
          responderJson(res, 200, {
            fala: FALA_FIM,
            humor: st.humor,
            avancou: false,
            bloqueado: false,
            cena: null,
            fim: true,
          });
          return;
        }

        const result = await handleTurn(
          {
            brain: criarBrain(cenaAtual, rng),
            scene: cenaAtual,
            rng,
            hoje: obterHoje(),
            tabelaFamosos: famososJson,
          },
          { apelido: apelido || "Jogador", mensagem },
          {
            ultimaFala: st.ultimaFala,
            fatos: st.fatos,
            humor: st.humor,
            consentimentoSensivel: st.consentimentoSensivel,
            famososUsados: st.famososUsados,
            ficha: st.ficha,
          },
        );

        st.humor = result.humor;
        st.ultimaFala = result.fala;
        if (result.famosoUsado) st.famososUsados.push(result.famosoUsado);

        if (result.bloqueado) {
          st.bloqueado = true;
          st.falaBloqueio = result.fala;
        } else if (result.avancou) {
          if (result.coletado && (result.coletado.valor !== null || result.coletado.motivo)) {
            st.ficha[result.coletado.campo] = result.coletado;
          }
          st.indice = proximaCena(ROTEIRO, st.indice + 1, st.ficha);
        }

        const fim = st.indice >= ROTEIRO.length;
        const proxCena = ROTEIRO[st.indice];
        responderJson(res, 200, {
          fala: result.fala,
          humor: st.humor,
          avancou: result.avancou,
          bloqueado: Boolean(result.bloqueado),
          cena: fim ? null : (proxCena?.id ?? null),
          sensivel: fim || result.bloqueado ? false : Boolean(proxCena?.campo?.sensivel),
          fim,
        });
        return;
      }

      responderJson(res, 404, { erro: "nao encontrado" });
    } catch (err) {
      console.error("Erro no servidor dev:", err);
      responderJson(res, 500, { erro: "erro interno" });
    }
  }

  return {
    handler,
    obterFicha(sessaoId: string) {
      return { ...(sessoes.get(sessaoId)?.ficha ?? {}) };
    },
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const app = criarApp();
  const server = createServer((req, res) => {
    void app.handler(req, res);
  });
  server.listen(3030, "127.0.0.1", () => {
    console.log("Prototipo local em http://127.0.0.1:3030");
  });
}
