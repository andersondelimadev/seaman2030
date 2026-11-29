import { describe, expect, it } from "vitest";
import { readAnswer } from "../src/domain/reader";

describe("leitura da resposta", () => {
  it("'descansado' NÃO é lido como negativo (bug do protótipo)", () => {
    expect(readAnswer("estou descansado")).toBe("vago");
  });
  it("'sistema' não gera falso positivo", () => {
    expect(readAnswer("trabalho com sistema")).toBe("vago");
  });
  it("negação vira discorda, mesmo com palavra positiva", () => {
    expect(readAnswer("não gosto")).toBe("discorda");
  });
  it("positivo simples vira concorda, com acento", () => {
    expect(readAnswer("Adoro!")).toBe("concorda");
  });
  it("pergunta de volta", () => {
    expect(readAnswer("e você?")).toBe("pergunta");
  });
  it("ofensa tem prioridade", () => {
    expect(readAnswer("você é burro")).toBe("ofensivo");
  });
});

describe("incerteza (revisão, item 8)", () => {
  it.each(["não sei", "Sei lá", "talvez", "Depende", "não tenho certeza", "tanto faz", "não faço ideia"])(
    "%s é incerto, não discordância",
    (frase) => {
      expect(readAnswer(frase)).toBe("incerto");
    },
  );
  it("'não gosto' continua sendo discorda", () => {
    expect(readAnswer("não gosto")).toBe("discorda");
  });
  it("'sei' sozinho ou 'saber' não é incerteza", () => {
    expect(readAnswer("eu sei tudo")).toBe("vago");
  });
});
