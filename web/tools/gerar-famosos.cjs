// Gerador offline de web/src/data/famosos.json a partir da Wikidata (SPARQL, CC0).
// Aplica filtro de figuras nao controversas (web/tools/lib/filtro-famosos.cjs) antes do corte em 3.
const fs = require("node:fs");
const path = require("node:path");
const {
  AREAS_PERMITIDAS,
  CANDIDATOS_POR_DATA,
  EXCLUIR_AREAS,
  avaliarFamoso,
  selecionarFamosos,
} = require("./lib/filtro-famosos.cjs");
const {
  aplicarAreasCuradas,
  areaDaOcupacao,
  deduplicarGlobal,
  escolherOcupacao,
  filtrarDatasBestRank,
  limparTextoPreservandoAcentos,
  nomeNormalizado,
  validarAreasCuradas,
} = require("./lib/processar-famosos.cjs");

const RAIZ = path.resolve(__dirname, "../..");
const CAMINHO_JSON = path.join(RAIZ, "web/src/data/famosos.json");
const CAMINHO_BLOQUEADOS = path.join(RAIZ, "web/src/data/famosos-bloqueados.json");
const CAMINHO_AREAS_CURADAS = path.join(RAIZ, "web/src/data/famosos-areas-curadas.json");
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

function parseDob(dobStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T/.exec(String(dobStr || ""));
  if (!m) return null;
  const ano = Number(m[1]);
  if (ano < 1600 || ano > 2000) return null;
  return { ano, chave: `${m[2]}-${m[3]}` };
}

function bindingsParaRegistros(bindings) {
  const lista = [];
  for (const b of bindings || []) {
    const qid = extrairQid(b.item?.value);
    const parsed = parseDob(b.dob?.value);
    const sitelinks = Number(b.sitelinks?.value || 0);
    if (!qid || !parsed) continue;
    lista.push({
      qid,
      ano: parsed.ano,
      chave: parsed.chave,
      rank: b.rank?.value || "normal",
      precisao: 11,
      sitelinks,
    });
  }
  return lista;
}

async function coletarCandidatosPorFaixa() {
  const todosRegistros = [];

  for (const [ini, fim] of FAIXAS_ANO) {
    console.log(`Consultando faixa v3 ${ini}-${fim}...`);
    const raw = await carregarComCache(`faixa-v3-${ini}-${fim}.json`, () =>
      `
SELECT ?item ?dob ?rank ?sitelinks WHERE {
  ?item wdt:P31 wd:Q5 ;
        wikibase:sitelinks ?sitelinks ;
        p:P569 ?stmt .
  ?stmt a wikibase:BestRank ;
        wikibase:rank ?rank ;
        psv:P569 [ wikibase:timeValue ?dob ; wikibase:timePrecision 11 ] .
  FILTER(?sitelinks >= 40)
  FILTER(?dob >= "${ini}-01-01T00:00:00Z"^^xsd:dateTime && ?dob < "${fim}-01-01T00:00:00Z"^^xsd:dateTime)
}
`.trim(),
    );
    todosRegistros.push(...bindingsParaRegistros(raw.results?.bindings));
  }
  const filtrados = filtrarDatasBestRank(todosRegistros);
  const porData = new Map();
  for (const { chave } of todasAsDatas()) {
    porData.set(chave, filtrados.get(chave) || new Map());
  }
  return deduplicarGlobal(porData);
}

async function completarDatasComPoucos(porData) {
  const registrosExtras = [];
  for (const { mes, dia, chave } of todasAsDatas()) {
    const mapa = porData.get(chave);
    if (mapa.size >= CANDIDATOS_POR_DATA) continue;
    console.log(`Completando data v3 ${chave} (atual ${mapa.size})...`);
    const raw = await carregarComCache(`rara-v3-${chave}.json`, () =>
      `
SELECT ?item ?dob ?rank ?sitelinks WHERE {
  ?item wdt:P31 wd:Q5 ;
        wikibase:sitelinks ?sitelinks ;
        p:P569 ?stmt .
  ?stmt a wikibase:BestRank ;
        wikibase:rank ?rank ;
        psv:P569 [ wikibase:timeValue ?dob ; wikibase:timePrecision 11 ] .
  FILTER(?sitelinks >= 10)
  FILTER(YEAR(?dob) >= 1600 && YEAR(?dob) <= 2000)
  FILTER(MONTH(?dob) = ${mes} && DAY(?dob) = ${dia})
}
ORDER BY DESC(?sitelinks) ASC(?item)
LIMIT 15
`.trim(),
    );
    registrosExtras.push(...bindingsParaRegistros(raw.results?.bindings));
  }
  return registrosExtras;
}

