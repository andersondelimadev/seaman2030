// Gera diagrama Mermaid das dependencias atuais em web/src (para colar no FigJam).
// Rodar a partir de web/: npx tsx ../scripts/mapa-dependencias.ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..", "web", "src");

function listarTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return listarTs(p);
    return e.name.endsWith(".ts") ? [p] : [];
  });
}

function idNo(rel: string): string {
  return rel.replace(/\\/g, "/").replace(/\.ts$/, "").replace(/[^a-zA-Z0-9_]/g, "_");
}

function rotulo(rel: string): string {
  return rel.replace(/\\/g, "/").replace(/\.ts$/, "");
}

function resolverImport(origem: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null;
  const base = resolve(dirname(origem), spec);
  if (existsSync(`${base}.ts`)) return `${base}.ts`;
  if (existsSync(base) && base.endsWith(".json")) return base;
  return null;
}

const arquivos = listarTs(SRC).sort();
const arestas = new Set<string>();

for (const arq of arquivos) {
  const deRel = relative(SRC, arq);
  const codigo = readFileSync(arq, "utf8");
  const specs = [...codigo.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");

  for (const spec of specs) {
    const alvo = resolverImport(arq, spec);
    if (!alvo) continue;
    const paraRel = relative(SRC, alvo);
    arestas.add(`  ${idNo(deRel)}["${rotulo(deRel)}"] --> ${idNo(paraRel)}["${rotulo(paraRel)}"]`);
  }
}

console.log("flowchart LR");
for (const linha of [...arestas].sort()) {
  console.log(linha);
}
