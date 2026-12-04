// Modelos de fala tipados para aniversariante famoso e area dominante por tom (ADR-0018, ADR-0029).
import type { DonoCampo } from "../../domain/campos";
import { expressaoDaArea, type Area, type Pessoa } from "../../domain/famosos";
import type { Rng } from "../../domain/rng";
import type { Tom } from "../../domain/scene";

const DONO_TEXTO: Record<DonoCampo, string> = {
  jogador: "você",
  pai: "o seu pai",
  mae: "a sua mãe",
  conjuge: "o seu cônjuge",
};

export function textoDono(dono?: DonoCampo): string {
  return dono ? DONO_TEXTO[dono] : "você";
}

export type ModeloFamoso = (p: Pessoa, dono: string) => string;

export const MODELOS_FAMOSOS: Record<Tom, readonly ModeloFamoso[]> = {
  normal: [
    (p, dono) => `Aliás, ${p.nome}, ${expressaoDaArea(p.area)}, nascido em ${p.ano}, faz aniversário no mesmo dia que ${dono}.`,
    (p, dono) => `Mesmo dia que ${p.nome}, ${expressaoDaArea(p.area)}, de ${p.ano}. Coincidência curiosa para ${dono}.`,
    (p, dono) => `${dono} divide o dia com ${p.nome}, ${expressaoDaArea(p.area)}, nascido em ${p.ano}.`,
  ],
  "passivo-agressivo": [
    (p, dono) => `Veja só, ${dono} divide o dia com ${p.nome}, ${expressaoDaArea(p.area)}, de ${p.ano}. Pelo menos alguém famoso.`,
    (p, dono) => `Olha que chique: ${p.nome}, ${expressaoDaArea(p.area)}, nascido em ${p.ano}, faz aniversário no mesmo dia que ${dono}.`,
    (p, dono) => `Curioso, ${dono} tem a mesma data de ${p.nome}, ${expressaoDaArea(p.area)}, de ${p.ano}. Vamos ver se faz jus.`,
  ],
};

export function montarFalaFamoso(pessoa: Pessoa, dono: string, tom: Tom, rng: Rng): string {
  const modelos = MODELOS_FAMOSOS[tom];
  const modelo = modelos[Math.floor(rng() * modelos.length)] ?? modelos[0]!;
  return modelo(pessoa, dono);
}

export type AreaComFala = Exclude<Area, "outros">;
export type ModeloArea = (dono: string) => string;

/**
 * PROPOSTA para o dono aprovar (ADR-0029 / ADR-0027):
 * 3 falas por area e por tom (exceto "outros").
 */