function criarDetalheVazio(b) {
  return {
    nome: limparTextoPreservandoAcentos(b.itemLabelPt?.value || b.itemLabelEn?.value || ""),
    brasil: b.isBr?.value === "true",
    ocupacoes: [],
    ocupacoesQids: new Set(),
    ocupacoesRotulos: new Set(),
    cargosQids: new Set(),
    cargosRotulos: new Set(),
    condenacoes: new Set(),
    acusacoes: new Set(),
    partidosOrgsQids: new Set(),
    partidosOrgsRotulos: new Set(),
  };
}

function acumularOcupacao(det, b) {
  const occQid = extrairQid(b.occ?.value);
  if (!occQid) return;
  const labelPt = limparTextoPreservandoAcentos(b.occLabelPt?.value || "");
  const labelEn = limparTextoPreservandoAcentos(b.occLabelEn?.value || "");
  if (labelPt) det.ocupacoesRotulos.add(labelPt);
  if (labelEn) det.ocupacoesRotulos.add(labelEn);
  if (det.ocupacoesQids.has(occQid)) return;
  det.ocupacoesQids.add(occQid);
  det.ocupacoes.push({
    qid: occQid,
    labelPt,
    labelEn,
    rank: b.occRank?.value || "normal",
    sitelinks: Number(b.occSitelinks?.value || 0),
  });
}

function acumularRisco(det, b) {
  const tipo = b.tipo?.value;
  const val = extrairQid(b.val?.value);
  if (!val) return;
  const lblPt = limparTextoPreservandoAcentos(b.lblPt?.value || "");
  const lblEn = limparTextoPreservandoAcentos(b.lblEn?.value || "");
  if (tipo === "cond") det.condenacoes.add(val);
  if (tipo === "acus") det.acusacoes.add(val);
  if (tipo === "cargo") {
    det.cargosQids.add(val);
    if (lblPt) det.cargosRotulos.add(lblPt);
    if (lblEn) det.cargosRotulos.add(lblEn);
  }
  if (tipo === "org") {
    det.partidosOrgsQids.add(val);
    if (lblPt) det.partidosOrgsRotulos.add(lblPt);
    if (lblEn) det.partidosOrgsRotulos.add(lblEn);
  }
}

async function buscarDetalhesEmLote(qids) {
  const detalhes = new Map();
  const tamanhoLote = 150;
  for (let i = 0; i < qids.length; i += tamanhoLote) {
    const lote = qids.slice(i, i + tamanhoLote);
    const values = lote.map((q) => `wd:${q}`).join(" ");
    console.log(`Buscando detalhes v3 lote ${i / tamanhoLote + 1}/${Math.ceil(qids.length / tamanhoLote)}...`);
    const rawOcc = await carregarComCache(`detalhes-v3-occ-${i}.json`, () =>
      `
SELECT ?item ?itemLabelPt ?itemLabelEn ?occ ?occRank ?occSitelinks ?occLabelPt ?occLabelEn ?isBr WHERE {
  VALUES ?item { ${values} }
  OPTIONAL { ?item rdfs:label ?itemLabelPt FILTER(LANG(?itemLabelPt) = 'pt') }
  OPTIONAL { ?item rdfs:label ?itemLabelEn FILTER(LANG(?itemLabelEn) = 'en') }
  OPTIONAL {
    ?item p:P106 ?occStmt .
    ?occStmt ps:P106 ?occ ; wikibase:rank ?occRank .
    FILTER(?occRank != wikibase:DeprecatedRank)
    OPTIONAL { ?occ wikibase:sitelinks ?occSitelinks }
    OPTIONAL { ?occ rdfs:label ?occLabelPt FILTER(LANG(?occLabelPt) = 'pt') }
    OPTIONAL { ?occ rdfs:label ?occLabelEn FILTER(LANG(?occLabelEn) = 'en') }
  }
  BIND(EXISTS { ?item wdt:P27 wd:Q155 } AS ?isBr)
}
`.trim(),
    );
    for (const b of rawOcc.results?.bindings || []) {
      const qid = extrairQid(b.item?.value);
      if (!qid) continue;
      if (!detalhes.has(qid)) detalhes.set(qid, criarDetalheVazio(b));
      acumularOcupacao(detalhes.get(qid), b);
    }

    const rawRisco = await carregarComCache(`detalhes-v3-risco-${i}.json`, () =>
      `
SELECT ?item ?tipo ?val ?lblPt ?lblEn WHERE {
  VALUES ?item { ${values} }
  {
    ?item wdt:P39 ?val . BIND("cargo" AS ?tipo)
    OPTIONAL { ?val rdfs:label ?lblPt FILTER(LANG(?lblPt) = 'pt') }
    OPTIONAL { ?val rdfs:label ?lblEn FILTER(LANG(?lblEn) = 'en') }
  } UNION {
    ?item wdt:P1399 ?val . BIND("cond" AS ?tipo)
  } UNION {
    ?item wdt:P1595 ?val . BIND("acus" AS ?tipo)
  } UNION {
    ?item (wdt:P102|wdt:P463) ?val . BIND("org" AS ?tipo)
    OPTIONAL { ?val rdfs:label ?lblPt FILTER(LANG(?lblPt) = 'pt') }
    OPTIONAL { ?val rdfs:label ?lblEn FILTER(LANG(?lblEn) = 'en') }
  }
}
`.trim(),
    );
    for (const b of rawRisco.results?.bindings || []) {
      const qid = extrairQid(b.item?.value);
      const det = qid ? detalhes.get(qid) : null;
      if (det) acumularRisco(det, b);
    }
  }
  return detalhes;
}

