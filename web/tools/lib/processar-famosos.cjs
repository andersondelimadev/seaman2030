// Funcoes puras de processamento de datas, deduplicacao e ocupacao (T26.5).
// Sem rede e testaveis offline com fixtures.

function nomeNormalizado(nome) {
  return String(nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function rankNivel(rank) {
  const r = String(rank || "normal").toLowerCase();
  if (r.includes("preferred")) return 2;
  if (r.includes("deprecated")) return 0;
  return 1;
}

function registroValido(r) {
  return (
    r &&
    r.qid &&
    r.chave &&
    r.precisao === 11 &&
    rankNivel(r.rank) > 0 &&
    r.ano >= 1600 &&
    r.ano <= 2000
  );
}

function agruparPorQidMelhorRank(registros) {
  const porQid = new Map();
  for (const r of registros) {
    if (!registroValido(r)) continue;
    const nivel = rankNivel(r.rank);
    const atual = porQid.get(r.qid);
    if (!atual || nivel > atual.nivel) {
      porQid.set(r.qid, { nivel, itens: [r] });
    } else if (nivel === atual.nivel) {
      atual.itens.push(r);
    }
  }
  return porQid;
}

function filtrarDatasBestRank(registros) {
  const porQid = agruparPorQidMelhorRank(registros);
  const porData = new Map();

  for (const { itens } of porQid.values()) {
    for (const r of itens) {
      if (!porData.has(r.chave)) porData.set(r.chave, new Map());
      const mapa = porData.get(r.chave);
      const prev = mapa.get(r.qid);
      if (!prev || prev.sitelinks < r.sitelinks) {
        mapa.set(r.qid, { qid: r.qid, ano: r.ano, sitelinks: r.sitelinks });
      }
    }
  }
  return porData;
}

function deduplicarGlobal(porData) {
  const resultado = new Map();
  const qidsVistos = new Set();
  const chaves = [...porData.keys()].sort();

  for (const ch of chaves) {
    const mapa = new Map();
    const origem = porData.get(ch);
    const itens = [...origem.values()].sort(
      (a, b) => b.sitelinks - a.sitelinks || a.qid.localeCompare(b.qid),
    );
    for (const c of itens) {
      if (qidsVistos.has(c.qid)) continue;
      qidsVistos.add(c.qid);
      mapa.set(c.qid, c);
    }
    resultado.set(ch, mapa);
  }
  return resultado;
}

module.exports = {
  deduplicarGlobal,
  filtrarDatasBestRank,
  nomeNormalizado,
};
