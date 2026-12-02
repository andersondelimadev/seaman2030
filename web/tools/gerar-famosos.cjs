// Gerador offline de web/src/data/famosos.json a partir da Wikidata (SPARQL, CC0).
// Aplica filtro de figuras nao controversas (web/tools/lib/filtro-famosos.cjs) antes do corte em 3.
const fs = require("node:fs");
const path = require("node:path");
const {
  CANDIDATOS_POR_DATA,
  EXCLUIR_AREAS,
  avaliarFamoso,
  selecionarFamosos,
} = require("./lib/filtro-famosos.cjs");

const RAIZ = path.resolve(__dirname, "../..");
const CAMINHO_JSON = path.join(RAIZ, "web/src/data/famosos.json");
const CAMINHO_BLOQUEADOS = path.join(RAIZ, "web/src/data/famosos-bloqueados.json");
const CAMINHO_CACHE = path.join(RAIZ, "web/tools/.cache-famosos");
const CAMINHO_RELATORIO = path.join(RAIZ, "docs/roteiro/famosos-revisao.md");

const USER_AGENT = "seaman2030-gerar-famosos/1.0 (https://github.com/seaman2030)";
const ENDPOINT = "https://query.wikidata.org/sparql";
const MINIMO_AREA = 2;
const INTERVALO_MS = 400;

const DIAS_POR_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const FAIXAS_ANO = [
  [1600, 1750],
  [1750, 1830],
  [1830, 1875],
  [1875, 1905],
  [1905, 1930],
  [1930, 1950],
  [1950, 1965],
  [1965, 1980],
  [1980, 1990],
  [1990, 2001],
];

const CURADAS_CHAVES = new Set([
  "01-01", "01-08", "01-15", "02-11", "02-12", "02-29", "03-12", "03-14",
  "03-15", "04-15", "04-19", "05-10", "06-21", "06-23", "07-06", "08-07",
  "09-07", "10-23", "11-29", "12-10",
]);

const QID_PARA_AREA = {
  Q639669: "musica", Q177220: "musica", Q36834: "musica", Q753110: "musica",
  Q486748: "musica", Q855091: "musica", Q158852: "musica", Q2252262: "musica",
  Q130857: "musica", Q183945: "musica",

  Q33999: "cinema-tv", Q10800557: "cinema-tv", Q10798782: "cinema-tv", Q2526255: "cinema-tv",
  Q28389: "cinema-tv", Q3282637: "cinema-tv", Q947873: "cinema-tv", Q2405480: "cinema-tv",

  Q1028181: "desenho-artes", Q1281618: "desenho-artes", Q644687: "desenho-artes",
  Q1114448: "desenho-artes", Q42973: "desenho-artes", Q5322166: "desenho-artes",
  Q33231: "desenho-artes", Q3391743: "desenho-artes",

  Q3499072: "culinaria", Q156839: "culinaria", Q16062369: "culinaria",

  Q937857: "esporte", Q3665646: "esporte", Q10833314: "esporte", Q10841764: "esporte",
  Q2066131: "esporte", Q10843402: "esporte", Q11338576: "esporte", Q41583: "esporte",
  Q12299841: "esporte", Q10871364: "esporte", Q19204627: "esporte", Q11774891: "esporte",

  Q169470: "ciencia", Q593644: "ciencia", Q864503: "ciencia", Q170790: "ciencia",
  Q11063: "ciencia", Q82594: "ciencia", Q39631: "ciencia", Q205375: "ciencia",
  Q81096: "ciencia", Q212980: "ciencia", Q4964182: "ciencia", Q901: "ciencia", Q18805: "ciencia",

  Q36180: "literatura", Q6625963: "literatura", Q49757: "literatura",
  Q1930187: "literatura", Q214917: "literatura", Q201788: "literatura",

  Q82955: "politica", Q372436: "politica", Q193391: "politica", Q40348: "politica",
  Q15253558: "politica", Q116: "politica", Q30461: "politica",
};

