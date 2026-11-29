// Gera web/src/data/famosos.json a partir do Wikidata (SPARQL).
// Rodar manualmente fora do jogo: npx tsx ../scripts/gerar-famosos.ts (a partir de web/)
// Nao versionar saida bruta; versionar apenas web/src/data/famosos.json revisado.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Pessoa = { nome: string; ano: number; ocupacao: string; brasil?: boolean };

const DIAS_POR_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const PROIBIDO_OCUPACAO = /\b(criminos[oa]|assassin[oa]|terrorista|serial killer|murderer|criminal|mafios[oa]|narcotraficante|pedofil[oa])\b/i;
const SIMBOLO_PROIBIDO = /[/*_#=]/;

function chave(mes: number, dia: number): string {
  return `${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function limparTexto(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function validoParaGuard(p: Pessoa): boolean {
  if (!p.nome || !p.ocupacao) return false;
  if (/^Q\d+$/.test(p.nome) || /^Q\d+$/.test(p.ocupacao)) return false;
  if (SIMBOLO_PROIBIDO.test(p.nome) || SIMBOLO_PROIBIDO.test(p.ocupacao)) return false;
  if (PROIBIDO_OCUPACAO.test(p.ocupacao) || PROIBIDO_OCUPACAO.test(p.nome)) return false;
  if (p.nome.length > 60 || p.ocupacao.length > 50) return false;
  return true;
}

async function consultarMesDia(mes: number, dia: number): Promise<Pessoa[]> {
  const anoLimite = new Date().getFullYear() - 18;
  const query = `
SELECT ?pLabel ?ano ?ocLabel ?br WHERE {
  {
    SELECT ?p (SAMPLE(?nasc) AS ?nasc1) (SAMPLE(?oc) AS ?oc1) (MAX(?isBr) AS ?br) (MAX(?links) AS ?maxLinks) WHERE {
      ?p wdt:P31 wd:Q5;
         wdt:P569 ?nasc;
         wdt:P106 ?oc;
         wikibase:sitelinks ?links.
      FILTER(MONTH(?nasc) = ${mes} && DAY(?nasc) = ${dia})
      FILTER(YEAR(?nasc) <= ${anoLimite} && YEAR(?nasc) >= 1400)
      FILTER(?links >= 40)
      FILTER NOT EXISTS { ?p wdt:P1399 ?condenacao. }
      BIND(EXISTS { ?p wdt:P27 wd:Q155. } AS ?isBr)
    }
    GROUP BY ?p
    ORDER BY DESC(?maxLinks)
    LIMIT 15
  }
  BIND(YEAR(?nasc1) AS ?ano)
  BIND(?oc1 AS ?oc)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
}
ORDER BY DESC(?maxLinks)
`;

  const url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query);
  const res = await fetch(url, {
    headers: {
      "User-Agent": "seaman2030-gerador/1.0 (https://github.com/andersondelimadev/seaman2030)",
      Accept: "application/sparql-results+json",
    },
  });
  if (!res.ok) throw new Error(`Wikidata HTTP ${res.status} em ${chave(mes, dia)}`);
  const data = (await res.json()) as {
    results: {
      bindings: Array<{
        pLabel?: { value: string };
        ano?: { value: string };
        ocLabel?: { value: string };
        br?: { value: string };
      }>;
    };
  };

  const vistos = new Set<string>();
  const lista: Pessoa[] = [];
  for (const b of data.results.bindings) {
    const nome = limparTexto(b.pLabel?.value ?? "");
    const ano = Number(b.ano?.value ?? "");
    const ocupacao = limparTexto(b.ocLabel?.value ?? "");
    const brasil = b.br?.value === "true" || b.br?.value === "1";
    if (!Number.isInteger(ano) || vistos.has(nome)) continue;
    const p: Pessoa = brasil ? { nome, ano, ocupacao, brasil: true } : { nome, ano, ocupacao };
    if (!validoParaGuard(p)) continue;
    vistos.add(nome);
    lista.push(p);
    if (lista.length >= 5) break;
  }
  return lista;
}

async function main(): Promise<void> {
  const resultado: Record<string, Pessoa[]> = {};
  for (let mes = 1; mes <= 12; mes++) {
    const maxDias = DIAS_POR_MES[mes - 1]!;
    for (let dia = 1; dia <= maxDias; dia++) {
      const k = chave(mes, dia);
      let tentativas = 0;
      while (tentativas < 3) {
        try {
          resultado[k] = await consultarMesDia(mes, dia);
          break;
        } catch (err) {
          tentativas++;
          if (tentativas >= 3) throw err;
          await new Promise((r) => setTimeout(r, 1500 * tentativas));
        }
      }
      if (dia % 10 === 0 || dia === maxDias) {
        console.log(`${k}: ${resultado[k]?.length ?? 0} pessoas`);
      }
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  const outPath = join(dirname(fileURLToPath(import.meta.url)), "..", "web", "src", "data", "famosos.json");
  writeFileSync(outPath, JSON.stringify(resultado, null, 2) + "\n", "utf8");
  console.log(`Salvo ${Object.keys(resultado).length} dias em ${outPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
