// T25: oraculo do servidor dev. Roda a MESMA sequencia aleatoria de requisicoes no servidor antigo
// (copia congelada) e no atual e exige respostas identicas (status, cabecalhos e corpo).
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { criarApp as criarAppNovo } from "../src/dev/server";
import { mulberry32 } from "../src/domain/rng";
import { criarApp as criarAppAntigo } from "./_oraculo/server-antigo";

const HOJE = { ano: 2026, mes: 11, dia: 29 };

type Op = { method: string; url: string; raw?: string };
type Resp = { status: number; headers: unknown; text: string };

async function chamar(
  handler: (req: never, res: never) => Promise<void>,
  op: Op,
): Promise<Resp> {
  const chunks = op.raw !== undefined && op.raw !== "" ? [Buffer.from(op.raw)] : [];
  const req = {
    method: op.method,
    url: op.url,
    async *[Symbol.asyncIterator]() {
      for (const c of chunks) yield c;
    },
  };
  let status = 200;
  let headers: unknown;
  let text = "";
  const res = {
    writeHead(s: number, h?: unknown) {
      status = s;
      headers = h;
    },
    end(chunk?: string | Buffer) {
      if (chunk) text += chunk.toString();
    },
  };
  await handler(req as never, res as never);
  return { status, headers, text };
}

const SESSOES = ["a", "b", "  c  ", "", "x".repeat(80), "x".repeat(81)];
const MENSAGENS = [
  "15 de marco de 1995", "12/05", "03/08", "sim", "nao", "homens", "mulheres", "os dois", "nenhum",
  "talvez", "prefiro nao", "nao sei", "asdf qwer", "", "a".repeat(121), "um dois tres quatro cinco seis sete oito nove dez onze",
];
const APELIDOS: unknown[] = ["Anderson", "", "  ", "z".repeat(40), "z".repeat(41), 5, null];

const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.constant<Op>({ method: "GET", url: "/" }),
  fc.constantFrom(...SESSOES).map<Op>((s) => ({ method: "GET", url: `/abertura?sessao=${encodeURIComponent(s)}` })),
  fc.constant<Op>({ method: "GET", url: "/abertura" }),
  fc.tuple(fc.constantFrom(...SESSOES), fc.constantFrom<unknown>(true, false, "sim", 1, undefined)).map<Op>(([sessao, c]) => ({
    method: "POST",
    url: "/consentimento",
    raw: JSON.stringify({ sessao, consentimentoSensivel: c }),
  })),
  fc.constantFrom(...SESSOES).map<Op>((sessao) => ({ method: "POST", url: "/reset", raw: JSON.stringify({ sessao }) })),
  fc
    .tuple(fc.constantFrom(...SESSOES), fc.constantFrom(...APELIDOS), fc.constantFrom<unknown>(...MENSAGENS, 7, null))
    .map<Op>(([sessao, apelido, mensagem]) => ({
      method: "POST",
      url: "/turn",
      raw: JSON.stringify({ sessao, apelido, mensagem }),
    })),
  fc.constantFrom("/turn", "/consentimento", "/reset").map<Op>((url) => ({ method: "POST", url, raw: "{nao-json" })),
  fc
    .tuple(fc.constantFrom("/turn", "/consentimento", "/reset"), fc.constantFrom("null", "5", "[]", "\"texto\"", "{}"))
    .map<Op>(([url, raw]) => ({ method: "POST", url, raw })),
  fc.constantFrom("/turn", "/consentimento", "/reset").map<Op>((url) => ({ method: "POST", url, raw: "x".repeat(16 * 1024 + 1) })),
  fc.constantFrom<Op>(
    { method: "GET", url: "/turn" },
    { method: "POST", url: "/abertura" },
    { method: "PUT", url: "/turn" },
    { method: "GET", url: "/inexistente" },
    { method: "GET", url: "/debug/estado" },
    { method: "POST", url: "/" },
  ),
);

describe("T25 oraculo: servidor dev novo == antigo", () => {
  it("propriedade: mesma resposta para qualquer sequencia de requisicoes (semente fixa)", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(opArb, { minLength: 1, maxLength: 25 }), async (ops) => {
        const antigo = criarAppAntigo({ hoje: () => HOJE, rng: mulberry32(7) });
        const novo = criarAppNovo({ hoje: () => HOJE, rng: mulberry32(7) });
        for (const op of ops) {
          const a = await chamar(antigo.handler, op);
          const n = await chamar(novo.handler, op);
          expect(n).toEqual(a);
        }
        expect(novo.obterFicha("a")).toEqual(antigo.obterFicha("a"));
        expect(novo.obterFicha("b")).toEqual(antigo.obterFicha("b"));
      }),
      { seed: 20251201, numRuns: 400 },
    );
  });

  it("fluxo completo ate o fim: respostas identicas", async () => {
    const antigo = criarAppAntigo({ hoje: () => HOJE, rng: mulberry32(3) });
    const novo = criarAppNovo({ hoje: () => HOJE, rng: mulberry32(3) });
    const falas = ["15 de marco de 1995", "12/05", "03/08", "sim", "20/10", "homens", "gosto", "nao gosto", "sim", "sim"];
    const ops: Op[] = [{ method: "GET", url: "/abertura?sessao=f" }];
    for (const mensagem of falas) {
      ops.push({ method: "POST", url: "/turn", raw: JSON.stringify({ sessao: "f", apelido: "Ana", mensagem }) });
      ops.push({ method: "GET", url: "/abertura?sessao=f" });
    }
    for (const op of ops) expect(await chamar(novo.handler, op)).toEqual(await chamar(antigo.handler, op));
  });
});
