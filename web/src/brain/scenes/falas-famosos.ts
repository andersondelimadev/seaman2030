// Modelos de fala para aniversariante famoso por tom (ADR-0018).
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

export const MODELOS_FAMOSOS: Record<Tom, readonly string[]> = {
  normal: [
    "Aliás, {nome}, {ocupacao} de {ano}, faz aniversário no mesmo dia que {dono}.",
    "Mesmo dia que {nome}, {ocupacao} nascido em {ano}. Coincidência curiosa para {dono}.",
    "{dono} divide o dia com {nome}, {ocupacao} de {ano}.",
  ],
  "passivo-agressivo": [
    "Veja só, {dono} divide o dia com {nome}, {ocupacao} de {ano}. Pelo menos alguém famoso.",
    "Olha que chique: {nome}, {ocupacao} de {ano}, nasceu no mesmo dia que {dono}.",
    "Curioso, {dono} tem a mesma data de {nome}, {ocupacao} de {ano}. Vamos ver se faz jus.",
  ],
};

export function montarFalaFamoso(pessoa: Pessoa, dono: string, tom: Tom, rng: Rng): string {
  const modelos = MODELOS_FAMOSOS[tom];
  const modelo = modelos[Math.floor(rng() * modelos.length)] ?? modelos[0]!;
  return modelo
    .replaceAll("{nome}", pessoa.nome)
    .replaceAll("{ano}", String(pessoa.ano))
    .replaceAll("{ocupacao}", pessoa.ocupacao)
    .replaceAll("{dono}", dono);
}
