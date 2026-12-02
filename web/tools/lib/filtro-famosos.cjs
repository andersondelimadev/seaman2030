// Filtro puro de figuras nao controversas para famosos.json (ADR-0029).
// Sem rede e sem efeitos colaterais: testavel offline com fixtures.

const EXCLUIR_AREAS = ["politica"];
const CANDIDATOS_POR_DATA = 15;

// Mapa fixo de QIDs de ocupacao (P106) ou cargo (P39) bloqueados (ADR-0029):
// ditador, terrorista, criminoso, serial killer, criminoso de guerra, lider nazista/fascista.
const QIDS_BLOQUEADOS_CARGO_OCUPACAO = new Set([
  "Q183318", // ditador
  "Q1049365", // lider supremo
  "Q154549", // Fuhrer
  "Q207978", // Duce
  "Q2354032", // caudilho
  "Q18074503", // terrorista
  "Q2159907", // criminoso
  "Q484188", // assassino em serie
  "Q10715740", // criminoso de guerra
]);

function normalizarNome(nome) {
  return String(nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function estaBloqueadoPeloDono(candidato, bloqueados) {
  const lista = Array.isArray(bloqueados) ? bloqueados : [];
  const nomeCand = normalizarNome(candidato.nome);
  for (const b of lista) {
    if (b.qid && candidato.qid && b.qid === candidato.qid) return true;
    if (b.nome && nomeCand && normalizarNome(b.nome) === nomeCand) return true;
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

function avaliarFamoso(candidato, bloqueados, excluirAreas = EXCLUIR_AREAS) {
  if (estaBloqueadoPeloDono(candidato, bloqueados)) {
    return { aceito: false, motivo: "bloqueado-pelo-dono" };
  }
  if (Array.isArray(candidato.condenacoes) && candidato.condenacoes.length > 0) {
    return { aceito: false, motivo: "condenacao-P1399" };
  }
  if (temCargoOuOcupacaoBloqueada(candidato)) {
    return { aceito: false, motivo: "cargo-ou-ocupacao-bloqueada" };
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

module.exports = {
  CANDIDATOS_POR_DATA,
  EXCLUIR_AREAS,
  QIDS_BLOQUEADOS_CARGO_OCUPACAO,
  avaliarFamoso,
  selecionarFamosos,
};
