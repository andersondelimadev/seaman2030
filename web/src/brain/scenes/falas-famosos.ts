// Modelos de fala tipados para aniversariante famoso por tom (ADR-0018).
import type { DonoCampo } from "../../domain/campos";
import type { Pessoa } from "../../domain/famosos";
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
    (p, dono) => `Aliás, ${p.nome}, ${p.ocupacao} de ${p.ano}, faz aniversário no mesmo dia que ${dono}.`,
    (p, dono) => `Mesmo dia que ${p.nome}, ${p.ocupacao} nascido em ${p.ano}. Coincidência curiosa para ${dono}.`,
    (p, dono) => `${dono} divide o dia com ${p.nome}, ${p.ocupacao} de ${p.ano}.`,
  ],
  "passivo-agressivo": [
    (p, dono) => `Veja só, ${dono} divide o dia com ${p.nome}, ${p.ocupacao} de ${p.ano}. Pelo menos alguém famoso.`,
    (p, dono) => `Olha que chique: ${p.nome}, ${p.ocupacao} de ${p.ano}, nasceu no mesmo dia que ${dono}.`,
    (p, dono) => `Curioso, ${dono} tem a mesma data de ${p.nome}, ${p.ocupacao} de ${p.ano}. Vamos ver se faz jus.`,
  ],
};

export function montarFalaFamoso(pessoa: Pessoa, dono: string, tom: Tom, rng: Rng): string {
  const modelos = MODELOS_FAMOSOS[tom];
  const modelo = modelos[Math.floor(rng() * modelos.length)] ?? modelos[0]!;
  return modelo(pessoa, dono);
}
