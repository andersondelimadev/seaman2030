// Funcoes puras de processamento de datas, deduplicacao e ocupacao (T26.5).
// Sem rede e testaveis offline com fixtures.

function nomeNormalizado(nome) {
  return String(nome || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function limparTextoPreservandoAcentos(str) {
  return String(str || "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s.'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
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

function compararOcupacoes(a, b) {
  const diffRank = rankNivel(b.rank) - rankNivel(a.rank);
  if (diffRank !== 0) return diffRank;
  const diffLinks = (b.sitelinks || 0) - (a.sitelinks || 0);
  if (diffLinks !== 0) return diffLinks;
  return String(a.qid || "").localeCompare(String(b.qid || ""));
}

function rotuloQualquer(o) {
  return limparTextoPreservandoAcentos(o.labelPt || o.labelEn || o.qid || "");
}

function escolherOcupacao(ocupacoes) {
  const ordenadas = [...(ocupacoes || [])].sort(compararOcupacoes);
  const idx = ordenadas.findIndex((o) => limparTextoPreservandoAcentos(o.labelPt || "") !== "");
  if (idx < 0) return null;

  const escolhida = ordenadas[idx];
  const outras = ordenadas
    .filter((_, i) => i !== idx)
    .map(rotuloQualquer)
    .filter(Boolean);

  return {
    qid: escolhida.qid,
    nome: limparTextoPreservandoAcentos(escolhida.labelPt),
    outras,
  };
}

function areaDaOcupacao(escolhida, mapaArea) {
  if (!escolhida || !escolhida.qid) return "outros";
  return mapaArea[escolhida.qid] || "outros";
}

function validarEntradaAreaCurada(nome, area, areasPermitidas) {
  if (typeof nome !== "string" || nome.trim().length === 0) {
    throw new Error("Nome invalido no mapa de areas curadas.");
  }
  if (typeof area !== "string" || !areasPermitidas.has(area)) {
    throw new Error(`Area invalida no mapa de areas curadas para "${nome}": "${area}".`);
  }
}

function validarAreasCuradas(mapa, areasPermitidas) {
  if (!mapa || typeof mapa !== "object" || Array.isArray(mapa)) {
    throw new Error("Mapa de areas curadas deve ser um objeto JSON { nome: area }.");
  }
  const entradas = Object.entries(mapa);
  if (entradas.length === 0) {
    throw new Error("Mapa de areas curadas nao pode estar vazio.");
  }
  for (const [nome, area] of entradas) {
    validarEntradaAreaCurada(nome, area, areasPermitidas);
  }
  return mapa;
}

function aplicarAreasNaLista(lista, mapa, encontrados) {
  return (lista || []).map((p) => {
    if (!Object.prototype.hasOwnProperty.call(mapa, p.nome)) return { ...p };
    encontrados.add(p.nome);
    return { ...p, area: mapa[p.nome] };
  });
}

function aplicarAreasCuradas(tabela, mapa, areasPermitidas) {
  validarAreasCuradas(mapa, areasPermitidas);
  const encontrados = new Set();
  const resultado = {};

  for (const [chave, lista] of Object.entries(tabela || {})) {
    resultado[chave] = aplicarAreasNaLista(lista, mapa, encontrados);
  }

  const faltantes = Object.keys(mapa).filter((nome) => !encontrados.has(nome));
  if (faltantes.length > 0) {
    throw new Error(
      `Nomes do mapa de areas curadas ausentes na tabela (${faltantes.length}): ${faltantes.slice(0, 10).join(", ")}`,
    );
  }
  return resultado;
}

module.exports = {
  aplicarAreasCuradas,
  areaDaOcupacao,
  deduplicarGlobal,
  escolherOcupacao,
  filtrarDatasBestRank,
  limparTextoPreservandoAcentos,
  nomeNormalizado,
  validarAreasCuradas,
};
