import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import type { Brain, BrainInput } from "../src/brain/brain";
import {
  MODELOS_AREA,
  MODELOS_FAMOSOS,
  montarFalaArea,
  montarFalaFamoso,
  textoDono,
  type AreaComFala,
} from "../src/brain/scenes/falas-famosos";
import { montarComplemento } from "../src/chat/complementos";
import { handleTurn } from "../src/chat/handleTurn";
import bloqueadosJson from "../src/data/famosos-bloqueados.json";
import famososJson from "../src/data/famosos.json";

const require = createRequire(import.meta.url);
const {
  AREAS_PERMITIDAS,
  EXCLUIR_AREAS,
  PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO,
  QIDS_PARTIDOS_ORG_BLOQUEADOS,
  avaliarFamoso,
  selecionarFamosos,
  validarTabelaFamososFinal,
} = require("../tools/lib/filtro-famosos.cjs") as {
  AREAS_PERMITIDAS: ReadonlySet<string>;
  EXCLUIR_AREAS: readonly string[];
  PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO: readonly string[];
  QIDS_PARTIDOS_ORG_BLOQUEADOS: ReadonlySet<string>;
  avaliarFamoso: (
    c: Record<string, unknown>,
    b: readonly { qid?: string; nome?: string; motivo?: string }[],
    e?: readonly string[],
  ) => { aceito: boolean; motivo?: string };
  selecionarFamosos: (
    c: readonly Record<string, unknown>[],
    b: readonly { qid?: string; nome?: string; motivo?: string }[],
    limite?: number,
    e?: readonly string[],
  ) => { aceitos: Record<string, unknown>[]; excluidos: { qid: string; nome: string; motivo: string }[] };
  validarTabelaFamososFinal: (
    tabela: Record<string, readonly Record<string, unknown>[]>,
    bloqueados: readonly { qid?: string; nome?: string }[],
  ) => string[];
};
const {
  aplicarAreasCuradas,
  areaDaOcupacao,
  deduplicarGlobal,
  escolherOcupacao,
  filtrarDatasBestRank,
  limparTextoPreservandoAcentos,
  validarAreasCuradas,
} = require("../tools/lib/processar-famosos.cjs") as {
  aplicarAreasCuradas: (
    tabela: Record<string, readonly { nome: string; ano: number; area: string; brasil?: boolean }[]>,
    mapa: Record<string, string>,
    areasPermitidas: ReadonlySet<string>,
  ) => Record<string, { nome: string; ano: number; area: string; brasil?: boolean }[]>;
  filtrarDatasBestRank: (
    regs: readonly { qid: string; ano: number; chave: string; rank: string; precisao: number; sitelinks: number }[],
  ) => Map<string, Map<string, { qid: string; ano: number; sitelinks: number }>>;
  deduplicarGlobal: (
    porData: Map<string, Map<string, { qid: string; ano: number; sitelinks: number }>>,
    qidsBloqueadosFixos?: ReadonlySet<string>,
  ) => Map<string, Map<string, { qid: string; ano: number; sitelinks: number }>>;
  limparTextoPreservandoAcentos: (s: string) => string;
  escolherOcupacao: (
    occs: readonly { qid: string; labelPt?: string; labelEn?: string; rank?: string; sitelinks?: number }[],
  ) => { qid: string; nome: string; outras: string[] } | null;
  areaDaOcupacao: (escolhida: { qid: string } | null, mapa: Record<string, string>) => string;
  validarAreasCuradas: (
    mapa: Record<string, string>,
    areasPermitidas: ReadonlySet<string>,
  ) => Record<string, string>;
};
import { MINIMO_AREA } from "../src/domain/config";
import {
  AREAS_TODAS,
  EXPRESSOES_AREA,
  areaDominante,
  escolherFamoso,
  expressaoDaArea,
  validarExpressoesArea,
  type Area,
  type Pessoa,
  type TabelaFamosos,
} from "../src/domain/famosos";
import { validarFala } from "../src/domain/guard";
import { mulberry32 } from "../src/domain/rng";

const TABELA: TabelaFamosos = famososJson;
const HOJE = { ano: 2026, mes: 11, dia: 29 };

function espiao() {
  const reply = vi.fn(async (_i: BrainInput) => ({ fala: "ok", origem: "roteiro" as const }));
  const brain: Brain = { reply };
  return { brain, reply };
}

describe("escolherFamoso (ADR-0018)", () => {
  it("29/02 existe e devolve pessoa de forma deterministica", () => {
    const a = escolherFamoso(29, 2, mulberry32(1), [], TABELA);
    const b = escolherFamoso(29, 2, mulberry32(1), [], TABELA);
    expect(a).not.toBeNull();
    expect(a).toEqual(b);
  });

  it("dia sem dado devolve null sem quebrar", () => {
    expect(escolherFamoso(15, 3, mulberry32(1), [], {})).toBeNull();
  });

  it("nunca repete na mesma sessao enquanto houver opcao", () => {
    const usados: string[] = [];
    const escolhidos: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = escolherFamoso(15, 3, mulberry32(1), usados, TABELA);
      expect(p).not.toBeNull();
      usados.push(p!.nome);
      escolhidos.push(p!.nome);
    }
    expect(new Set(escolhidos).size).toBe(3);
    expect(escolherFamoso(15, 3, mulberry32(1), usados, TABELA)).toBeNull();
  });
});

