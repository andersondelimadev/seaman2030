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

const LIMITE_SESSAO = 80;
const LIMITE_APELIDO = 40;

type ResultadoTurno = Awaited<ReturnType<typeof handleTurn>>;
type EntradaTurno = { sessaoId: string; apelido: string; mensagem: string };
type LeituraJson = { falhou: true } | { falhou: false; body: Record<string, unknown> };

function sessaoValida(sessaoId: string): boolean {
  return sessaoId !== "" && sessaoId.length <= LIMITE_SESSAO;
}

function sessaoDoBody(body: Record<string, unknown>): string {
  return typeof body.sessao === "string" ? body.sessao.trim() : "";
}

async function lerJson(req: IncomingMessage, res: ServerResponse): Promise<LeituraJson> {
  try {
    return { falhou: false, body: JSON.parse(await lerBody(req)) as Record<string, unknown> };
  } catch {
    responderJson(res, 400, { erro: "JSON invalido" });
    return { falhou: true };
  }
}

function validarTurno(body: Record<string, unknown>): EntradaTurno | { erro: string } {
  const sessaoId = sessaoDoBody(body);
  const apelido = typeof body.apelido === "string" ? body.apelido.trim() : "";
  const mensagem = body.mensagem;
  if (!sessaoValida(sessaoId)) return { erro: "sessao invalida" };
  if (typeof body.apelido !== "string" || Array.from(apelido).length > LIMITE_APELIDO) {
    return { erro: "apelido invalido (max 40 caracteres)" };
  }
  if (typeof mensagem !== "string") return { erro: "mensagem deve ser texto" };
  return { sessaoId, apelido, mensagem };
}

function corpoAbertura(st: SessaoEstado): Record<string, unknown> {
  if (st.bloqueado) {
    return {
      cena: ROTEIRO[st.indice]?.id ?? null,
      abertura: st.falaBloqueio ?? "",
      fim: false,
      bloqueado: true,
      sensivel: false,
      humor: st.humor,
    };
  }
  const cena = ROTEIRO[st.indice];
  if (!cena) {
    return { cena: null, abertura: FALA_FIM, fim: true, bloqueado: false, sensivel: false, humor: st.humor };
  }
  return {
    cena: cena.id,
    abertura: cena.abertura,
    fim: false,
    bloqueado: false,
    sensivel: Boolean(cena.campo?.sensivel),
    consentimentoSensivel: st.consentimentoSensivel,
    humor: st.humor,
  };
}

/** Sessao bloqueada ou roteiro terminado: nao ha turno a executar. */
function resolverCena(st: SessaoEstado): { cena: Scene } | { parada: Record<string, unknown> } {
  if (st.bloqueado) {
    return {
      parada: {
        fala: st.falaBloqueio ?? "",
        humor: st.humor,
        avancou: false,
        bloqueado: true,
        cena: ROTEIRO[st.indice]?.id ?? null,
        fim: false,
      },
    };
  }
  const cena = ROTEIRO[st.indice];
  if (!cena) {
    return {
      parada: { fala: FALA_FIM, humor: st.humor, avancou: false, bloqueado: false, cena: null, fim: true },
    };
  }
  return { cena };
}

function registrarColeta(st: SessaoEstado, coletado: Coletado | undefined): void {
  if (coletado && (coletado.valor !== null || coletado.motivo)) {
    st.ficha[coletado.campo] = coletado;
  }
}

function aplicarResultado(st: SessaoEstado, result: ResultadoTurno): void {
  st.humor = result.humor;
  st.ultimaFala = result.fala;
  if (result.famosoUsado) st.famososUsados.push(result.famosoUsado);
  if (result.bloqueado) {
    st.bloqueado = true;
    st.falaBloqueio = result.fala;
  } else if (result.avancou) {
    registrarColeta(st, result.coletado);
    st.indice = proximaCena(ROTEIRO, st.indice + 1, st.ficha);
  }
}

function corpoTurno(st: SessaoEstado, result: ResultadoTurno): Record<string, unknown> {
  const fim = st.indice >= ROTEIRO.length;
  const proxCena = ROTEIRO[st.indice];
  return {
    fala: result.fala,
    humor: st.humor,
    avancou: result.avancou,
    bloqueado: Boolean(result.bloqueado),
    cena: fim ? null : (proxCena?.id ?? null),
    sensivel: fim || result.bloqueado ? false : Boolean(proxCena?.campo?.sensivel),
    fim,
  };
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

  type Ctx = { req: IncomingMessage; res: ServerResponse; url: URL };

  async function rotaRaiz({ res }: Ctx): Promise<void> {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(lerHtml());
  }

  async function rotaAbertura({ res, url }: Ctx): Promise<void> {
    const sessaoId = url.searchParams.get("sessao")?.trim() ?? "";
    if (!sessaoValida(sessaoId)) {
      responderJson(res, 400, { erro: "sessao invalida" });
      return;
    }
    responderJson(res, 200, corpoAbertura(obterOuCriar(sessaoId)));
  }

  async function rotaConsentimento({ req, res }: Ctx): Promise<void> {
    const leitura = await lerJson(req, res);
    if (leitura.falhou) return;
    const body = leitura.body;
    const sessaoId = sessaoDoBody(body);
    if (!sessaoValida(sessaoId)) {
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
  }

  async function rotaReset({ req, res }: Ctx): Promise<void> {
    const leitura = await lerJson(req, res);
    if (leitura.falhou) return;
    const sessaoId = sessaoDoBody(leitura.body);
    if (!sessaoValida(sessaoId)) {
      responderJson(res, 400, { erro: "sessao invalida" });
      return;
    }
    sessoes.delete(sessaoId);
    responderJson(res, 200, { ok: true });
  }

  async function executarTurno(st: SessaoEstado, cena: Scene, entrada: EntradaTurno): Promise<ResultadoTurno> {
    return handleTurn(
      {
        brain: criarBrain(cena, rng),
        scene: cena,
        rng,
        hoje: obterHoje(),
        tabelaFamosos: famososJson,
      },
      { apelido: entrada.apelido || "Jogador", mensagem: entrada.mensagem },
      {
        ultimaFala: st.ultimaFala,
        fatos: st.fatos,
        humor: st.humor,
        consentimentoSensivel: st.consentimentoSensivel,
        famososUsados: st.famososUsados,
        ficha: st.ficha,
      },
    );
  }

  async function rotaTurn({ req, res }: Ctx): Promise<void> {
    const leitura = await lerJson(req, res);
    if (leitura.falhou) return;
    const entrada = validarTurno(leitura.body);
    if ("erro" in entrada) {
      responderJson(res, 400, { erro: entrada.erro });
      return;
    }
    const st = obterOuCriar(entrada.sessaoId);
    const alvo = resolverCena(st);
    if ("parada" in alvo) {
      responderJson(res, 200, alvo.parada);
      return;
    }
    const result = await executarTurno(st, alvo.cena, entrada);
    aplicarResultado(st, result);
    responderJson(res, 200, corpoTurno(st, result));
  }

  const rotas = new Map<string, (ctx: Ctx) => Promise<void>>([
    ["GET /", rotaRaiz],
    ["GET /abertura", rotaAbertura],
    ["POST /consentimento", rotaConsentimento],
    ["POST /reset", rotaReset],
    ["POST /turn", rotaTurn],
  ]);

  async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const url = new URL(req.url ?? "/", "http://127.0.0.1:3030");
      const rota = rotas.get(`${req.method} ${url.pathname}`);
      if (!rota) {
        responderJson(res, 404, { erro: "nao encontrado" });
        return;
      }
      await rota({ req, res, url });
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
