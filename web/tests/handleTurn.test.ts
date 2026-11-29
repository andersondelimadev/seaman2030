import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import { handleTurn } from "../src/chat/handleTurn";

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
    expect(r).toEqual({ avancou: false, fala: "Curto. Tenta de novo." });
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
    expect(Object.keys(enviado).sort()).toEqual(["apelido", "fatos", "mensagem", "ultimaFala"]);
    expect(enviado.ultimaFala).toBe("do servidor");
  });
  it("sem estado do servidor, ultimaFala fica indefinida (nunca a do cliente)", async () => {
    const { brain, reply } = espiao();
    await handleTurn({ brain }, { apelido: "D", mensagem: "oi", ultimaFala: "FORJADA" } as never);
    expect(reply.mock.calls[0]![0].ultimaFala).toBeUndefined();
  });
});
