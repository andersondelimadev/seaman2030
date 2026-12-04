// Filtro puro de figuras nao controversas para famosos.json (ADR-0029).
// Sem rede e sem efeitos colaterais: testavel offline com fixtures.

const EXCLUIR_AREAS = ["politica"];
const CANDIDATOS_POR_DATA = 15;

const AREAS_PERMITIDAS = new Set([
  "musica",
  "cinema-tv",
  "desenho-artes",
  "culinaria",
  "esporte",
  "ciencia",
  "literatura",
  "politica",
  "outros",
]);

const NOMES_BLOQUEADOS_FIXOS = new Set([
  "adolf hitler",
  "joseph stalin",
  "iosif stalin",
  "benito mussolini",
  "pol pot",
  "heinrich himmler",
  "joseph goebbels",
  "osama bin laden",
  "gurbanguly berdimuhamedow",
]);

// Mapa fixo de QIDs de ocupacao (P106) ou cargo (P39) bloqueados (ADR-0029),
// todos verificados ao vivo na Wikidata (2026-12-04):
const QIDS_BLOQUEADOS_CARGO_OCUPACAO = new Set([
  "Q183318",    // Dictator / ditador
  "Q973658",    // Caudillo / caudilho
  "Q12414919",  // terrorist / terrorista
  "Q21512362",  // jihadist / Jihadista
  "Q2159907",   // criminal / criminoso
  "Q484188",    // serial killer / assassino em serie
  "Q11075015",  // war criminal / criminoso de guerra
  "Q134499738", // Holocaust perpetrator
  "Q162312",    // Reichsfuhrer-SS
  "Q56543065",  // General Emir of Al-Qaeda
]);

// Substrings em rotulos de P106/P39 (EN e PT, minusculas, sem acento), ADR-0029:
const PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO = [
  "perpetrator",
  "terroris",
  "war criminal",
  "criminoso de guerra",
  "dictator",
  "ditador",
  "genocid",
  "nazi",
  "fascis",
  "collaborator",
  "colaboracion",
  "serial killer",
  "assassino em serie",
  "murderer",
];

// Partidos e organizacoes nazistas/fascistas/terroristas (P102/P463),
// verificados ao vivo na Wikidata (2026-12-04):
const QIDS_PARTIDOS_ORG_BLOQUEADOS = new Set([
  "Q7320",      // Nazi Party
  "Q139596",    // National Fascist Party
  "Q2376126",   // Republican Fascist Party
  "Q106547186", // Revolutionary Fascist Party
  "Q601211",    // Fasci Italiani di Combattimento
  "Q631205",    // German Workers' Party
  "Q164866",    // National Socialist Freedom Movement
  "Q44687",     // Schutzstaffel
  "Q43250",     // Gestapo
  "Q150793",    // Sturmabteilung
  "Q153559",    // SD-Hauptamt
  "Q1330482",   // Grand Council of Fascism
  "Q34490",     // Al-Qaeda
]);

