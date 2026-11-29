// ADR-0015 / ADR-0016: árvore de roteiros (por cena). Usa as MESMAS funções de seleção do motor,
// então o que a árvore mostra é o que o jogo pode dizer; não há uma segunda cópia das regras.
import { temParserCampo } from "./campos";
import { MAX_RAIVA, prefixosDeRepeticao, respostaApropriada } from "./humor";
import { linhasDoTom, type Reading, type Scene, type Tom } from "./scene";

export const TONS: readonly Tom[] = ["normal", "passivo-agressivo"];
export const LEITURAS: readonly Reading[] = ["concorda", "discorda", "pergunta", "incerto", "vago", "ofensivo"];

export type Ramo = {
  tom: Tom;
  leitura: Reading | "campo-valido" | "campo-invalido";
  resultado: "avanca" | "repete";
  /** Nível de raiva (1..3) do ramo de repetição. */
  nivel?: number;
  /** Todas as falas que o motor pode dizer neste ramo. */
  falas: string[];
};

function falasDeRepeticao(scene: Scene, nivel: number, tom: Tom): string[] {
  const prefixos = prefixosDeRepeticao(scene, nivel, tom);
  if (prefixos.length === 0) return [scene.abertura];
  return scene.campo ? [...prefixos] : prefixos.map((p) => `${p} ${scene.abertura}`);
}

export function mapearCena(scene: Scene): Ramo[] {
  const ramos: Ramo[] = [];
  if (scene.campo) {
    const baseAvanco = scene.confirmacoes?.length ? scene.confirmacoes : [scene.neutra];
    const falasAvanco = [...baseAvanco, ...(scene.semDado ?? []), ...(scene.pulou ?? [])];
    for (const tom of TONS) {
      ramos.push({ tom, leitura: "campo-valido", resultado: "avanca", falas: falasAvanco });
      for (let nivel = 1; nivel <= MAX_RAIVA; nivel++) {
        ramos.push({ tom, leitura: "campo-invalido", resultado: "repete", nivel, falas: falasDeRepeticao(scene, nivel, tom) });
      }
    }
    return ramos;
  }

  for (const tom of TONS) {
    for (const leitura of LEITURAS) {
      if (respostaApropriada(scene, leitura)) {
        const falas = linhasDoTom(scene.reacoes[leitura] ?? [], tom).map((l) => l.fala);
        ramos.push({ tom, leitura, resultado: "avanca", falas: falas.length > 0 ? falas : [scene.neutra] });
      } else {
        for (let nivel = 1; nivel <= MAX_RAIVA; nivel++) {
          ramos.push({ tom, leitura, resultado: "repete", nivel, falas: falasDeRepeticao(scene, nivel, tom) });
        }
      }
    }
  }
  return ramos;
}

function lacunasCampo(scene: Scene): string[] {
  const achados: string[] = [];
  if (!scene.abertura.trim()) achados.push("abertura vazia");
  if (scene.campo && !temParserCampo(scene.campo.tipo)) {
    achados.push(`campo sem parser: ${scene.campo.tipo}`);
  }
  for (let nivel = 1; nivel <= MAX_RAIVA; nivel++) {
    if (!scene.repete?.[nivel - 1]?.length) achados.push(`repete nível ${nivel} (normal) sem frase`);
  }
  if (scene.repetePassivo !== undefined) {
    for (let nivel = 1; nivel <= MAX_RAIVA; nivel++) {
      if (!scene.repetePassivo[nivel - 1]?.length) achados.push(`repete nível ${nivel} (passivo-agressivo) sem frase`);
    }
  }
  return achados;
}

/** Buracos que o autor da cena deveria preencher (a cena ainda funciona: cai no normal ou na pergunta). */
export function lacunas(scene: Scene): string[] {
  if (scene.campo) return lacunasCampo(scene);

  const achados: string[] = [];
  const apropriadas = LEITURAS.filter((l) => respostaApropriada(scene, l));
  for (const l of apropriadas) {
    const linhas = scene.reacoes[l] ?? [];
    if (!linhas.some((x) => (x.tom ?? "normal") === "normal")) achados.push(`leitura apropriada sem reação: ${l}`);
    if (!linhas.some((x) => x.tom === "passivo-agressivo")) achados.push(`tom passivo-agressivo sem falas para ${l}`);
  }
  if (apropriadas.length < LEITURAS.length) {
    for (const tom of TONS) {
      for (let nivel = 1; nivel <= MAX_RAIVA; nivel++) {
        const proprias = tom === "normal" ? scene.repete?.[nivel - 1] : scene.repetePassivo?.[nivel - 1];
        if (!proprias || proprias.length === 0) achados.push(`repete nível ${nivel} (${tom}) sem frase`);
      }
    }
  }
  return achados;
}

/** Texto para revisão humana (cole no ADR ou leia no terminal). */
export function renderizarArvore(scene: Scene): string {
  const linhas: string[] = [`Cena: ${scene.id}`, `Pergunta: "${scene.abertura}"`, `Espera: ${(scene.espera ?? LEITURAS).join(", ")}`];
  for (const tom of TONS) {
    linhas.push("", `[tom ${tom}]`);
    for (const r of mapearCena(scene).filter((x) => x.tom === tom)) {
      linhas.push(`  ${r.leitura} -> ${r.resultado === "avanca" ? "AVANÇA" : `repete, raiva ${r.nivel}`}`);
      for (const f of r.falas) linhas.push(`      - ${f}`);
    }
  }
  const buracos = lacunas(scene);
  linhas.push("", buracos.length === 0 ? "Lacunas: nenhuma" : `Lacunas:\n${buracos.map((b) => `  - ${b}`).join("\n")}`);
  return linhas.join("\n");
}