function areaDominante(lista, minimo = MINIMO_AREA) {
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
  if (empate || max < minimo) return null;
  return melhor;
}

function normalizarCurada(lista) {
  return lista.map((p) => ({
    nome: p.nome,
    ano: p.ano,
    ...(p.brasil ? { brasil: true } : {}),
    area: p.area || OCUPACAO_CURADA_PARA_AREA[p.ocupacao] || "outros",
  }));
}

const DIST_ANTES = new Map([
  ["literatura", 393],
  ["cinema-tv", 309],
  ["outros", 144],
  ["ciencia", 131],
  ["musica", 63],
  ["esporte", 44],
  ["desenho-artes", 9],
  ["politica", 5],
  ["culinaria", 0],
]);

function resumirTabela(tabela) {
  const chaves = Object.keys(tabela).sort();
  let totalPessoas = 0, brasileiros = 0;
  const menosDe3 = [], dominantes2 = [], dominantes3 = [];
  const porArea = new Map();

  for (const ch of chaves) {
    const lista = tabela[ch];
    totalPessoas += lista.length;
    if (lista.length < 3) menosDe3.push(`${ch} (${lista.length})`);
    for (const p of lista) {
      if (p.brasil) brasileiros++;
      const a = p.area || "outros";
      porArea.set(a, (porArea.get(a) || 0) + 1);
    }
    const dom2 = areaDominante(lista, 2);
    if (dom2) dominantes2.push(`${ch} -> ${dom2}`);
    const dom3 = areaDominante(lista, 3);
    if (dom3) dominantes3.push(`${ch} -> ${dom3}`);
  }
  return { chaves, totalPessoas, brasileiros, menosDe3, porArea, dominantes2, dominantes3 };
}

function formatarPessoaLinha(_ch, p) {
  return `${p.nome} (${p.ano}, ${p.area}${p.brasil ? ", BR" : ""})`;
}