describe("modelos de fala de famosos e Guard", () => {
  it("textoDono mapeia pai, mae, conjuge e jogador", () => {
    expect(textoDono("pai")).toBe("o seu pai");
    expect(textoDono("mae")).toBe("a sua mãe");
    expect(textoDono("conjuge")).toBe("o seu cônjuge");
    expect(textoDono("jogador")).toBe("você");
  });

  it("toda combinacao de modelo x tom x amostra de pessoas passa no Guard e inclui dono", () => {
    const amostra = [
      ...TABELA["02-29"]!,
      ...TABELA["03-15"]!,
      ...TABELA["06-21"]!,
      ...TABELA["11-29"]!,
    ];
    for (const tom of ["normal", "passivo-agressivo"] as const) {
      expect(MODELOS_FAMOSOS[tom]).toHaveLength(3);
      for (let i = 0; i < 3; i++) {
        const rngFixo = () => i / 3;
        for (const p of amostra) {
          for (const dono of ["você", "o seu pai", "a sua mãe"]) {
            const fala = montarFalaFamoso(p, dono, tom, rngFixo);
            expect(fala).toContain(dono);
            expect(fala).toContain(p.nome);
            expect(fala).not.toMatch(/[{}]/);
            expect(validarFala(fala).ok).toBe(true);
          }
        }
      }
    }
  });
});

describe("integracao de famosos no handleTurn", () => {
  const cenaJogador = {
    id: "nascimento-jogador",
    abertura: "Quando nasceu?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-jogador", tipo: "data-completa" as const, dono: "jogador" as const, obrigatorio: true, idadeMinima: 16 },
    confirmacoes: ["Anotado."],
    recusaIdade: ["Novo demais."],
    repete: [["Diga data."]],
  };
  const cenaPai = {
    id: "nascimento-pai",
    abertura: "E seu pai?",
    neutra: "Certo.",
    reacoes: {},
    campo: { id: "nascimento-pai", tipo: "dia-mes" as const, dono: "pai" as const },
    confirmacoes: ["Anotado."],
    semDado: ["Sem problema."],
    repete: [["Diga dia e mes."]],
  };

  it("anexa fala do famoso na confirmacao de data valida (usando so dia e mes)", async () => {
    const { brain, reply } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala.startsWith("Anotado.")).toBe(true);
    expect(r.famosoUsado).toBeDefined();
    expect(r.fala).toContain(r.famosoUsado!);
    expect(r.fala).toContain("você");
    expect(validarFala(r.fala).ok).toBe(true);
    expect(reply).not.toHaveBeenCalled();
  });

  it("usa 'o seu pai' como dono na cena nascimento-pai", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1960" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toContain("o seu pai");
  });

  it("dia sem dado faz fallback limpo sem famoso", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: {} },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toBe("Anotado.");
    expect(r.famosoUsado).toBeUndefined();
  });

  it("sem deps.tabelaFamosos nao anexa famoso (injecao obrigatoria)", async () => {
    const { brain } = espiao();
    const r = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1) },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(r.avancou).toBe(true);
    expect(r.fala).toBe("Anotado.");
    expect(r.famosoUsado).toBeUndefined();
  });

  it("respeita famososUsados para nao repetir na mesma sessao", async () => {
    const { brain } = espiao();
    const r1 = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    const r2 = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03" },
      { famososUsados: [r1.famosoUsado!] },
    );
    expect(r2.famosoUsado).toBeDefined();
    expect(r2.famosoUsado).not.toBe(r1.famosoUsado);
  });

  it("menor bloqueado, recusa e desconhecido nao geram famoso", async () => {
    const { brain, reply } = espiao();
    const menor = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/2015" },
    );
    expect(menor.bloqueado).toBe(true);
    expect(menor.fala).toBe("Novo demais.");
    expect(menor.famosoUsado).toBeUndefined();

    const desc = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "não sei" },
    );
    expect(desc.fala).toBe("Sem problema.");
    expect(desc.famosoUsado).toBeUndefined();

    const rec = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "prefiro não dizer" },
    );
    expect(rec.fala).toBe("Sem problema.");
    expect(rec.famosoUsado).toBeUndefined();
    expect(reply).not.toHaveBeenCalled();
  });

  it("teste-armadilha: Brain nunca recebe nome de famoso nem data", async () => {
    const { brain, reply } = espiao();
    await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    expect(reply).not.toHaveBeenCalled();
  });

  it("aniversario do jogador em data com area dominante (08/01 musica) gera comentario de area; em data sem dominante nao gera", async () => {
    const { brain } = espiao();
    const comDom = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "08/01/1995" },
    );
    expect(comDom.avancou).toBe(true);
    const falasMusica = MODELOS_AREA.normal.musica.map((fn) => fn("você"));
    expect(falasMusica.some((f) => comDom.fala.includes(f))).toBe(true);
    expect(validarFala(comDom.fala).ok).toBe(true);

    // 01/01 tem literatura=2? Vamos usar uma data sem dominante da tabela (ex.: 15/03 tem cinema-tv=1, musica=1 -> null? Vamos verificar 15/03)
    const semDomTabela: TabelaFamosos = {
      "15-03": [],
      "03-15": [
        { nome: "Pessoa A", ano: 1970, area: "cinema-tv" },
        { nome: "Pessoa B", ano: 1975, area: "musica" },
        { nome: "Pessoa C", ano: 1980, area: "literatura" },
      ],
    };
    const semDom = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: semDomTabela },
      { apelido: "D", mensagem: "15/03/1995" },
    );
    const todasFalasArea = Object.values(MODELOS_AREA.normal)
      .flat()
      .map((fn) => fn("você"));
    expect(todasFalasArea.some((f) => semDom.fala.includes(f))).toBe(false);
  });

  it("dono pai/mae/conjuge nao gera comentario de area; nao repete na mesma sessao; deterministico", async () => {
    const { brain } = espiao();
    const pai = await handleTurn(
      { brain, scene: cenaPai, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "08/01/1960" },
    );
    const falasMusicaPai = MODELOS_AREA.normal.musica.map((fn) => fn("o seu pai"));
    expect(falasMusicaPai.some((f) => pai.fala.includes(f))).toBe(false);

    // Nao repete na mesma sessao quando famososUsados ja contem pessoa da data
    const segunda = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(1), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "08/01/1995" },
      { famososUsados: [TABELA["01-08"]![0]!.nome] },
    );
    const falasMusicaJog = MODELOS_AREA.normal.musica.map((fn) => fn("você"));
    expect(falasMusicaJog.some((f) => segunda.fala.includes(f))).toBe(false);

    // Usa lista COMPLETA da data (nao so disponiveis em jaUsados) quando jaComentouArea=false
    const compListaCompleta = montarComplemento({
      falaBase: "Anotado.",
      campo: cenaJogador.campo,
      valor: { dia: 8, mes: 1, ano: 1995 },
      tom: "normal",
      rng: mulberry32(1),
      tabelaFamosos: TABELA,
      famososUsados: ["David Bowie"],
      jaComentouArea: false,
    });
    expect(falasMusicaJog.some((f) => compListaCompleta.fala.includes(f))).toBe(true);

    // Determinismo para mesma semente
    const d1 = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(7), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "08/01/1995" },
    );
    const d2 = await handleTurn(
      { brain, scene: cenaJogador, hoje: HOJE, rng: mulberry32(7), tabelaFamosos: TABELA },
      { apelido: "D", mensagem: "08/01/1995" },
    );
    expect(d1.fala).toBe(d2.fala);
  });
});

