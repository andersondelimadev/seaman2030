import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Caminho independente de onde o teste é rodado (revisão, item 10).
const SRC = fileURLToPath(new URL("../src", import.meta.url));

// Quem NÃO pode importar quem.
const REGRAS: { de: string; proibido: string[]; porque: string }[] = [
  { de: "domain", proibido: ["brain", "chat", "infra"], porque: "o domínio é puro: sem rede, banco nem camadas acima" },
  { de: "brain", proibido: ["chat", "infra", "profile"], porque: "o cérebro nunca vê a ficha do jogador (item 5, opção B)" },
  { de: "chat", proibido: ["infra"], porque: "o turno recebe o que precisa por injeção" },
];

function arquivos(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? arquivos(join(dir, e.name)) : [join(dir, e.name)],
    );
  } catch {
    return [];
  }
}

function importsDe(arquivo: string): string[] {
  const codigo = readFileSync(arquivo, "utf8");
  return [...codigo.matchAll(/(?:from|import|require)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");
}

describe("regras de dependência", () => {
  for (const regra of REGRAS) {
    it(`${regra.de}/ não importa ${regra.proibido.join(", ")} (${regra.porque})`, () => {
      const violacoes = arquivos(join(SRC, regra.de)).flatMap((f) =>
        importsDe(f)
          .filter((spec) => spec.split("/").some((parte) => regra.proibido.includes(parte)))
          .map((spec) => `${f} -> ${spec}`),
      );
      expect(violacoes).toEqual([]);
    });
  }
  it("as pastas das regras existem (o teste não passa vazio)", () => {
    for (const regra of REGRAS) expect(arquivos(join(SRC, regra.de)).length).toBeGreaterThan(0);
  });
});