function normalizarTexto(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function estaBloqueadoPeloDono(candidato, bloqueados) {
  const lista = Array.isArray(bloqueados) ? bloqueados : [];
  const nomeCand = normalizarTexto(candidato.nome);
  for (const b of lista) {
    if (b.qid && candidato.qid && b.qid === candidato.qid) return true;
    if (b.nome && nomeCand && normalizarTexto(b.nome) === nomeCand) return true;
  }
  return false;
}

function temCargoOuOcupacaoBloqueada(candidato) {
  const todosQids = [
    ...(candidato.ocupacoesQids || []),
    ...(candidato.cargosQids || []),
  ];
  return todosQids.some((qid) => QIDS_BLOQUEADOS_CARGO_OCUPACAO.has(qid));
}

function palavraCombina(rotulo, palavra) {
  if (palavra === "nazi") return /(?:^|[^a-z])(?:neo-?)?nazi(?!onal)/.test(rotulo);
  return rotulo.includes(palavra);
}

function buscarPalavraBloqueada(candidato) {
  const rotulos = [
    ...(candidato.ocupacoesRotulos || []),
    ...(candidato.cargosRotulos || []),
  ].map(normalizarTexto);
  for (const rotulo of rotulos) {
    if (!rotulo) continue;
    const achada = PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO.find((p) => palavraCombina(rotulo, p));
    if (achada) return achada;
  }
  return null;
}

function temPartidoOuOrgBloqueada(candidato) {
  const qids = candidato.partidosOrgsQids || [];
  if (qids.some((qid) => QIDS_PARTIDOS_ORG_BLOQUEADOS.has(qid))) return true;
  const rotulos = (candidato.partidosOrgsRotulos || []).map(normalizarTexto);
  return rotulos.some(
    (r) => palavraCombina(r, "nazi") || r.includes("fascis") || r.includes("al-qaeda"),
  );
}

function avaliarFamoso(candidato, bloqueados, excluirAreas = EXCLUIR_AREAS) {
  if (estaBloqueadoPeloDono(candidato, bloqueados)) {
    return { aceito: false, motivo: "bloqueado-pelo-dono" };
  }
  if (Array.isArray(candidato.condenacoes) && candidato.condenacoes.length > 0) {
    return { aceito: false, motivo: "condenacao-P1399" };
  }
  if (Array.isArray(candidato.acusacoes) && candidato.acusacoes.length > 0) {
    return { aceito: false, motivo: "acusacao-P1595" };
  }
  if (temPartidoOuOrgBloqueada(candidato)) {
    return { aceito: false, motivo: "partido-ou-org-bloqueada" };
  }
  if (temCargoOuOcupacaoBloqueada(candidato)) {
    return { aceito: false, motivo: "cargo-ou-ocupacao-bloqueada" };
  }
  const palavra = buscarPalavraBloqueada(candidato);
  if (palavra) {
    return { aceito: false, motivo: `palavra-chave-bloqueada:${palavra}` };
  }
  if (Array.isArray(excluirAreas) && excluirAreas.includes(candidato.area)) {
    return { aceito: false, motivo: "area-excluida" };
  }
  return { aceito: true };
}

function selecionarFamosos(candidatos, bloqueados, limite = 3, excluirAreas = EXCLUIR_AREAS) {
  const aceitos = [];
  const excluidos = [];

  for (const cand of candidatos) {
    const aval = avaliarFamoso(cand, bloqueados, excluirAreas);
    if (!aval.aceito) {
      excluidos.push({
        qid: cand.qid || "",
        nome: cand.nome,
        motivo: aval.motivo || "rejeitado",
      });
      continue;
    }
    if (aceitos.length < limite) {
      aceitos.push(cand);
    }
  }

  return { aceitos, excluidos };
}

function validarRegistroFinal(chave, p, bloqueados) {
  const erros = [];
  if (!AREAS_PERMITIDAS.has(p.area)) {
    erros.push(`area-invalida:${chave}:${p.nome}:${p.area}`);
  }
  if (estaBloqueadoPeloDono(p, bloqueados)) {
    erros.push(`bloqueado:${chave}:${p.nome}`);
  }
  if (NOMES_BLOQUEADOS_FIXOS.has(normalizarTexto(p.nome))) {
    erros.push(`ditador-fixo:${chave}:${p.nome}`);
  }
  const palavra = buscarPalavraBloqueada({
    ocupacoesRotulos: [p.ocupacao, p.nome].filter(Boolean),
    cargosRotulos: [],
  });
  if (palavra) {
    erros.push(`palavra-chave:${chave}:${p.nome}:${palavra}`);
  }
  return erros;
}

function validarTabelaFamososFinal(tabela, bloqueados) {
  const erros = [];
  for (const [chave, lista] of Object.entries(tabela || {})) {
    for (const p of lista || []) {
      erros.push(...validarRegistroFinal(chave, p, bloqueados));
    }
  }
  return erros;
}

module.exports = {
  AREAS_PERMITIDAS,
  CANDIDATOS_POR_DATA,
  EXCLUIR_AREAS,
  PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO,
  QIDS_BLOQUEADOS_CARGO_OCUPACAO,
  QIDS_PARTIDOS_ORG_BLOQUEADOS,
  avaliarFamoso,
  selecionarFamosos,
  validarTabelaFamososFinal,
};
