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