function gerarRelatorio(tabela, excluidosTodos, curadasRejeitadas, divergencias, outrasPorPessoa) {
  const r = resumirTabela(tabela);
  const todasAreas = [...new Set([...DIST_ANTES.keys(), ...r.porArea.keys()])];
  todasAreas.sort((a, b) => (r.porArea.get(b) || 0) - (r.porArea.get(a) || 0));

  return [
    "# Revisao da tabela de famosos (366 datas, T26.5.2)",
    "",
    `- **Total de datas:** ${r.chaves.length}`,
    `- **Total de pessoas:** ${r.totalPessoas}`,
    `- **Datas curadas preservadas:** ${CURADAS_CHAVES.size}`,
    `- **Brasileiros (\`brasil: true\`):** ${r.brasileiros}`,
    `- **Datas com menos de 3 pessoas apos filtro:** ${r.menosDe3.length} (${r.menosDe3.length > 0 ? r.menosDe3.join(", ") : "nenhuma"})`,
    `- **Datas com area dominante (\`MINIMO_AREA = 2\`, atual em \`config.ts\`):** ${r.dominantes2.length} (antes: 204)`,
    `- **Datas com area dominante (\`MINIMO_AREA = 3\`):** ${r.dominantes3.length} (antes: 28)`,
    `- **Total de candidatos excluidos pelo filtro:** ${excluidosTodos.length}`,
    "",
    "## Distribuicao por area (ANTES x DEPOIS)",
    "",
    "| Area | Antes (T26.5.1) | Depois (T26.5.2) | Diferenca |",
    "|---|---|---|---|",
    ...todasAreas.map((a) => {
      const ant = DIST_ANTES.get(a) || 0;
      const dep = r.porArea.get(a) || 0;
      const diff = dep - ant;
      return `| ${a} | ${ant} | ${dep} | ${diff >= 0 ? "+" + diff : diff} |`;
    }),
    "",
    "## Entradas curadas de politica (5 curadas; nao alteradas; decisao do dono)",
    "",
    "Observacao: **Getulio Vargas** e **Jacques Chirac** nao foram reconhecidos por `condenacao-P1399` nem por `cargo-ou-ocupacao-bloqueada` porque entradas curadas sao avaliadas offline sem consultar QID/P1399/P106 completos na Wikidata; caem no filtro apenas por `area-excluida` (`politica`).",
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
    "## Datas com area dominante (MINIMO_AREA = 2)",
    "",
    ...r.dominantes2.map((d) => `- ${d}`),
    "",
    "## Divergencias nas 20 datas curadas (nao alteradas)",
    "",
    ...(divergencias.length > 0 ? divergencias.map((d) => `- ${d}`) : ["- Nenhuma."]),
    "",
    "## Tabela completa para conferencia (somente nome, ano e area; T26.5.1)",
    "",
    "| Data | Pessoas (nome / ano / area) |",
    "|---|---|",
    ...r.chaves.map((ch) => {
      const desc = tabela[ch].map((p) => formatarPessoaLinha(ch, p)).join("; ");
      return `| ${ch} | ${desc} |`;
    }),
    "",
  ].join("\n");
}

function carregarAreasCuradas(caminho = CAMINHO_AREAS_CURADAS) {
  if (!fs.existsSync(caminho)) {
    throw new Error(`Mapa de areas curadas nao encontrado: ${caminho}`);
  }
  const mapa = JSON.parse(fs.readFileSync(caminho, "utf8"));
  return validarAreasCuradas(mapa, AREAS_PERMITIDAS);
}

function coletarNomesCurados(existentes) {
  const nomesGlobais = new Set();
  for (const ch of CURADAS_CHAVES) {
    for (const p of existentes[ch] || []) nomesGlobais.add(nomeNormalizado(p.nome));
  }
  return nomesGlobais;
}

function criarCandidato(cand, det, escolhida) {
  return {
    qid: cand.qid,
    nome: det.nome,
    ano: cand.ano,
    ocupacao: escolhida.nome,
    outrasOcupacoes: escolhida.outras,
    area: areaDaOcupacao(escolhida, QID_PARA_AREA),
    ...(det.brasil ? { brasil: true } : {}),
    ocupacoesQids: [...det.ocupacoesQids],
    ocupacoesRotulos: [...det.ocupacoesRotulos],
    cargosQids: [...det.cargosQids],
    cargosRotulos: [...det.cargosRotulos],
    condenacoes: [...det.condenacoes],
    acusacoes: [...det.acusacoes],
    partidosOrgsQids: [...det.partidosOrgsQids],
    partidosOrgsRotulos: [...det.partidosOrgsRotulos],
  };
}

function candidatoAceitoParaLista(chave, det, nomesVistos, nomesGlobais) {
  if (!det || !det.nome) return false;
  const norm = nomeNormalizado(det.nome);
  if (nomesVistos.has(norm)) return false;
  if (!CURADAS_CHAVES.has(chave) && nomesGlobais.has(norm)) return false;
  nomesVistos.add(norm);
  return true;
}

function montarCandidatosDaData(chave, candidatosTop, detalhes, nomesGlobais) {
  const candidatos = [];
  const nomesVistos = new Set();
  const semPt = [];
  for (const cand of candidatosTop || []) {
    const det = detalhes.get(cand.qid);
    if (!candidatoAceitoParaLista(chave, det, nomesVistos, nomesGlobais)) continue;
    const escolhida = escolherOcupacao(det.ocupacoes);
    if (!escolhida) {
      semPt.push({ qid: cand.qid, nome: det.nome, motivo: "sem-ocupacao-pt" });
      continue;
    }
    candidatos.push(criarCandidato(cand, det, escolhida));
  }
  return { candidatos, semPt };
}

