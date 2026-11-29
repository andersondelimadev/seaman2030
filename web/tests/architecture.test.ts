import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function arquivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? arquivos(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe("regra de dependência (teste 5)", () => {
  it("domain/ não importa infra/", () => {
    const ruins = arquivos("src/domain").filter((f) => {
      const codigo = readFileSync(f, "utf8");
      // cobre: import x from "a" | import "a" | import("a") | require("a")
      const imports = codigo.match(/(?:from|import|require)\s*\(?\s*["'][^"']+["']/g) ?? [];
      return imports.some((i) => /infra/.test(i));
    });
    expect(ruins).toEqual([]);
  });
});
