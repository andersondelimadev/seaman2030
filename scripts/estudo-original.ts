// Validador anti-copia e agregador das fichas de estudo do jogo original (T12).
// Uso (a partir de web/):
//   npx tsx ../scripts/estudo-original.ts validar
//   npx tsx ../scripts/estudo-original.ts resumir
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const TIPOS_PERGUNTA = ["aberta", "sim-nao", "escolha", "numerica", "data"] as const;
export const TATICAS_SARCASMO = [
  "fingir-surpresa",
  "desdem",
  "elogio-falso",
  "pergunta-retorica",
  "cobrar-memoria",
  "mudar-de-assunto",
  "exagero",
  "falsa-humildade",
  "ameaca-vazia",
  "dispensa",
] as const;

export const MAX_CELULA = 100;
export const MAX_LINHAS = 40;
const PROIBIDO_FALA = /["«»—“”„‘’–]/;

const TIPOS_SET = new Set<string>(TIPOS_PERGUNTA);
const TATICAS_SET = new Set<string>(TATICAS_SARCASMO);
const SEM_MEMORIA = new Set(["", "-", "nenhuma", "nenhum", "nao", "não"]);

export type Troca = {
  tema: string;
  tipo: string;
  reacao: string;
  tatica: string;
  memoria: string;
};

function parsearLinhasTabela(conteudo: string): { numLinha: number; celulas: string[] }[] {
  const linhas = conteudo.split(/\r?\n/);
  const resultado: { numLinha: number; celulas: string[] }[] = [];
  let viuCabecalho = false;
  let viuSeparador = false;

  for (let i = 0; i < linhas.length; i++) {
    const raw = linhas[i]!.trim();
    if (!raw.startsWith("|")) continue;
    if (!viuCabecalho) {
      viuCabecalho = true;
      continue;
    }
    if (!viuSeparador && /^\|[\s:-]+(\|[\s:-]+)+\|?$/.test(raw)) {
      viuSeparador = true;
      continue;
    }
    const partes = raw.split("|").slice(1, -1).map((c) => c.trim());
    resultado.push({ numLinha: i + 1, celulas: partes });
  }
  return resultado;
}

export function validarDia(arquivo: string, conteudo: string): string[] {
  const erros: string[] = [];
  const linhas = parsearLinhasTabela(conteudo);

  if (linhas.length > MAX_LINHAS) {
    erros.push(`${arquivo} (linha ${linhas[MAX_LINHAS]!.numLinha}): limite de ${MAX_LINHAS} linhas de tabela excedido (${linhas.length})`);
  }

  for (const { numLinha, celulas } of linhas) {
    if (celulas.length !== 5) {
      erros.push(`${arquivo} (linha ${numLinha}): esperado 5 colunas na tabela, encontrado ${celulas.length}`);
      continue;
    }

    const [tema, tipo, reacao, tatica, memoria] = celulas as [string, string, string, string, string];

    if (!tema.trim()) {
      erros.push(`${arquivo} (linha ${numLinha}): célula "Tema" não pode ser vazia`);
    }

    for (const [nomeCol, valor] of [
      ["Tema", tema],
      ["Tipo de pergunta", tipo],
      ["Reação do bicho", reacao],
      ["Tática de sarcasmo", tatica],
      ["Memória usada", memoria],
    ] as const) {
      if (PROIBIDO_FALA.test(valor)) {
        erros.push(`${arquivo} (linha ${numLinha}): célula "${nomeCol}" contém aspas ou travessão de fala`);
      }
    }

    for (const [nomeCol, valor] of [
      ["Tema", tema],
      ["Reação do bicho", reacao],
      ["Memória usada", memoria],
    ] as const) {
      if (Array.from(valor).length > MAX_CELULA) {
        erros.push(`${arquivo} (linha ${numLinha}): célula "${nomeCol}" passa de ${MAX_CELULA} caracteres`);
      }
    }

    if (!TIPOS_SET.has(tipo)) {
      erros.push(`${arquivo} (linha ${numLinha}): Tipo de pergunta inválido "${tipo}"`);
    }
    if (!TATICAS_SET.has(tatica)) {
      erros.push(`${arquivo} (linha ${numLinha}): Tática de sarcasmo inválida "${tatica}"`);
    }
  }

  return erros;
}

function listarDias(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => /^dia-\d{2}\.md$/.test(f))
    .sort();
}

export function validarDiretorio(dir: string): string[] {
  const erros: string[] = [];
  for (const arq of listarDias(dir)) {
    const conteudo = readFileSync(join(dir, arq), "utf8");
    erros.push(...validarDia(arq, conteudo));
  }
  return erros;
}

export function gerarResumo(dir: string): string {
  const erros = validarDiretorio(dir);
  if (erros.length > 0) {
    throw new Error(`Validação falhou:\n${erros.join("\n")}`);
  }

  const contagemTatica = new Map<string, number>();
  for (const t of TATICAS_SARCASMO) contagemTatica.set(t, 0);

  const temasPorDia: string[] = [];
  const diasVazios: string[] = [];
  let trocasComMemoria = 0;

  for (const arq of listarDias(dir)) {
    const dia = arq.replace(/\.md$/, "");
    const linhas = parsearLinhasTabela(readFileSync(join(dir, arq), "utf8"));
    if (linhas.length === 0) {
      diasVazios.push(dia);
      continue;
    }
    const temas: string[] = [];
    for (const { celulas } of linhas) {
      const [tema, , , tatica, memoria] = celulas as [string, string, string, string, string];
      temas.push(tema);
      contagemTatica.set(tatica, (contagemTatica.get(tatica) ?? 0) + 1);
      if (!SEM_MEMORIA.has(memoria.toLowerCase())) {
        trocasComMemoria += 1;
      }
    }
    temasPorDia.push(`- ${dia}: ${temas.join(", ")}`);
  }

  const secoes = [
    "# Resumo do estudo estrutural",
    "",
    "## (a) Contagem por tática de sarcasmo",
    ...[...contagemTatica.entries()].map(([t, n]) => `- ${t}: ${n}`),
    "",
    "## (b) Temas por dia",
    ...(temasPorDia.length > 0 ? temasPorDia : ["- (nenhum dia preenchido)"]),
    "",
    "## (c) Uso de memória",
    `Trocas com memória: ${trocasComMemoria}`,
    "",
    "## (d) Dias ainda vazios",
    ...(diasVazios.length > 0 ? diasVazios.map((d) => `- ${d}`) : ["- (nenhum)"]),
    "",
  ];

  const resumo = secoes.join("\n");
  writeFileSync(join(dir, "RESUMO.md"), resumo, "utf8");
  return resumo;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const cmd = process.argv[2] ?? "validar";
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "docs", "estudo-original");

  if (cmd === "validar") {
    const erros = validarDiretorio(dir);
    if (erros.length > 0) {
      console.error(erros.join("\n"));
      process.exit(1);
    }
    console.log("Todos os dias validos.");
  } else if (cmd === "resumir") {
    try {
      gerarResumo(dir);
      console.log("RESUMO.md gerado com sucesso.");
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  } else {
    console.error("Uso: estudo-original.ts [validar|resumir]");
    process.exit(1);
  }
}