describe("dados reais de famosos.json (366 datas) e Guard completo", () => {
  const CURADAS = new Set([
    "01-01", "01-08", "01-15", "02-11", "02-12", "02-29", "03-12", "03-14",
    "03-15", "04-15", "04-19", "05-10", "06-21", "06-23", "07-06", "08-07",
    "09-07", "10-23", "11-29", "12-10",
  ]);
  const DIAS_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  it("tem exatamente 366 chaves MM-DD validas (inclui 02-29, sem 02-30/04-31), 1 a 3 pessoas, nomes unicos e anos validos", () => {
    const chavesEsperadas: string[] = [];
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= DIAS_MES[m - 1]!; d++) {
        chavesEsperadas.push(`${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
      }
    }
    const chavesReais = Object.keys(TABELA).sort();
    expect(chavesReais).toHaveLength(366);
    expect(chavesReais).toEqual(chavesEsperadas);
    expect(TABELA["02-29"]).toBeDefined();
    expect(TABELA["02-30"]).toBeUndefined();
    expect(TABELA["04-31"]).toBeUndefined();

    for (const ch of chavesReais) {
      const lista = TABELA[ch]!;
      expect(lista.length).toBeGreaterThanOrEqual(1);
      expect(lista.length).toBeLessThanOrEqual(3);
      const nomes = lista.map((p) => p.nome);
      expect(new Set(nomes).size).toBe(nomes.length);

      for (const p of lista) {
        expect(p.nome.trim().length).toBeGreaterThan(0);
        expect("ocupacao" in p).toBe(false);
        expect(AREAS_TODAS).toContain(p.area);
        if (CURADAS.has(ch)) {
          expect(p.ano).toBeGreaterThanOrEqual(1400);
          expect(p.ano).toBeLessThanOrEqual(2000);
        } else {
          expect(p.ano).toBeGreaterThanOrEqual(1600);
          expect(p.ano).toBeLessThanOrEqual(2000);
        }
      }
    }
  });

  it("toda fala gerada (todas as pessoas x tons x modelos, mais falas de area) passa pelo Guard", () => {
    const tons = ["normal", "passivo-agressivo"] as const;
    for (const lista of Object.values(TABELA)) {
      for (const p of lista) {
        for (const tom of tons) {
          for (let i = 0; i < MODELOS_FAMOSOS[tom].length; i++) {
            const fala = montarFalaFamoso(p, "você", tom, () => i / MODELOS_FAMOSOS[tom].length);
            expect(validarFala(fala).ok).toBe(true);
          }
        }
      }
    }

    const areas: AreaComFala[] = [
      "musica", "cinema-tv", "desenho-artes", "culinaria",
      "esporte", "ciencia", "literatura", "politica",
    ];
    for (const area of areas) {
      for (const tom of tons) {
        expect(MODELOS_AREA[tom][area]).toHaveLength(3);
        for (let i = 0; i < 3; i++) {
          const fala = montarFalaArea(area, "você", tom, () => i / 3);
          expect(validarFala(fala).ok).toBe(true);
        }
      }
    }
  });
});

describe("areaDominante — fronteiras e propriedade (fast-check)", () => {
  it("fronteiras: 1 -> null, 2 -> area, 3 -> area, empate -> null, outros ignorado", () => {
    const p = (area: Area): Pessoa => ({ nome: area, ano: 1980, area });
    expect(areaDominante([p("musica"), p("outros"), p("outros")], MINIMO_AREA)).toBeNull();
    expect(areaDominante([p("musica"), p("musica"), p("ciencia")], MINIMO_AREA)).toBe("musica");
    expect(areaDominante([p("ciencia"), p("ciencia"), p("ciencia")], MINIMO_AREA)).toBe("ciencia");
    expect(areaDominante([p("musica"), p("musica"), p("ciencia"), p("ciencia")], MINIMO_AREA)).toBeNull();
    expect(areaDominante([p("outros"), p("outros"), p("outros")], MINIMO_AREA)).toBeNull();
  });

  it("propriedade: nunca devolve outros, respeita minimo e e invariante a ordem", () => {
    const genArea = fc.constantFrom<Area>(
      "musica", "cinema-tv", "desenho-artes", "culinaria",
      "esporte", "ciencia", "literatura", "politica", "outros",
    );
    fc.assert(
      fc.property(
        fc.array(genArea, { minLength: 0, maxLength: 8 }),
        fc.integer({ min: 1, max: 4 }),
        (areas, minimo) => {
          const lista: Pessoa[] = areas.map((area, i) => ({
            nome: `P${i}`,
            ano: 1980,
            area,
          }));
          const res = areaDominante(lista, minimo);
          expect(res).not.toBe("outros");
          if (res !== null) {
            const qtd = areas.filter((a) => a === res).length;
            expect(qtd).toBeGreaterThanOrEqual(minimo);
          }
          const invertida = [...lista].reverse();
          expect(areaDominante(invertida, minimo)).toBe(res);
        },
      ),
      { numRuns: 200, seed: 20261202 },
    );
  });
});

describe("filtro de figuras nao controversas (offline com fixtures, ADR-0029)", () => {
  const limpo = (id: number) => ({
    qid: `Q${id}`,
    nome: `Pessoa Limpa ${id}`,
    ano: 1970,
    ocupacao: "cientista",
    area: "ciencia",
    ocupacoesQids: ["Q901"],
    cargosQids: [],
    condenacoes: [],
  });

  it("rejeita P1399, cargo/ocupacao de ditador, area politica (quando em EXCLUIR_AREAS) e bloqueados pelo dono (QID ou nome)", () => {
    expect(avaliarFamoso(limpo(1), [])).toEqual({ aceito: true });

    const condenado = { ...limpo(2), condenacoes: ["Q83267"] };
    expect(avaliarFamoso(condenado, [])).toEqual({ aceito: false, motivo: "condenacao-P1399" });

    const ditadorOcc = { ...limpo(3), ocupacoesQids: ["Q183318"] };
    expect(avaliarFamoso(ditadorOcc, [])).toEqual({
      aceito: false,
      motivo: "cargo-ou-ocupacao-bloqueada",
    });

    const ditadorCargo = { ...limpo(4), cargosQids: ["Q183318"] };
    expect(avaliarFamoso(ditadorCargo, [])).toEqual({
      aceito: false,
      motivo: "cargo-ou-ocupacao-bloqueada",
    });

    const politico = { ...limpo(5), area: "politica" };
    expect(avaliarFamoso(politico, [])).toEqual({ aceito: false, motivo: "area-excluida" });
    expect(avaliarFamoso(politico, [], [])).toEqual({ aceito: true });

    // Lista do dono por QID ou nome vence regra que aceitaria
    const bloqueados = [
      { qid: "Q10", nome: "Outro Nome", motivo: "teste qid" },
      { qid: "Q999", nome: "Pessoa Limpa 11", motivo: "teste nome" },
    ];
    expect(avaliarFamoso(limpo(10), bloqueados)).toEqual({
      aceito: false,
      motivo: "bloqueado-pelo-dono",
    });
    expect(avaliarFamoso(limpo(11), bloqueados)).toEqual({
      aceito: false,
      motivo: "bloqueado-pelo-dono",
    });
  });

  it("fronteira: 15 candidatos com 12 primeiros rejeitados -> 3 ultimos entram; 14 rejeitados -> sai 1 so (nunca completa com rejeitado)", () => {
    const rejeitado = (id: number) => ({ ...limpo(id), area: "politica" });
    const c12 = [
      ...Array.from({ length: 12 }, (_, i) => rejeitado(i + 1)),
      limpo(13),
      limpo(14),
      limpo(15),
    ];
    const r12 = selecionarFamosos(c12, [], 3);
    expect(r12.aceitos.map((p) => p.qid)).toEqual(["Q13", "Q14", "Q15"]);
    expect(r12.excluidos).toHaveLength(12);

    const c14 = [...Array.from({ length: 14 }, (_, i) => rejeitado(i + 1)), limpo(15)];
    const r14 = selecionarFamosos(c14, [], 3);
    expect(r14.aceitos.map((p) => p.qid)).toEqual(["Q15"]);
    expect(r14.excluidos).toHaveLength(14);
  });

  it("rejeita por palavras-chave (EN/PT), P1595 (acusacao) e P102/P463 (partido/org nazista ou fascista)", () => {
    expect(PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO.length).toBeGreaterThanOrEqual(14);
    expect(QIDS_PARTIDOS_ORG_BLOQUEADOS.has("Q7320")).toBe(true); // Nazi Party

    // Palavra-chave em QID fora do mapa fechado
    const porPalavraEn = {
      ...limpo(20),
      ocupacoesQids: ["Q9990001"],
      ocupacoesRotulos: ["Holocaust perpetrator"],
    };
    expect(avaliarFamoso(porPalavraEn, []).aceito).toBe(false);

    const porPalavraPtCargo = {
      ...limpo(21),
      cargosQids: ["Q9990002"],
      cargosRotulos: ["Criminoso de Guerra"],
    };
    expect(avaliarFamoso(porPalavraPtCargo, []).aceito).toBe(false);

    // P1595 (acusacao formal)
    const acusado = { ...limpo(22), acusacoes: ["Q179871"] };
    expect(avaliarFamoso(acusado, [])).toEqual({ aceito: false, motivo: "acusacao-P1595" });

    // P102 / P463 em partido nazista/fascista
    const filiadoQid = { ...limpo(23), partidosOrgsQids: ["Q7320"], partidosOrgsRotulos: ["Nazi Party"] };
    expect(avaliarFamoso(filiadoQid, [])).toEqual({ aceito: false, motivo: "partido-ou-org-bloqueada" });

    const filiadoRotulo = {
      ...limpo(24),
      partidosOrgsQids: ["Q9990003"],
      partidosOrgsRotulos: ["Partido Fascista Local"],
    };
    expect(avaliarFamoso(filiadoRotulo, [])).toEqual({ aceito: false, motivo: "partido-ou-org-bloqueada" });

    // "Accademia Nazionale dei Lincei" nao deve dar falso positivo em "nazi"
    const lincei = {
      ...limpo(25),
      partidosOrgsQids: ["Q338432"],
      partidosOrgsRotulos: ["Accademia Nazionale dei Lincei"],
    };
    expect(avaliarFamoso(lincei, [])).toEqual({ aceito: true });
  });

  it("regressao com fixtures reais (cache detalhes-v2): Himmler e bin Laden rejeitados SEM lista do dono", () => {
    // Extraido de web/tools/.cache-famosos/detalhes-v2-3600.json (Q43067)
    const himmlerReal = {
      qid: "Q43067",
      nome: "Heinrich Himmler",
      ano: 1900,
      ocupacao: "Holocaust perpetrator",
      area: "outros",
      ocupacoesQids: ["Q134499738"],
      ocupacoesRotulos: ["Holocaust perpetrator"],
      cargosQids: ["Q162312", "Q707492", "Q1068918", "Q2855502", "Q17850767", "Q17856046", "Q56598597", "Q104165710"],
      cargosRotulos: [],
      condenacoes: [],
      acusacoes: [],
      partidosOrgsQids: [],
      partidosOrgsRotulos: [],
    };
    expect(avaliarFamoso(himmlerReal, []).aceito).toBe(false);

    // Extraido de web/tools/.cache-famosos/detalhes-v2-500.json (Q1317)
    const binLadenReal = {
      qid: "Q1317",
      nome: "Osama bin Laden",
      ano: 1957,
      ocupacao: "empresario",
      area: "outros",
      ocupacoesQids: ["Q43845", "Q12414919", "Q13582652", "Q21512362", "Q63755054"],
      ocupacoesRotulos: ["businessperson", "empresário", "terrorist", "terrorista", "civil engineer", "jihadist", "building contractor"],
      cargosQids: ["Q56543065"],
      cargosRotulos: [],
      condenacoes: [],
      acusacoes: [],
      partidosOrgsQids: [],
      partidosOrgsRotulos: [],
    };
    expect(avaliarFamoso(binLadenReal, []).aceito).toBe(false);
  });

  it("dados reais: lista de bloqueados nao e vazia (>= 2) e nenhum registro de famosos.json casa com ela", () => {
    const listaBloq = bloqueadosJson as { qid?: string; nome?: string }[];
    expect(listaBloq.length).toBeGreaterThanOrEqual(2);
    expect(listaBloq.some((b) => b.qid === "Q43067")).toBe(true);
    expect(listaBloq.some((b) => b.qid === "Q1317")).toBe(true);

    const CURADAS = new Set([
      "01-01", "01-08", "01-15", "02-11", "02-12", "02-29", "03-12", "03-14",
      "03-15", "04-15", "04-19", "05-10", "06-21", "06-23", "07-06", "08-07",
      "09-07", "10-23", "11-29", "12-10",
    ]);
    const nomesBloq = new Set(
      listaBloq
        .map((b) => (b.nome ?? "").trim().toLowerCase())
        .filter(Boolean),
    );

    for (const [chave, lista] of Object.entries(TABELA)) {
      for (const p of lista) {
        expect(nomesBloq.has(p.nome.trim().toLowerCase())).toBe(false);
        if (!CURADAS.has(chave)) {
          expect(EXCLUIR_AREAS).not.toContain(p.area);
        }
      }
    }
  });

  it("datas best-rank e deduplicacao global: preferred vence normal, deprecated/precisao!=11 descartados, QID em no maximo 1 data", () => {
    const porData = filtrarDatasBestRank([
      { qid: "Q1", ano: 1928, chave: "05-14", rank: "normal", precisao: 11, sitelinks: 100 },
      { qid: "Q1", ano: 1928, chave: "06-14", rank: "preferred", precisao: 11, sitelinks: 100 },
      { qid: "Q2", ano: 1950, chave: "01-01", rank: "deprecated", precisao: 11, sitelinks: 80 },
      { qid: "Q3", ano: 1960, chave: "02-02", rank: "normal", precisao: 9, sitelinks: 90 },
      { qid: "Q4", ano: 1970, chave: "03-03", rank: "normal", precisao: 11, sitelinks: 60 },
      { qid: "Q4", ano: 1970, chave: "04-04", rank: "normal", precisao: 11, sitelinks: 60 },
    ]);
    expect(porData.get("05-14")?.has("Q1") ?? false).toBe(false);
    expect(porData.get("06-14")?.has("Q1")).toBe(true);
    expect(porData.get("01-01")?.has("Q2") ?? false).toBe(false);
    expect(porData.get("02-02")?.has("Q3") ?? false).toBe(false);

    const dedup = deduplicarGlobal(porData);
    const ocorrenciasQ4 = [...dedup.values()].filter((m) => m.has("Q4")).length;
    expect(ocorrenciasQ4).toBe(1);
  });

  it("dados reais: nenhum nome repetido na tabela famosos.json inteira", () => {
    const vistos = new Set<string>();
    const duplicados: string[] = [];
    for (const [chave, lista] of Object.entries(TABELA)) {
      for (const p of lista) {
        const norm = p.nome.trim().toLowerCase();
        if (vistos.has(norm)) duplicados.push(`${chave}:${p.nome}`);
        vistos.add(norm);
      }
    }
    expect(duplicados).toEqual([]);
  });

  it("ocupacao deterministica em pt (preferred > sitelinks > QID), area derivada da escolhida e acentos preservados", () => {
    expect(limparTextoPreservandoAcentos("Czesław Miłosz")).toBe("Czesław Miłosz");
    expect(limparTextoPreservandoAcentos("Molière")).toBe("Molière");
    expect(limparTextoPreservandoAcentos("François   Truffaut")).toBe("François Truffaut");

    // Preferred vence maior sitelinks; sem labelPt e ignorada
    const esc = escolherOcupacao([
      { qid: "Q28389", labelPt: "roteirista", rank: "normal", sitelinks: 90 },
      { qid: "Q1028181", labelPt: "pintor", rank: "preferred", sitelinks: 40 },
      { qid: "Q999999", labelEn: "model only english", rank: "preferred", sitelinks: 200 },
    ]);
    expect(esc).toEqual({ qid: "Q1028181", nome: "pintor", outras: ["model only english", "roteirista"] });
    expect(areaDaOcupacao(esc, { Q28389: "cinema-tv", Q1028181: "desenho-artes" })).toBe("desenho-artes");

    // Empate por sitelinks desempata por QID; sem nenhuma em PT retorna null
    const porSitelinks = escolherOcupacao([
      { qid: "Q900", labelPt: "poeta", rank: "normal", sitelinks: 50 },
      { qid: "Q100", labelPt: "músico", rank: "normal", sitelinks: 80 },
    ]);
    expect(porSitelinks?.nome).toBe("músico");

    const desempateQid = escolherOcupacao([
      { qid: "Q900", labelPt: "poeta", rank: "normal", sitelinks: 50 },
      { qid: "Q100", labelPt: "ator", rank: "normal", sitelinks: 50 },
    ]);
    expect(desempateQid?.nome).toBe("ator");

    expect(
      escolherOcupacao([{ qid: "Q1", labelEn: "actor", rank: "normal", sitelinks: 100 }]),
    ).toBeNull();
  });

  it("(A1) dominio de area em famosos.json e validado (area invalida falha)", () => {
    expect(AREAS_PERMITIDAS.size).toBe(9);
    const errosReais = validarTabelaFamososFinal(TABELA, bloqueadosJson);
    expect(errosReais).toEqual([]);

    const comAreaInvalida = {
      "01-01": [{ nome: "Teste Valido", ano: 1980, area: "inexistente" }],
    };
    expect(validarTabelaFamososFinal(comAreaInvalida, bloqueadosJson).length).toBeGreaterThan(0);
  });

  it("(A2) tabela final e conferida contra famosos-bloqueados.json (QID e nome), palavras-chave e ditadores", () => {
    const listaBloq = bloqueadosJson as { qid?: string; nome?: string }[];
    expect(listaBloq.length).toBeGreaterThanOrEqual(12);
    for (const item of listaBloq) {
      expect(item.qid).toMatch(/^Q\d+$/);
      expect((item.nome ?? "").trim().length).toBeGreaterThan(0);
    }

    expect(
      validarTabelaFamososFinal(
        { "01-01": [{ nome: "Adolf Hitler", ano: 1889, area: "outros" }] },
        listaBloq,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      validarTabelaFamososFinal(
        { "01-01": [{ nome: "Joseph Stalin", ano: 1878, area: "outros" }] },
        listaBloq,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      validarTabelaFamososFinal(
        { "01-01": [{ qid: "Q18637166", nome: "Alias Qualquer", ano: 1986, area: "outros" }] },
        listaBloq,
      ).length,
    ).toBeGreaterThan(0);
  });

  it("(A3) os 10 bloqueados do dono nao aparecem na tabela final famosos.json", () => {
    const proibidos = [
      "andrew tate",
      "mao tse-tung",
      "mao zedong",
      "muammar al-gaddafi",
      "muammar gaddafi",
      "ruhollah khomeini",
      "robert mugabe",
      "aleksandr lukashenko",
      "alexander lukashenka",
      "gurbanguly berdimuhamedow",
      "gurbanguly berdimuhammedow",
      "qassem soleimani",
      "qasem soleimani",
      "leni riefenstahl",
      "mia khalifa",
    ];
    const encontrados: string[] = [];
    for (const [chave, lista] of Object.entries(TABELA)) {
      for (const p of lista) {
        const norm = p.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
        if (proibidos.includes(norm)) encontrados.push(`${chave}:${p.nome}`);
      }
    }
    expect(encontrados).toEqual([]);
  });

  it("(F) tabela EXPRESSOES_AREA cobre todas as areas validas e recusa vazia/ausente (ADR-0024)", () => {
    expect(() => validarExpressoesArea(EXPRESSOES_AREA)).not.toThrow();
    for (const area of AREAS_TODAS) {
      const expr = expressaoDaArea(area);
      expect(expr.trim().length).toBeGreaterThan(0);
    }

    expect(() => validarExpressoesArea({ ...EXPRESSOES_AREA, musica: "   " })).toThrow();
    const semOutros: Record<string, string> = { ...EXPRESSOES_AREA };
    delete semOutros.outros;
    expect(() => validarExpressoesArea(semOutros)).toThrow();
    expect(() => expressaoDaArea("musica", { ...EXPRESSOES_AREA, musica: "" })).toThrow();
  });
});

function carregarAreasCuradasJson(): Record<string, string> {
  const raw = readFileSync(new URL("../src/data/famosos-areas-curadas.json", import.meta.url), "utf8");
  return JSON.parse(raw) as Record<string, string>;
}

describe("areas curadas dos famosos (T26.5.2)", () => {
  it("(T26.5.2-1) todo nome de famosos-areas-curadas.json existe em famosos.json com exatamente a area curada", () => {
    const mapa = carregarAreasCuradasJson();
    const entradas = Object.entries(mapa);
    expect(entradas.length).toBeGreaterThanOrEqual(317);

    const porNome = new Map<string, Pessoa>();
    for (const lista of Object.values(TABELA)) {
      for (const p of lista) {
        porNome.set(p.nome, p);
      }
    }

    for (const [nome, areaEsperada] of entradas) {
      const pessoa = porNome.get(nome);
      expect(pessoa, `Nome ausente em famosos.json: ${nome}`).toBeDefined();
      expect(pessoa!.area, `Area divergente para ${nome}`).toBe(areaEsperada);
    }

    const sentinelas: [string, Area][] = [
      ["Salvador Dalí", "desenho-artes"],
      ["Rihanna", "musica"],
      ["Madre Teresa de Calcutá", "outros"],
      ["Ronaldinho Gaúcho", "esporte"],
      ["Che Guevara", "outros"],
      ["Leonardo da Vinci", "desenho-artes"],
      ["Jean-Paul Sartre", "literatura"],
    ];
    for (const [nome, area] of sentinelas) {
      expect(mapa[nome]).toBe(area);
      expect(porNome.get(nome)?.area).toBe(area);
    }
  });

  it("(T26.5.2-2) todo valor do mapa esta no conjunto de areas permitido", () => {
    const mapa = carregarAreasCuradasJson();
    const entradas = Object.entries(mapa);
    expect(entradas.length).toBeGreaterThan(0);

    for (const [nome, area] of entradas) {
      expect(nome.trim().length).toBeGreaterThan(0);
      expect(AREAS_PERMITIDAS.has(area), `Area invalida para ${nome}: ${area}`).toBe(true);
      expect(AREAS_TODAS).toContain(area);
    }

    expect(() => validarAreasCuradas(mapa, AREAS_PERMITIDAS)).not.toThrow();
    expect(() => validarAreasCuradas({ "Pessoa Teste": "astronomia" }, AREAS_PERMITIDAS)).toThrow();
    expect(() => validarAreasCuradas({}, AREAS_PERMITIDAS)).toThrow();
  });

  it("(T26.5.2-3) politica so aparece nas 5 pessoas curadas do dono, nenhuma outra", () => {
    const POLITICA_CURADAS = new Set([
      "Martin Luther King Jr.",
      "Abraham Lincoln",
      "Getulio Vargas",
      "Elizabeth I",
      "Jacques Chirac",
    ]);

    const emPolitica: string[] = [];
    for (const lista of Object.values(TABELA)) {
      for (const p of lista) {
        if (p.area === "politica") emPolitica.push(p.nome);
      }
    }

    expect(emPolitica).toHaveLength(5);
    expect(new Set(emPolitica)).toEqual(POLITICA_CURADAS);

    const mapa = carregarAreasCuradasJson();
    expect(Object.values(mapa)).not.toContain("politica");
  });

  it("(T26.5.2-4) o gerador aplica o mapa depois de derivar a area e falha se algum nome sumir", () => {
    const gerarSrc = readFileSync(new URL("../tools/gerar-famosos.cjs", import.meta.url), "utf8");
    expect(gerarSrc).toContain("require.main === module");
    const { montarTabelaGerada } = require("../tools/gerar-famosos.cjs") as {
      montarTabelaGerada?: (opts: {
        chaves: string[];
        topPorData: Map<string, { qid: string; ano: number; sitelinks: number }[]>;
        detalhes: Map<string, Record<string, unknown>>;
        existentes: Record<string, Pessoa[]>;
        bloqueados: { qid?: string; nome?: string; motivo?: string }[];
        areasCuradas: Record<string, string>;
      }) => {
        tabelaAntes: Record<string, Pessoa[]>;
        tabelaOrdenada: Record<string, Pessoa[]>;
      };
    };

    expect(typeof montarTabelaGerada).toBe("function");

    const topPorData = new Map([
      [
        "05-11",
        [
          { qid: "Q5577", ano: 1904, sitelinks: 150 },
          { qid: "Q999001", ano: 1950, sitelinks: 50 },
        ],
      ],
    ]);
    const detalhes = new Map<string, Record<string, unknown>>([
      [
        "Q5577",
        {
          nome: "Salvador Dalí",
          brasil: false,
          ocupacoes: [{ qid: "Q33999", labelPt: "ator", rank: "normal", sitelinks: 100 }],
          ocupacoesQids: new Set(["Q33999"]),
          ocupacoesRotulos: new Set(["ator"]),
          cargosQids: new Set(),
          cargosRotulos: new Set(),
          condenacoes: new Set(),
          acusacoes: new Set(),
          partidosOrgsQids: new Set(),
          partidosOrgsRotulos: new Set(),
        },
      ],
      [
        "Q999001",
        {
          nome: "Pessoa Nao Mapeada",
          brasil: false,
          ocupacoes: [{ qid: "Q169470", labelPt: "físico", rank: "normal", sitelinks: 50 }],
          ocupacoesQids: new Set(["Q169470"]),
          ocupacoesRotulos: new Set(["físico"]),
          cargosQids: new Set(),
          cargosRotulos: new Set(),
          condenacoes: new Set(),
          acusacoes: new Set(),
          partidosOrgsQids: new Set(),
          partidosOrgsRotulos: new Set(),
        },
      ],
    ]);

    const res = montarTabelaGerada!({
      chaves: ["05-11"],
      topPorData,
      detalhes,
      existentes: {},
      bloqueados: [],
      areasCuradas: { "Salvador Dalí": "desenho-artes" },
    });

    expect(res.tabelaAntes["05-11"]![0]!.area).toBe("cinema-tv");
    expect(res.tabelaOrdenada["05-11"]![0]!.area).toBe("desenho-artes");
    expect(res.tabelaOrdenada["05-11"]![1]!.area).toBe("ciencia");

    expect(() =>
      montarTabelaGerada!({
        chaves: ["05-11"],
        topPorData,
        detalhes,
        existentes: {},
        bloqueados: [],
        areasCuradas: { "Salvador Dalí": "desenho-artes", "Pessoa Sumida": "musica" },
      }),
    ).toThrow(/Pessoa Sumida/);

    expect(() =>
      aplicarAreasCuradas(
        { "05-11": [{ nome: "Salvador Dalí", ano: 1904, area: "cinema-tv" }] },
        { "Pessoa Sumida": "musica" },
        AREAS_PERMITIDAS,
      ),
    ).toThrow(/Pessoa Sumida/);

    fc.assert(
      fc.property(fc.constantFrom<Area>(...AREAS_TODAS), (areaCurada) => {
        const aplicada = aplicarAreasCuradas(
          {
            "05-11": [
              { nome: "Salvador Dalí", ano: 1904, area: "cinema-tv" },
              { nome: "Outra Pessoa", ano: 1950, area: "ciencia" },
            ],
          },
          { "Salvador Dalí": areaCurada },
          AREAS_PERMITIDAS,
        );
        expect(aplicada["05-11"]![0]!.area).toBe(areaCurada);
        expect(aplicada["05-11"]![1]!.area).toBe("ciencia");
      }),
      { numRuns: 100, seed: 20261204 },
    );
  });
});
