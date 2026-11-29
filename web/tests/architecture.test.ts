import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Caminho independente de onde o teste é rodado (revisão, item 10).
const SRC = fileURLToPath(new URL("../src", import.meta.url));

// Quem NÃO pode importar quem.
const REGRAS: { de: string; proibido: string[]; porque: string }[] = [
  { de: "domain", proibido: ["brain", "chat", "infra", "dev"], porque: "o domínio é puro: sem rede, banco nem camadas acima" },
  { de: "brain", proibido: ["chat", "infra", "profile", "dev"], porque: "o cérebro nunca vê a ficha do jogador nem sobe camadas" },
  { de: "chat", proibido: ["infra", "dev"], porque: "o turno recebe o que precisa por injeção" },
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

  it("chat/ nao importa cenas concretas (dia1-cadastro ou exemplo-trabalho)", () => {
    const proibidos = ["dia1-cadastro", "exemplo-trabalho"];
    const violacoes = arquivos(join(SRC, "chat")).flatMap((f) =>
      importsDe(f)
        .filter((spec) => proibidos.some((p) => spec.includes(p)))
        .map((spec) => `${f} -> ${spec}`),
    );
    expect(violacoes).toEqual([]);
  });

  it("domain/ nao tem ciclos entre arquivos", () => {
    const domDir = join(SRC, "domain");
    const files = arquivos(domDir).filter((f) => f.endsWith(".ts"));
    const grafo = new Map<string, string[]>();

    for (const f of files) {
      const deps: string[] = [];
      for (const spec of importsDe(f)) {
        if (spec.startsWith(".")) {
          const alvo = resolve(dirname(f), `${spec}.ts`);
          if (files.includes(alvo)) deps.push(alvo);
        }
      }
      grafo.set(f, deps);
    }

    const estado = new Map<string, "visitando" | "visitado">();
    const ciclos: string[] = [];

    function dfs(no: string, pilha: string[]): void {
      estado.set(no, "visitando");
      for (const dep of grafo.get(no) ?? []) {
        const st = estado.get(dep);
        if (st === "visitando") {
          ciclos.push([...pilha, dep].join(" -> "));
        } else if (!st) {
          dfs(dep, [...pilha, dep]);
        }
      }
      estado.set(no, "visitado");
    }

    for (const f of files) {
      if (!estado.has(f)) dfs(f, [f]);
    }
    expect(ciclos).toEqual([]);
  });
});
