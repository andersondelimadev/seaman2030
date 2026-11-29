import { describe, expect, it, vi } from "vitest";
import type { Brain } from "../src/brain/brain";
import { handleTurn } from "../src/chat/handleTurn";

function brainEspiao() {
  const reply = vi.fn(async () => ({ fala: "ok", origem: "roteiro" as const }));
  const brain: Brain = { reply };
  return { brain, reply };
}

describe("entrada curta antes do Brain (ADR-0009, teste 6)", () => {
  it("11 palavras: recusa, não avança e o Brain NÃO é chamado", async () => {
    const { brain, reply } = brainEspiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: "um dois tres quatro cinco seis sete oito nove dez onze" });
    expect(r).toEqual({ avancou: false, fala: "Curto. Tenta de novo." });
    expect(reply).not.toHaveBeenCalled();
  });
  it("10 palavras: avança e chama o Brain uma vez", async () => {
    const { brain, reply } = brainEspiao();
    const r = await handleTurn({ brain }, { apelido: "D", mensagem: "um dois tres quatro cinco seis sete oito nove dez" });
    expect(r.avancou).toBe(true);
    expect(reply).toHaveBeenCalledTimes(1);
  });
});
