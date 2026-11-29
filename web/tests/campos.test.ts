import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lerCampo, podePerguntar, valorPorDono, type Campo } from "../src/domain/campos";
import type { Hoje } from "../src/domain/data";

const HOJE: Hoje = { ano: 2026, mes: 11, dia: 29 };

const CAMPO_DATA: Campo = { id: "nascimento-jogador", tipo: "data-completa", obrigatorio: true, idadeMinima: 16 };
const CAMPO_DIA_MES: Campo = { id: "nascimento-pai", tipo: "dia-mes" };
const CAMPO_CONJUGE: Campo = { id: "conjuge", tipo: "sim-nao" };
const CAMPO_PREF: Campo = { id: "preferencia", tipo: "preferencia", sensivel: true };

describe("lerCampo — sim-nao", () => {
  it.each(["sim", "tenho", "sou casado", "casada", "claro", "uniao"])("le %j como sim", (texto) => {
    expect(lerCampo(CAMPO_CONJUGE, texto, HOJE)).toEqual({ ok: true, valor: "sim" });
  });

  it.each(["não", "não tenho", "solteiro", "sou solteira", "não sou casado", "nunca", "sozinho"])(
    "le %j como nao",
    (texto) => {
      expect(lerCampo(CAMPO_CONJUGE, texto, HOJE)).toEqual({ ok: true, valor: "nao" });
    },
  );

  it("aplica regra de dupla negacao: nao sou solteiro vira sim", () => {
    expect(lerCampo(CAMPO_CONJUGE, "não sou solteiro", HOJE)).toEqual({ ok: true, valor: "sim" });
    expect(lerCampo(CAMPO_CONJUGE, "nao estou sozinha", HOJE)).toEqual({ ok: true, valor: "sim" });
  });

  it("le complicado", () => {
    expect(lerCampo(CAMPO_CONJUGE, "é complicado", HOJE)).toEqual({ ok: true, valor: "complicado" });
  });

  it.each(["sim e não", "banana", "não sei", ""])("rejeita %j em sim-nao", (texto) => {
    expect(lerCampo(CAMPO_CONJUGE, texto, HOJE)).toEqual({ ok: false });
  });
});

describe("lerCampo — preferencia", () => {
  it.each(["homens", "homem", "gosto de rapazes", "menino"])("le %j como homens", (texto) => {
    expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: true, valor: "homens" });
  });

  it.each(["gosto de mulheres", "mulher", "moça", "meninas"])("le %j como mulheres", (texto) => {
    expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: true, valor: "mulheres" });
  });

  it.each(["os dois", "as duas", "ambos", "ambas", "tanto faz", "qualquer", "homens e mulheres"])(
    "le %j como ambos",
    (texto) => {
      expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: true, valor: "ambos" });
    },
  );

  it.each(["ninguém", "nenhum", "nenhuma"])("le %j como nenhum", (texto) => {
    expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: true, valor: "nenhum" });
  });

  it("aceita 'so mulheres'", () => {
    expect(lerCampo(CAMPO_PREF, "só mulheres", HOJE)).toEqual({ ok: true, valor: "mulheres" });
  });

  it.each([
    "não gosto de homens",
    "nao gosto de mulheres",
    "não gosto de homens nem de mulheres",
    "nunca gostei de homens",
    "nem homens nem mulheres",
    "jamais mulheres",
  ])("rejeita negacao %j em preferencia", (texto) => {
    expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: false });
  });

  it("rejeita texto sem preferencia reconhecida", () => {
    expect(lerCampo(CAMPO_PREF, "banana", HOJE)).toEqual({ ok: false });
  });
});

describe("lerCampo — recusa e desconhecido", () => {
  it.each(["prefiro não dizer", "nao quero responder", "passo", "pular", "sem resposta"])(
    "aceita recusa %j em campo opcional",
    (texto) => {
      expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: true, valor: null, motivo: "recusou" });
      expect(lerCampo(CAMPO_CONJUGE, texto, HOJE)).toEqual({ ok: true, valor: null, motivo: "recusou" });
      expect(lerCampo(CAMPO_DIA_MES, texto, HOJE)).toEqual({ ok: true, valor: null, motivo: "recusou" });
    },
  );

  it("rejeita recusa em campo obrigatorio", () => {
    expect(lerCampo(CAMPO_DATA, "prefiro não dizer", HOJE)).toEqual({ ok: false });
    expect(lerCampo(CAMPO_DATA, "passo", HOJE)).toEqual({ ok: false });
  });

  it.each(["não sei", "nao lembro", "esqueci"])("aceita desconhecido %j apenas em dia-mes", (texto) => {
    expect(lerCampo(CAMPO_DIA_MES, texto, HOJE)).toEqual({ ok: true, valor: null, motivo: "desconhecido" });
    expect(lerCampo(CAMPO_DATA, texto, HOJE)).toEqual({ ok: false });
    expect(lerCampo(CAMPO_CONJUGE, texto, HOJE)).toEqual({ ok: false });
    expect(lerCampo(CAMPO_PREF, texto, HOJE)).toEqual({ ok: false });
  });
});

describe("lerCampo — datas", () => {
  it("le data-completa e dia-mes validos", () => {
    expect(lerCampo(CAMPO_DATA, "15 de março de 1995", HOJE)).toEqual({
      ok: true,
      valor: { dia: 15, mes: 3, ano: 1995 },
    });
    expect(lerCampo(CAMPO_DIA_MES, "15 de março de 1960", HOJE)).toEqual({
      ok: true,
      valor: { dia: 15, mes: 3 },
    });
  });

  it("lanca Error com mensagem clara quando data-completa nao recebe hoje", () => {
    expect(() => lerCampo(CAMPO_DATA, "15/03/1995")).toThrow(/deps\.hoje/);
  });
});

describe("podePerguntar", () => {
  it("exige consentimento apenas para campo sensivel", () => {
    expect(podePerguntar(CAMPO_PREF, false)).toBe(false);
    expect(podePerguntar(CAMPO_PREF, true)).toBe(true);
    expect(podePerguntar(CAMPO_DATA, false)).toBe(true);
    expect(podePerguntar(CAMPO_DIA_MES, false)).toBe(true);
    expect(podePerguntar(CAMPO_CONJUGE, false)).toBe(true);
  });
});

describe("valorPorDono", () => {
  it("busca valor pela chave dono independente do id do campo", () => {
    const ficha = {
      "id-customizado": { campo: "id-customizado", dono: "pai" as const, valor: { dia: 10, mes: 5 } },
    };
    expect(valorPorDono(ficha, "pai")).toEqual({ dia: 10, mes: 5 });
    expect(valorPorDono(ficha, "mae")).toBeNull();
    expect(valorPorDono(undefined, "jogador")).toBeNull();
  });
});

describe("propriedades de lerCampo (fast-check)", () => {
  it("nunca lanca erro para qualquer texto em nenhum tipo de campo", () => {
    const campos: Campo[] = [CAMPO_DATA, CAMPO_DIA_MES, CAMPO_CONJUGE, CAMPO_PREF];
    fc.assert(
      fc.property(fc.constantFrom(...campos), fc.string(), (campo, texto) => {
        const res = lerCampo(campo, texto, HOJE);
        expect(typeof res.ok).toBe("boolean");
      }),
      { numRuns: 1000, seed: 20261129 },
    );
  });
});