function processarDataCurada(chave, listaCurada, daWikidata, bloqueados, curadasRejeitadas, divergencias) {
  const curada = normalizarCurada(listaCurada);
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
  return curada;
}

function montarTabelaGerada({ chaves, topPorData, detalhes, existentes, bloqueados, areasCuradas }) {
  const tabelaAntes = {};
  const excluidosTodos = [];
  const curadasRejeitadas = [];
  const divergencias = [];
  const outrasPorPessoa = new Map();
  const nomesGlobais = coletarNomesCurados(existentes);

  for (const chave of chaves) {
    const { candidatos, semPt } = montarCandidatosDaData(chave, topPorData.get(chave), detalhes, nomesGlobais);
    const { aceitos, excluidos } = selecionarFamosos(candidatos, bloqueados, 3, EXCLUIR_AREAS);
    const daWikidata = aceitos.map((p) => ({
      nome: p.nome,
      ano: p.ano,
      ...(p.brasil ? { brasil: true } : {}),
      area: p.area,
    }));

    if (CURADAS_CHAVES.has(chave)) {
      tabelaAntes[chave] = processarDataCurada(
        chave,
        existentes[chave],
        daWikidata,
        bloqueados,
        curadasRejeitadas,
        divergencias,
      );
    } else {
      tabelaAntes[chave] = daWikidata;
      for (const p of daWikidata) nomesGlobais.add(nomeNormalizado(p.nome));
      for (const p of aceitos) outrasPorPessoa.set(`${chave}|${p.nome}`, p.outrasOcupacoes || []);
      for (const ex of [...semPt, ...excluidos]) excluidosTodos.push({ data: chave, ...ex });
    }
  }

  const tabelaOrdenada = aplicarAreasCuradas(tabelaAntes, areasCuradas, AREAS_PERMITIDAS);
  return {
    tabelaAntes,
    tabelaOrdenada,
    excluidosTodos,
    curadasRejeitadas,
    divergencias,
    outrasPorPessoa,
  };
}

function lerJsonOuPadrao(caminho, padrao) {
  return fs.existsSync(caminho) ? JSON.parse(fs.readFileSync(caminho, "utf8")) : padrao;
}

function mesclarExtras(porDataBase, extras) {
  if (extras.length === 0) return;
  const porDataExtras = filtrarDatasBestRank(extras);
  for (const [ch, mapa] of porDataExtras.entries()) {
    const dest = porDataBase.get(ch);
    for (const [q, item] of mapa.entries()) {
      if (!dest.has(q) || dest.get(q).sitelinks < item.sitelinks) dest.set(q, item);
    }
  }
}

function selecionarTopPorData(porData) {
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
  return { topPorData, todosQids };
}

async function main() {
  fs.mkdirSync(CAMINHO_CACHE, { recursive: true });
  fs.mkdirSync(path.dirname(CAMINHO_RELATORIO), { recursive: true });

  const existentes = lerJsonOuPadrao(CAMINHO_JSON, {});
  const bloqueados = lerJsonOuPadrao(CAMINHO_BLOQUEADOS, []);
  const areasCuradas = carregarAreasCuradas(CAMINHO_AREAS_CURADAS);

  const porDataBase = await coletarCandidatosPorFaixa();
  mesclarExtras(porDataBase, await completarDatasComPoucos(porDataBase));
  const porData = deduplicarGlobal(porDataBase);
  const { topPorData, todosQids } = selecionarTopPorData(porData);

  const detalhes = await buscarDetalhesEmLote([...todosQids].sort());
  const {
    tabelaOrdenada,
    excluidosTodos,
    curadasRejeitadas,
    divergencias,
    outrasPorPessoa,
  } = montarTabelaGerada({
    chaves: todasAsDatas().map((d) => d.chave),
    topPorData,
    detalhes,
    existentes,
    bloqueados,
    areasCuradas,
  });

  fs.writeFileSync(CAMINHO_JSON, JSON.stringify(tabelaOrdenada, null, 2) + "\n", "utf8");
  fs.writeFileSync(
    CAMINHO_RELATORIO,
    gerarRelatorio(tabelaOrdenada, excluidosTodos, curadasRejeitadas, divergencias, outrasPorPessoa),
    "utf8",
  );
  console.log(
    `Concluido: ${Object.keys(tabelaOrdenada).length} datas, ${excluidosTodos.length} excluidos.`,
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  carregarAreasCuradas,
  gerarRelatorio,
  montarTabelaGerada,
};
