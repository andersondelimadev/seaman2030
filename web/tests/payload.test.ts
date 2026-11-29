import { describe, expect, it } from "vitest";
import { buildLlmPayload } from "../src/domain/payload";

const mk = (mensagem: string, fatos: string[] = [], apelido = "Dedé") => buildLlmPayload({ apelido, mensagem, fatos });

describe("envelope seguro para a LLM (ADR-0007)", () => {
  it("troca e-mail digitado por [removido], qualquer e-mail", () => {
    expect(mk("escreve para zé.silva+x@exemplo.com.br já").mensagem).toBe("escreve para [removido] já");
  });
  it("troca e-mail falado ('arroba' / 'ponto')", () => {
    expect(mk("meu email é pessoa arroba gmail ponto com").mensagem).toBe("meu email é [removido]");
  });
  it("troca links digitados e falados", () => {
    expect(mk("veja https://exemplo.com/a?b=1 ok").mensagem).toBe("veja [removido] ok");
    expect(mk("veja www.exemplo.org agora").mensagem).toBe("veja [removido] agora");
    expect(mk("entra em site ponto com").mensagem).toBe("entra em [removido]");
  });
  it("NÃO mexe no nome que o jogador diz (decisão do item 1)", () => {
    expect(mk("meu nome é Anderson Lima").mensagem).toBe("meu nome é Anderson Lima");
    expect(mk("Lição de casa").mensagem).toBe("Lição de casa");
  });
  it("limpa o apelido também", () => {
    expect(mk("oi", [], "x@y.com").apelido).toBe("[removido]");
  });
  it("descarta fato que contenha e-mail ou link", () => {
    expect(mk("oi", ["escreveu a@b.com", "gosta de café", "site www.x.com"]).fatos).toEqual(["gosta de café"]);
  });
  it("limita a 5 fatos", () => {
    expect(mk("oi", Array.from({ length: 9 }, (_, i) => `fato ${i}`)).fatos).toHaveLength(5);
  });
  it("o envelope só tem 3 campos", () => {
    expect(Object.keys(mk("oi")).sort()).toEqual(["apelido", "fatos", "mensagem"]);
  });
});