export const MODELOS_AREA: Record<Tom, Record<AreaComFala, readonly ModeloArea[]>> = {
  normal: {
    musica: [
      (d) => `Com tanta gente da música nesse dia, talvez ${d} devesse tentar um instrumento.`,
      (d) => `O seu dia anda afinado demais para ${d} ignorar a música.`,
      (d) => `Sinal suspeito: vários músicos dividem essa data com ${d}.`,
    ],
    "cinema-tv": [
      (d) => `Tanta gente de tela nesse dia que ${d} talvez devesse testar atuação.`,
      (d) => `Com esse elenco todo na mesma data, ${d} já pensou em cinema?`,
      (d) => `Seu aniversário parece estreia de festival; talvez ${d} tenha nascido para a tela.`,
    ],
    "desenho-artes": [
      (d) => `Com tantos artistas nessa data, talvez ${d} devesse segurar um pincel.`,
      (d) => `Muita gente de arte no mesmo dia; será que ${d} leva jeito para desenho?`,
      (d) => `Essa data transpira atelier; quem sabe ${d} não seguiu artes por teimosia.`,
    ],
    culinaria: [
      (d) => `Tanta gente de cozinha nessa data que ${d} talvez devesse abrir um fogão.`,
      (d) => `Com esse cardápio de aniversariantes, ${d} deveria testar gastronomia.`,
      (d) => `Coincidência apetitosa: vários cozinheiros dividem o dia com ${d}.`,
    ],
    esporte: [
      (d) => `Com tantos atletas nessa data, talvez ${d} devesse sair do sofá e treinar.`,
      (d) => `Seu dia tem fôlego olímpico; será que ${d} desperdiçou vocação no esporte?`,
      (d) => `Muita gente de quadra e campo no mesmo dia que ${d}. Fica a indireta.`,
    ],
    ciencia: [
      (d) => `Com tanta cabeça de ciência nessa data, talvez ${d} devesse ir para um laboratório.`,
      (d) => `Seu dia junta gente demais pensando o universo; quem sabe ${d} siga ciência.`,
      (d) => `Cuidado com a responsabilidade: vários cientistas nasceram no mesmo dia que ${d}.`,
    ],
    literatura: [
      (d) => `Com tantos escritores nessa data, talvez ${d} devesse tentar escrever um livro.`,
      (d) => `Seu aniversário parece estante de biblioteca; já pensou em literatura, ${d}?`,
      (d) => `Muita gente de letras no mesmo dia que ${d}. Palavra não deve faltar.`,
    ],
    politica: [
      (d) => `Com tanta gente de poder nessa data, talvez ${d} devesse tentar política.`,
      (d) => `Seu dia junta vários nomes da história pública; vocação perigosa para ${d}.`,
      (d) => `Cuidado: muita gente de palanque nasceu na mesma data que ${d}.`,
    ],
  },
  "passivo-agressivo": {
    musica: [
      (d) => `Tanta gente da música nesse dia e ${d} aqui conversando com um bicho na tela.`,
      (d) => `Com tantos músicos na data, ${d} podia ao menos tentar cantar no chuveiro.`,
      (d) => `Desperdício curioso: o dia dá música, mas ${d} prefere papo fiado.`,
    ],
    "cinema-tv": [
      (d) => `Esse dia produziu estrelas de tela, enquanto ${d} faz figuração na própria rotina.`,
      (d) => `Com tanta gente de cinema na mesma data, ${d} ainda pode tentar atuar melhor.`,
      (d) => `Talvez ${d} devesse ir para a TV; drama aqui já sobra.`,
    ],
    "desenho-artes": [
      (d) => `Artistas demais na mesma data para ${d} não saber nem desenhar desculpa.`,
      (d) => `Com tanta gente de arte nesse dia, ${d} podia ao menos pintar um quadro.`,
      (d) => `O calendário caprichou nas artes, resta saber o que ${d} fez com isso.`,
    ],
    culinaria: [
      (d) => `Com tantos chefs nesse dia, espero que ${d} saiba ao menos ferver água.`,
      (d) => `Talvez ${d} devesse tentar culinária; cozinhar ideias aqui não está rendendo.`,
      (d) => `Muita gente de cozinha nessa data para ${d} viver de improviso.`,
    ],
    esporte: [
      (d) => `Atletas demais nessa data para ${d} passar o dia parado digitando.`,
      (d) => `Com tantos esportistas no seu dia, talvez ${d} devesse correr atrás de algo.`,
      (d) => `O dia favorece esporte, mas ${d} parece preferir sedentarismo filosófico.`,
    ],
    ciencia: [
      (d) => `Cientistas demais na mesma data para ${d} responder com tanta calma.`,
      (d) => `Com tanta gente de ciência nesse dia, ${d} podia ao menos testar uma hipótese.`,
      (d) => `O dia é de laboratório, e aqui estou eu analisando ${d}.`,
    ],
    literatura: [
      (d) => `Escritores demais na mesma data para ${d} escrever frases tão curtas.`,
      (d) => `Com tanta literatura no seu dia, talvez ${d} devesse ler mais e falar menos.`,
      (d) => `Quem sabe ${d} tente escrever um livro; material cômico já temos.`,
    ],
    politica: [
      (d) => `Políticos demais nesse dia; espero que ${d} tenha mais sinceridade que eles.`,
      (d) => `Com tanta gente de palanque na mesma data, ${d} já pode treinar discurso.`,
      (d) => `Talvez ${d} devesse seguir política; convencer bicho na tela já é treino.`,
    ],
  },
};

export function montarFalaArea(area: AreaComFala, dono: string, tom: Tom, rng: Rng): string {
  const modelos = MODELOS_AREA[tom][area];
  const modelo = modelos[Math.floor(rng() * modelos.length)] ?? modelos[0]!;
  return modelo(dono);
}
