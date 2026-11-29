import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  gerarResumo,
  MAX_CELULA,
  MAX_LINHAS,
  TATICAS_SARCASMO,
  TIPOS_PERGUNTA,
  validarDia,
  validarDiretorio,
} from "../../scripts/estudo-original";

const CABECALHO = [
  "# Dia 01",
  "",
  "| Tema | Tipo de pergunta | Reação do bicho | Tática de sarcasmo | Memória usada |",
  "|---|---|---|---|---|",
].join("\n");

function montarDia(linhas: string[]): string {
  return `${CABECALHO}\n${linhas.join("\n")}\n`;
}

describe("validador anti-copia (T12)", () => {
  it("limites exatos: 100 chars passa, 101 falha; 40 linhas passa, 41 falha", () => {
    const cem = "a".repeat(100);
    const centoEUm = "a".repeat(101);
    expect(MAX_CELULA).toBe(100);
    expect(MAX_LINHAS).toBe(40);

    expect(validarDia("dia-01.md", montarDia([`| ${cem} | aberta | reacao curta | desdem | nenhuma |`]))).toEqual([]);
    const e101 = validarDia("dia-01.md", montarDia([`| ${centoEUm} | aberta | reacao curta | desdem | nenhuma |`]));
    expect(e101.length).toBeGreaterThan(0);
    expect(e101[0]).toContain("dia-01.md");
    expect(e101[0]).toContain("linha 5");

    const quarenta = Array.from({ length: 40 }, (_, i) => `| tema ${i} | aberta | ok | desdem | - |`);
    expect(validarDia("dia-01.md", montarDia(quarenta))).toEqual([]);

    const quarentaEUm = Array.from({ length: 41 }, (_, i) => `| tema ${i} | aberta | ok | desdem | - |`);
    const e41 = validarDia("dia-01.md", montarDia(quarentaEUm));
    expect(e41.length).toBeGreaterThan(0);
    expect(e41[0]).toContain("dia-01.md");
    expect(e41[0]).toContain("40");
  });

  it.each(['"', "«", "»", "—"])("rejeita simbolo de fala/citacao %j indicando arquivo, linha e regra", (simbolo) => {
    const erros = validarDia("dia-03.md", montarDia([`| rotina | aberta | ${simbolo}oi | desdem | - |`]));
    expect(erros.length).toBeGreaterThan(0);
    expect(erros[0]).toContain("dia-03.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita aspa curva esquerda “", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | “oi | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita aspa curva direita ”", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | oi” | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita aspa inferior „", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | „oi | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita aspa simples curva esquerda ‘", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | ‘oi | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita aspa simples curva direita ’", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | oi’ | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita meia-risca –", () => {
    const erros = validarDia("dia-04.md", montarDia(["| rotina | aberta | –oi | desdem | - |"]));
    expect(erros[0]).toContain("dia-04.md");
    expect(erros[0]).toContain("linha 5");
  });

  it("rejeita celula Tema vazia indicando arquivo, linha e regra", () => {
    const erros = validarDia("dia-05.md", montarDia(["|   | aberta | ok | desdem | - |"]));
    expect(erros.length).toBeGreaterThan(0);
    expect(erros[0]).toContain("dia-05.md");
    expect(erros[0]).toContain("linha 5");
    expect(erros[0]).toContain("Tema");
  });

  it("rejeita Tipo de pergunta e Tatica fora das listas permitidas", () => {
    const eTipo = validarDia("dia-02.md", montarDia(["| rotina | fechada | ok | desdem | - |"]));
    expect(eTipo[0]).toContain("dia-02.md");
    expect(eTipo[0]).toContain("linha 5");
    expect(eTipo[0]).toContain("Tipo");

    const eTatica = validarDia("dia-02.md", montarDia(["| rotina | aberta | ok | ironia-x | - |"]));
    expect(eTatica[0]).toContain("dia-02.md");
    expect(eTatica[0]).toContain("linha 5");
    expect(eTatica[0]).toContain("Tática");
  });

  it("propriedade (fast-check): tabela valida nunca gera erro; aspas/travessao sempre falham", () => {
    const textoSeguro = fc
      .stringMatching(/^[a-zA-Z0-9 .,!?-]{1,100}$/)
      .map((s) => s.trim() || "tema");

    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            textoSeguro,
            fc.constantFrom(...TIPOS_PERGUNTA),
            textoSeguro,
            fc.constantFrom(...TATICAS_SARCASMO),
            textoSeguro,
          ),
          { minLength: 0, maxLength: 10 },
        ),
        (rows) => {
          const linhas = rows.map(([t, tp, r, tat, m]) => `| ${t} | ${tp} | ${r} | ${tat} | ${m} |`);
          expect(validarDia("prop.md", montarDia(linhas))).toEqual([]);
        },
      ),
      { numRuns: 200, seed: 20261129 },
    );

    fc.assert(
      fc.property(fc.constantFrom('"', "«", "»", "—", "“", "”", "„", "‘", "’", "–"), textoSeguro, (proib, base) => {
        const cel = `${base.slice(0, 50)}${proib}`;
        const erros = validarDia("prop.md", montarDia([`| ${cel} | aberta | ok | desdem | - |`]));
        expect(erros.length).toBeGreaterThan(0);
      }),
      { numRuns: 100, seed: 20261129 },
    );
  });
});

describe("agregador RESUMO.md e arquivos reais (T12)", () => {
  it("agrega contagem por tatica, temas por dia, memoria e dias vazios", () => {
    const dir = mkdtempSync(join(tmpdir(), "estudo-"));
    try {
      writeFileSync(
        join(dir, "dia-01.md"),
        montarDia([
          "| trabalho | aberta | corta o assunto | desdem | emprego |",
          "| sono | sim-nao | finge choque | fingir-surpresa | nenhuma |",
        ]),
        "utf8",
      );
      writeFileSync(join(dir, "dia-02.md"), `${CABECALHO}\n`, "utf8");

      const resumo = gerarResumo(dir);
      expect(resumo).toContain("desdem: 1");
      expect(resumo).toContain("fingir-surpresa: 1");
      expect(resumo).toContain("dia-01: trabalho, sono");
      expect(resumo).toContain("Trocas com memória: 1");
      expect(resumo).toContain("dia-02");
      expect(existsSync(join(dir, "RESUMO.md"))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("falha e NAO gera RESUMO.md se algum dia for invalido", () => {
    const dir = mkdtempSync(join(tmpdir(), "estudo-inv-"));
    try {
      writeFileSync(join(dir, "dia-01.md"), montarDia(['| "fala copiada" | aberta | ok | desdem | - |']), "utf8");
      expect(() => gerarResumo(dir)).toThrow(/dia-01\.md/);
      expect(existsSync(join(dir, "RESUMO.md"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("todos os arquivos reais em docs/estudo-original/ e exemplo-ficha.md sao validos", () => {
    const dirReal = join(__dirname, "..", "..", "docs", "estudo-original");
    expect(validarDiretorio(dirReal)).toEqual([]);
    const readme = readFileSync(join(dirReal, "README.md"), "utf8");
    expect(readme.length).toBeGreaterThan(20);
    const exemplo = readFileSync(join(dirReal, "exemplo-ficha.md"), "utf8");
    expect(validarDia("exemplo-ficha.md", exemplo)).toEqual([]);
  });
});