const OCUPACAO_CURADA_PARA_AREA = {
  escritor: "literatura", escritora: "literatura", romancista: "literatura",
  dramaturgo: "literatura", poeta: "literatura",
  "fisico teorico": "ciencia", fisico: "ciencia", inventor: "ciencia",
  naturalista: "ciencia", matematico: "ciencia", matematica: "ciencia",
  "cientista da computacao": "ciencia", filosofo: "ciencia",
  musico: "musica", cantor: "musica", cantora: "musica",
  compositor: "musica", "produtor musical": "musica",
  atriz: "cinema-tv", ator: "cinema-tv", cineasta: "cinema-tv",
  pintora: "desenho-artes",
  futebolista: "esporte", tenista: "esporte", treinador: "esporte",
  ativista: "politica", politico: "politica", monarca: "politica",
};

function todasAsDatas() {
  const lista = [];
  for (let m = 1; m <= 12; m++) {
    const maxD = DIAS_POR_MES[m - 1];
    for (let d = 1; d <= maxD; d++) {
      lista.push({
        mes: m,
        dia: d,
        chave: `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      });
    }
  }
  return lista;
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function consultarSparqlComRetry(query) {
  let esperaMs = 2000;
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55000);
    try {
      const url = `${ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/sparql-results+json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return await res.json();
      if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      if (tentativa === 4) throw err;
    }
    await esperar(esperaMs);
    esperaMs *= 2;
  }
  throw new Error("Falha apos multiplas tentativas na Wikidata");
}

async function carregarComCache(nomeArquivo, gerarQueryFn) {
  const caminho = path.join(CAMINHO_CACHE, nomeArquivo);
  if (fs.existsSync(caminho)) {
    return JSON.parse(fs.readFileSync(caminho, "utf8"));
  }
  const dados = await consultarSparqlComRetry(gerarQueryFn());
  fs.writeFileSync(caminho, JSON.stringify(dados));
  await esperar(INTERVALO_MS);
  return dados;
}

function extrairQid(uri) {
  if (!uri) return "";
  const idx = uri.lastIndexOf("/");
  return idx >= 0 ? uri.slice(idx + 1) : uri;
}

function limparTexto(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s.'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseDob(dobStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T/.exec(String(dobStr || ""));
  if (!m) return null;
  const ano = Number(m[1]);
  if (ano < 1600 || ano > 2000) return null;
  return { ano, chave: `${m[2]}-${m[3]}` };
}

async function coletarCandidatosPorFaixa() {
  const porData = new Map();
  for (const { chave } of todasAsDatas()) porData.set(chave, new Map());

  for (const [ini, fim] of FAIXAS_ANO) {
    console.log(`Consultando faixa ${ini}-${fim}...`);
    const raw = await carregarComCache(`faixa-${ini}-${fim}.json`, () =>
      `
SELECT ?item ?dob ?sitelinks WHERE {
  ?item wdt:P31 wd:Q5 ;
        wikibase:sitelinks ?sitelinks ;
        p:P569/psv:P569 [ wikibase:timeValue ?dob ; wikibase:timePrecision 11 ] .
  FILTER(?sitelinks >= 40)
  FILTER(?dob >= "${ini}-01-01T00:00:00Z"^^xsd:dateTime && ?dob < "${fim}-01-01T00:00:00Z"^^xsd:dateTime)
}
`.trim(),
    );

    for (const b of raw.results?.bindings || []) {
      const qid = extrairQid(b.item?.value);
      const parsed = parseDob(b.dob?.value);
      const sitelinks = Number(b.sitelinks?.value || 0);
      if (!qid || !parsed || !porData.has(parsed.chave)) continue;
      const mapa = porData.get(parsed.chave);
      if (!mapa.has(qid) || mapa.get(qid).sitelinks < sitelinks) {
        mapa.set(qid, { qid, ano: parsed.ano, sitelinks });
      }
    }
  }
  return porData;
}

async function completarDatasComPoucos(porData) {
  for (const { mes, dia, chave } of todasAsDatas()) {
    const mapa = porData.get(chave);
    if (mapa.size >= CANDIDATOS_POR_DATA) continue;
    console.log(`Completando data ${chave} (atual ${mapa.size})...`);
    const raw = await carregarComCache(`rara-${chave}.json`, () =>
      `
SELECT ?item ?dob ?sitelinks WHERE {
  ?item wdt:P31 wd:Q5 ;
        wikibase:sitelinks ?sitelinks ;
        p:P569/psv:P569 [ wikibase:timeValue ?dob ; wikibase:timePrecision 11 ] .
  FILTER(?sitelinks >= 10)
  FILTER(YEAR(?dob) >= 1600 && YEAR(?dob) <= 2000)
  FILTER(MONTH(?dob) = ${mes} && DAY(?dob) = ${dia})
}
ORDER BY DESC(?sitelinks) ASC(?item)
LIMIT 15
`.trim(),
    );
    for (const b of raw.results?.bindings || []) {
      const qid = extrairQid(b.item?.value);
      const parsed = parseDob(b.dob?.value);
      const sitelinks = Number(b.sitelinks?.value || 0);
      if (!qid || !parsed) continue;
      if (!mapa.has(qid) || mapa.get(qid).sitelinks < sitelinks) {
        mapa.set(qid, { qid, ano: parsed.ano, sitelinks });
      }
    }
  }
}

async function buscarDetalhesEmLote(qids) {
  const detalhes = new Map();
  const tamanhoLote = 100;
  for (let i = 0; i < qids.length; i += tamanhoLote) {
    const lote = qids.slice(i, i + tamanhoLote);
    const values = lote.map((q) => `wd:${q}`).join(" ");
    console.log(`Buscando detalhes v2 lote ${i / tamanhoLote + 1}/${Math.ceil(qids.length / tamanhoLote)}...`);
    const raw = await carregarComCache(`detalhes-v2-${i}.json`, () =>
      `
SELECT ?item ?itemLabelPt ?itemLabelEn ?occ ?occLabelPt ?occLabelEn ?cargo ?condenacao ?isBr WHERE {
  VALUES ?item { ${values} }
  OPTIONAL { ?item rdfs:label ?itemLabelPt FILTER(LANG(?itemLabelPt) = 'pt') }
  OPTIONAL { ?item rdfs:label ?itemLabelEn FILTER(LANG(?itemLabelEn) = 'en') }
  OPTIONAL {
    ?item wdt:P106 ?occ .
    OPTIONAL { ?occ rdfs:label ?occLabelPt FILTER(LANG(?occLabelPt) = 'pt') }
    OPTIONAL { ?occ rdfs:label ?occLabelEn FILTER(LANG(?occLabelEn) = 'en') }
  }
  OPTIONAL { ?item wdt:P39 ?cargo . }
  OPTIONAL { ?item wdt:P1399 ?condenacao . }
  BIND(EXISTS { ?item wdt:P27 wd:Q155 } AS ?isBr)
}
`.trim(),
    );

    for (const b of raw.results?.bindings || []) {
      const qid = extrairQid(b.item?.value);
      if (!qid) continue;
      if (!detalhes.has(qid)) {
        detalhes.set(qid, {
          nome: limparTexto(b.itemLabelPt?.value || b.itemLabelEn?.value || ""),
          brasil: b.isBr?.value === "true",
          ocupacoes: [],
          ocupacoesQids: new Set(),
          cargosQids: new Set(),
          condenacoes: new Set(),
        });
      }
      const det = detalhes.get(qid);
      const occQid = extrairQid(b.occ?.value);
      const occNome = limparTexto(b.occLabelPt?.value || b.occLabelEn?.value || "");
      if (occQid && !det.ocupacoesQids.has(occQid)) {
        det.ocupacoesQids.add(occQid);
        det.ocupacoes.push({ qid: occQid, nome: occNome });
      }
      const cargoQid = extrairQid(b.cargo?.value);
      if (cargoQid) det.cargosQids.add(cargoQid);
      const condQid = extrairQid(b.condenacao?.value);
      if (condQid) det.condenacoes.add(condQid);
    }
  }
  return detalhes;
}

function areaDominante(lista) {
  const cont = new Map();
  for (const p of lista) {
    const area = p.area || "outros";
    if (area === "outros") continue;
    cont.set(area, (cont.get(area) || 0) + 1);
  }
  let melhor = null;
  let max = 0;
  let empate = false;
  for (const [area, qtd] of cont.entries()) {
    if (qtd > max) {
      melhor = area;
      max = qtd;
      empate = false;
    } else if (qtd === max) {
      empate = true;
    }
  }
  if (empate || max < MINIMO_AREA) return null;
  return melhor;
}

function normalizarCurada(lista) {
  return lista.map((p) => ({
    nome: p.nome,
    ano: p.ano,
    ocupacao: p.ocupacao,
    ...(p.brasil ? { brasil: true } : {}),
    area: p.area || OCUPACAO_CURADA_PARA_AREA[p.ocupacao] || "outros",
  }));
}

function gerarRelatorio(tabela, excluidosTodos, curadasRejeitadas, divergencias) {
  const chaves = Object.keys(tabela).sort();
  let totalPessoas = 0;
  let brasileiros = 0;
  const menosDe3 = [];
  const porArea = new Map();
  const dominantes = [];

  for (const ch of chaves) {
    const lista = tabela[ch];
    totalPessoas += lista.length;
    if (lista.length < 3) menosDe3.push(`${ch} (${lista.length})`);
    for (const p of lista) {
      if (p.brasil) brasileiros++;
      const a = p.area || "outros";
      porArea.set(a, (porArea.get(a) || 0) + 1);
    }
    const dom = areaDominante(lista);
    if (dom) dominantes.push(`${ch} -> ${dom}`);
  }

  return [
    "# Revisao da tabela de famosos (366 datas, com filtro de controversia)",
    "",
    `- **Total de datas:** ${chaves.length}`,
    `- **Total de pessoas:** ${totalPessoas}`,
    `- **Datas curadas preservadas:** ${CURADAS_CHAVES.size}`,
    `- **Brasileiros (\`brasil: true\`):** ${brasileiros}`,
    `- **Datas com menos de 3 pessoas apos filtro:** ${menosDe3.length} (${menosDe3.length > 0 ? menosDe3.join(", ") : "nenhuma"})`,
    `- **Datas com area dominante (>= ${MINIMO_AREA}):** ${dominantes.length}`,
    `- **Total de candidatos excluidos pelo filtro:** ${excluidosTodos.length}`,
    "",
    "## Distribuicao por area",
    "",
    "| Area | Quantidade |",
    "|---|---|",
    ...[...porArea.entries()].sort((a, b) => b[1] - a[1]).map(([a, n]) => `| ${a} | ${n} |`),
    "",
    "## Entradas curadas que seriam rejeitadas pelo filtro (nao alteradas; decisao do dono)",
    "",
    "| Data | Nome | Area | Motivo |",
    "|---|---|---|---|",
    ...(curadasRejeitadas.length > 0
      ? curadasRejeitadas.map((c) => `| ${c.data} | ${c.nome} | ${c.area} | ${c.motivo} |`)
      : ["| - | Nenhuma | - | - |"]),
    "",
    "## EXCLUIDOS pelo filtro automatico",
    "",
    "| Data | Nome | QID | Motivo |",
    "|---|---|---|---|",
    ...excluidosTodos.map((e) => `| ${e.data} | ${e.nome} | ${e.qid} | ${e.motivo} |`),
    "",
    "## Datas com area dominante",
    "",
    ...dominantes.map((d) => `- ${d}`),
    "",
    "## Divergencias nas 20 datas curadas (nao alteradas)",
    "",
    ...(divergencias.length > 0 ? divergencias.map((d) => `- ${d}`) : ["- Nenhuma."]),
    "",
    "## Tabela completa para conferencia",
    "",
    "| Data | Pessoas (nome / ano / ocupacao / area) |",
    "|---|---|",
    ...chaves.map((ch) => {
      const desc = tabela[ch]
        .map((p) => `${p.nome} (${p.ano}, ${p.ocupacao}, ${p.area}${p.brasil ? ", BR" : ""})`)
        .join("; ");
      return `| ${ch} | ${desc} |`;
    }),
    "",
  ].join("\n");
}

async function main() {
  fs.mkdirSync(CAMINHO_CACHE, { recursive: true });
  fs.mkdirSync(path.dirname(CAMINHO_RELATORIO), { recursive: true });

  const existentes = fs.existsSync(CAMINHO_JSON)
    ? JSON.parse(fs.readFileSync(CAMINHO_JSON, "utf8"))
    : {};
  const bloqueados = fs.existsSync(CAMINHO_BLOQUEADOS)
    ? JSON.parse(fs.readFileSync(CAMINHO_BLOQUEADOS, "utf8"))
    : [];

  const porData = await coletarCandidatosPorFaixa();
  await completarDatasComPoucos(porData);

  const topPorData = new Map();
  const todosQids = new Set();
  for (const { chave } of todasAsDatas()) {
    const ordenados = [...porData.get(chave).values()].sort(
      (a, b) => b.sitelinks - a.sitelinks || a.qid.localeCompare(b.qid),
    );
    const top = ordenados.slice(0, CANDIDATOS_POR_DATA);
    topPorData.set(chave, top);
    for (const c of top) todosQids.add(c.qid);
  }

  const detalhes = await buscarDetalhesEmLote([...todosQids].sort());
  const tabelaOrdenada = {};
  const excluidosTodos = [];
  const curadasRejeitadas = [];
  const divergencias = [];

  for (const { chave } of todasAsDatas()) {
    const candidatos = [];
    const nomesVistos = new Set();
    for (const cand of topPorData.get(chave)) {
      const det = detalhes.get(cand.qid);
      if (!det || !det.nome) continue;
      if (nomesVistos.has(det.nome.toLowerCase())) continue;
      nomesVistos.add(det.nome.toLowerCase());
      const ocupacao = (det.ocupacoes[0] && det.ocupacoes[0].nome) || "personalidade";
      const area = det.ocupacoes.map((o) => QID_PARA_AREA[o.qid]).find(Boolean) || "outros";
      candidatos.push({
        qid: cand.qid,
        nome: det.nome,
        ano: cand.ano,
        ocupacao,
        area,
        ...(det.brasil ? { brasil: true } : {}),
        ocupacoesQids: [...det.ocupacoesQids],
        cargosQids: [...det.cargosQids],
        condenacoes: [...det.condenacoes],
      });
    }

    const { aceitos, excluidos } = selecionarFamosos(candidatos, bloqueados, 3, EXCLUIR_AREAS);
    const daWikidata = aceitos.map((p) => ({
      nome: p.nome,
      ano: p.ano,
      ocupacao: p.ocupacao,
      ...(p.brasil ? { brasil: true } : {}),
      area: p.area,
    }));

    if (CURADAS_CHAVES.has(chave)) {
      const curada = normalizarCurada(existentes[chave]);
      tabelaOrdenada[chave] = curada;
      for (const p of curada) {
        const aval = avaliarFamoso(p, bloqueados, EXCLUIR_AREAS);
        if (!aval.aceito) {
          curadasRejeitadas.push({ data: chave, nome: p.nome, area: p.area, motivo: aval.motivo });
        }
      }
      const nomesCurados = curada.map((p) => p.nome).join(", ");
      const nomesWd = daWikidata.map((p) => p.nome).join(", ");
      if (nomesCurados !== nomesWd) {
        divergencias.push(`${chave}: curada [${nomesCurados}] vs Wikidata [${nomesWd}]`);
      }
    } else {
      tabelaOrdenada[chave] = daWikidata;
      for (const ex of excluidos) {
        excluidosTodos.push({ data: chave, ...ex });
      }
    }
  }

  fs.writeFileSync(CAMINHO_JSON, JSON.stringify(tabelaOrdenada, null, 2) + "\n", "utf8");
  fs.writeFileSync(
    CAMINHO_RELATORIO,
    gerarRelatorio(tabelaOrdenada, excluidosTodos, curadasRejeitadas, divergencias),
    "utf8",
  );
  console.log(
    `Concluido: ${Object.keys(tabelaOrdenada).length} datas, ${excluidosTodos.length} excluidos.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
