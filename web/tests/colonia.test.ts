import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  avancarColonia,
  avancarEclosao,
  avancarPostura,
  coloniaExtinta,
  coloniaInicial,
  CONFIG_ATRASO_OBSERVACAO_INICIAL,
  CONFIG_COLONIA_INICIAL,
  escolherInterlocutor,
  membrosElegiveis,
  precisaSucessor,
  registrarMorteNecessidade,
  reiniciarPorExtincao,
  tentarAbsorcao,
  type Colonia,
  type ConfigColonia,
  type EventoColonia,
} from "../src/domain/colonia";
import { mulberry32 } from "../src/domain/rng";

const MIN = 60 * 1000;
const HORA = 60 * MIN;
const CFG: ConfigColonia = CONFIG_COLONIA_INICIAL;
const OBS = CONFIG_ATRASO_OBSERVACAO_INICIAL;

describe("colonia.ts — ovos, incubacao, postura com morteDaMae e regra de observacao (ADR-0022/0025)", () => {
  it("nao usa Date nem Math.random em domain/colonia.ts", () => {
    const caminho = fileURLToPath(new URL("../src/domain/colonia.ts", import.meta.url));
    const src = readFileSync(caminho, "utf8");
    expect(src).not.toMatch(/\bDate\b/);
    expect(src).not.toMatch(/Math\.random/);
  });

  it("nao le protegerInterlocutor na logica de colonia.ts (chave obsoleta)", () => {
    const t0 = 0;
    let c = coloniaInicial(2, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    // Com interlocutorParticipaDaReproducao=false, 2 membros (1 interlocutor + 1 comum) nunca reproduzem,
    // mesmo mudando protegerInterlocutor entre true e false.
    const cProtTrue: ConfigColonia = {
      ...CFG,
      interlocutorParticipaDaReproducao: false,
      protegerInterlocutor: true,
      intervaloMedioAbsorcaoMs: 1,
    };
    const cProtFalse: ConfigColonia = {
      ...cProtTrue,
      protegerInterlocutor: false,
    };

    const r1 = tentarAbsorcao(c, cProtTrue, tEleg, 3, false, mulberry32(1));
    const r2 = tentarAbsorcao(r1.colonia, cProtTrue, tEleg + HORA, 3, true, mulberry32(1));
    const r3 = tentarAbsorcao(c, cProtFalse, tEleg, 3, false, mulberry32(1));
    const r4 = tentarAbsorcao(r3.colonia, cProtFalse, tEleg + HORA, 3, true, mulberry32(1));

    expect(r2.eventos).toEqual([]);
    expect(r4.eventos).toEqual([]);
  });

  it("fronteira de elegibilidade do filhote: X-1 ms inelegivel, X ms elegivel", () => {
    const nasc = 1000;
    const c = coloniaInicial(1, nasc);
    const x = CFG.elegibilidadeFilhoteMs;

    expect(membrosElegiveis(c, CFG, nasc + x - 1)).toHaveLength(0);
    expect(membrosElegiveis(c, CFG, nasc + x)).toHaveLength(1);
  });

  it("dia 2 de jogo nao agenda nem reproduz; dia 3 de jogo agenda proximaAbsorcaoEmMs e absorve apos vencer com presenca", () => {
    const t0 = 0;
    let c = coloniaInicial(3, t0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    const rDia2 = tentarAbsorcao(c, CFG, tEleg, 2, true, mulberry32(1));
    expect(rDia2.eventos).toEqual([]);
    expect(rDia2.colonia.proximaAbsorcaoEmMs).toBeUndefined();

    const agendamento = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(1));
    expect(agendamento.eventos).toEqual([]);
    expect(agendamento.colonia.proximaAbsorcaoEmMs).toBeDefined();
    const tAlvo = agendamento.colonia.proximaAbsorcaoEmMs!;

    // Antes do instante agendado ("nao antes de"), nao absorve nem com presenca
    const antes = tentarAbsorcao(agendamento.colonia, CFG, tAlvo - 1, 3, true, mulberry32(2));
    expect(antes.eventos).toEqual([]);

    // No instante agendado, sem presenca nao absorve
    const semPres = tentarAbsorcao(agendamento.colonia, CFG, tAlvo, 3, false, mulberry32(2));
    expect(semPres.eventos).toEqual([]);

    // No instante agendado + presenca, absorve
    const comPres = tentarAbsorcao(agendamento.colonia, CFG, tAlvo, 3, true, mulberry32(2));
    expect(comPres.eventos.some((e) => e.tipo === "absorcao")).toBe(true);
  });

  it("um ciclo por vez: enquanto houver gestante viva, nao agenda nem inicia nova absorcao", () => {
    let c = coloniaInicial(5, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    const ag = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(4));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, CFG, tAbs, 3, true, mulberry32(4));
    expect(abs.eventos.some((e) => e.tipo === "absorcao")).toBe(true);
    expect(abs.colonia.membros.filter((m) => m.vivo && m.gestacao !== undefined)).toHaveLength(1);

    const novaTentativa = tentarAbsorcao(abs.colonia, CFG, tAbs + 10 * HORA, 3, true, mulberry32(4));
    expect(novaTentativa.eventos).toEqual([]);
    expect(novaTentativa.colonia.membros.filter((m) => m.vivo && m.gestacao !== undefined)).toHaveLength(1);
  });

  it("fronteira da gestacao e da incubacao: 24h-1 nao bota; 24h bota ovos com morteDaMae; incubacaoMs-1 nao racha; incubacaoMs racha", () => {
    let c = coloniaInicial(3, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    const ag = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(7));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, CFG, tAbs, 3, true, mulberry32(7));

    // 24h - 1 ms nao bota ovos
    const antesPostura = avancarPostura(abs.colonia, CFG, tAbs + CFG.gestacaoMs - 1, true, mulberry32(7));
    expect(antesPostura.eventos).toEqual([]);
    expect(antesPostura.colonia.ovos).toHaveLength(0);

    // 24h sem presenca nao bota ovos (morte da mae tem de ser vista)
    const posturaSemPres = avancarPostura(abs.colonia, CFG, tAbs + CFG.gestacaoMs, false, mulberry32(7));
    expect(posturaSemPres.eventos).toEqual([]);

    // 24h com presenca: bota N ovos em [filhotesMin, filhotesMax] e emite morteDaMae
    const tPostura = tAbs + CFG.gestacaoMs;
    const postura = avancarPostura(abs.colonia, CFG, tPostura, true, mulberry32(7));
    const evPostura = postura.eventos.find((e) => e.tipo === "postura");
    const evMorteMae = postura.eventos.find((e) => e.tipo === "morteDaMae");
    expect(evPostura).toBeDefined();
    expect(evMorteMae).toBeDefined();
    expect(postura.colonia.ovos.length).toBeGreaterThanOrEqual(CFG.filhotesMin);
    expect(postura.colonia.ovos.length).toBeLessThanOrEqual(CFG.filhotesMax);

    // incubacaoMs - 1 nao racha
    const antesRachar = avancarEclosao(postura.colonia, tPostura + CFG.incubacaoMs - 1, true);
    expect(antesRachar.eventos).toEqual([]);
    expect(antesRachar.colonia.ovos.length).toBe(postura.colonia.ovos.length);

    // incubacaoMs sem presenca nao racha
    const racharSemPres = avancarEclosao(postura.colonia, tPostura + CFG.incubacaoMs, false);
    expect(racharSemPres.eventos).toEqual([]);

    // incubacaoMs com presenca: racha e nascem Dogman larvais
    const tEclosao = tPostura + CFG.incubacaoMs;
    const eclosao = avancarEclosao(postura.colonia, tEclosao, true);
    expect(eclosao.colonia.ovos).toHaveLength(0);
    const evEclosao = eclosao.eventos.find((e) => e.tipo === "eclosao");
    expect(evEclosao).toBeDefined();
    if (evEclosao && evEclosao.tipo === "eclosao") {
      expect(evEclosao.filhotesIds).toHaveLength(postura.colonia.ovos.length);
      for (const idFilhote of evEclosao.filhotesIds) {
        expect(
          membrosElegiveis(eclosao.colonia, CFG, tEclosao + CFG.elegibilidadeFilhoteMs - 1).some(
            (m) => m.id === idFilhote,
          ),
        ).toBe(false);
        expect(
          membrosElegiveis(eclosao.colonia, CFG, tEclosao + CFG.elegibilidadeFilhoteMs).some(
            (m) => m.id === idFilhote,
          ),
        ).toBe(true);
      }
    }
  });

  it("gestante pode ser sucessora; 0 vivos com ovos NAO e extincao; extincao so com 0 vivos e 0 ovos (nasce novo ovo)", () => {
    let c = coloniaInicial(3, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    const ag = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(9));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, CFG, tAbs, 3, true, mulberry32(9));
    const gestante = abs.colonia.membros.find((m) => m.vivo && m.gestacao !== undefined)!;
    expect(gestante).toBeDefined();

    // Interlocutor 1 morre por necessidade
    const m1 = registrarMorteNecessidade(abs.colonia, CFG, 1, tAbs + MIN, true, mulberry32(9));
    expect(precisaSucessor(m1.colonia)).toBe(true);

    // Jogador escolhe a gestante como sucessora (unico membro vivo restante!)
    const suc = escolherInterlocutor(m1.colonia, gestante.id);
    expect(suc.colonia.membros.find((m) => m.id === gestante.id)?.interlocutor).toBe(true);
    expect(suc.colonia.membros.filter((m) => m.vivo)).toHaveLength(1);

    // Gestante bota ovos e morre -> 0 vivos e N ovos => NAO e extincao!
    const tPostura = tAbs + CFG.gestacaoMs;
    const pos = avancarPostura(suc.colonia, CFG, tPostura, true, mulberry32(9));
    expect(pos.colonia.membros.filter((m) => m.vivo)).toHaveLength(0);
    expect(pos.colonia.ovos.length).toBeGreaterThan(0);
    expect(coloniaExtinta(pos.colonia)).toBe(false);
    expect(precisaSucessor(pos.colonia)).toBe(false);

    // Ovos racham -> voltam a existir vivos e precisaSucessor=true
    const ecl = avancarEclosao(pos.colonia, tPostura + CFG.incubacaoMs, true);
    expect(ecl.colonia.membros.filter((m) => m.vivo).length).toBeGreaterThanOrEqual(2);
    expect(precisaSucessor(ecl.colonia)).toBe(true);

    // Se todos os vivos morrerem sem ovos => coloniaExtinta=true, e reiniciarPorExtincao cria 1 novo ovo
    let ext = ecl.colonia;
    for (const m of ext.membros) {
      if (m.vivo) {
        ext = registrarMorteNecessidade(ext, CFG, m.id, tPostura + HORA, true, mulberry32(1)).colonia;
      }
    }
    expect(coloniaExtinta(ext)).toBe(true);
    const reiniciada = reiniciarPorExtincao(ext, CFG, tPostura + HORA, true);
    expect(reiniciada.colonia.ovos).toHaveLength(1);
    expect(coloniaExtinta(reiniciada.colonia)).toBe(false);
  });

  it("perdeOvosSeMaeMorrerAntes: com true perde os ovos; com false bota os ovos e emite morteDaMae", () => {
    let c = coloniaInicial(3, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;
    const ag = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(12));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, CFG, tAbs, 3, true, mulberry32(12));
    const gestanteId = abs.colonia.membros.find((m) => m.vivo && m.gestacao !== undefined)!.id;

    // Sem presenca, morte por necessidade nao e aplicada
    const semPres = registrarMorteNecessidade(
      abs.colonia,
      { ...CFG, perdeOvosSeMaeMorrerAntes: true },
      gestanteId,
      tAbs + MIN,
      false,
      mulberry32(12),
    );
    expect(semPres.eventos).toEqual([]);

    // Com perdeOvosSeMaeMorrerAntes = true: morre sem deixar ovos
    const perde = registrarMorteNecessidade(
      abs.colonia,
      { ...CFG, perdeOvosSeMaeMorrerAntes: true },
      gestanteId,
      tAbs + MIN,
      true,
      mulberry32(12),
    );
    expect(perde.colonia.ovos).toHaveLength(0);

    // Com perdeOvosSeMaeMorrerAntes = false: bota ovos ao morrer e emite morteDaMae
    const mantem = registrarMorteNecessidade(
      abs.colonia,
      { ...CFG, perdeOvosSeMaeMorrerAntes: false },
      gestanteId,
      tAbs + MIN,
      true,
      mulberry32(12),
    );
    expect(mantem.colonia.ovos.length).toBeGreaterThanOrEqual(CFG.filhotesMin);
    expect(mantem.eventos.some((e) => e.tipo === "morteDaMae")).toBe(true);
  });

  it("avancarColonia respeita atraso de 1 a 5 min ao entrar em presenca e aplica 1 evento por vez", () => {
    const rng = mulberry32(42);
    let c = coloniaInicial(4, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;

    // Agenda absorcao na ausencia
    const s0 = avancarColonia(c, CFG, OBS, tEleg, 3, false, rng);
    expect(s0.eventos).toEqual([]);
    const tVenc = s0.colonia.proximaAbsorcaoEmMs!;

    // Passa muito do horario na ausencia: nenhum evento dispara
    const tVolta = tVenc + 5 * HORA;
    const sAusente = avancarColonia(s0.colonia, CFG, OBS, tVolta, 3, false, rng);
    expect(sAusente.eventos).toEqual([]);

    // Jogador acaba de voltar: nao dispara no instante exato, agenda atraso em [1 min, 5 min]
    const sEntrada = avancarColonia(sAusente.colonia, CFG, OBS, tVolta, 3, true, rng);
    expect(sEntrada.eventos).toEqual([]);
    expect(sEntrada.colonia.liberadoParaEventoEmMs).toBeGreaterThanOrEqual(tVolta + OBS.atrasoEventoMinMs);
    expect(sEntrada.colonia.liberadoParaEventoEmMs).toBeLessThanOrEqual(tVolta + OBS.atrasoEventoMaxMs);

    const tLib = sEntrada.colonia.liberadoParaEventoEmMs!;
    const antesAtraso = avancarColonia(sEntrada.colonia, CFG, OBS, tLib - 1, 3, true, rng);
    expect(antesAtraso.eventos).toEqual([]);

    const noAtraso = avancarColonia(antesAtraso.colonia, CFG, OBS, tLib, 3, true, rng);
    expect(noAtraso.eventos.some((e) => e.tipo === "absorcao")).toBe(true);
  });

  it("interlocutorParticipaDaReproducao=true permite reproducao com 2 membros (protegendo interlocutor de ser absorvido)", () => {
    let c = coloniaInicial(2, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const cfgPart: ConfigColonia = { ...CFG, interlocutorParticipaDaReproducao: true };
    const tEleg = cfgPart.elegibilidadeFilhoteMs;

    const ag = tentarAbsorcao(c, cfgPart, tEleg, 3, false, mulberry32(3));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, cfgPart, tAbs, 3, true, mulberry32(3));
    const evAbs = abs.eventos.find((e) => e.tipo === "absorcao");
    expect(evAbs).toEqual({ tipo: "absorcao", absorvidoId: 2, absorvedorId: 1 });
  });

  it("em N execucoes com semente fixa, a postura produz tanto 2 quanto 3 ovos", () => {
    let c = coloniaInicial(3, 0);
    c = escolherInterlocutor(c, 1).colonia;
    const tEleg = CFG.elegibilidadeFilhoteMs;
    const ag = tentarAbsorcao(c, CFG, tEleg, 3, false, mulberry32(1));
    const tAbs = ag.colonia.proximaAbsorcaoEmMs!;
    const abs = tentarAbsorcao(ag.colonia, CFG, tAbs, 3, true, mulberry32(1));

    const tamanhos = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) {
      const pos = avancarPostura(abs.colonia, CFG, tAbs + CFG.gestacaoMs, true, mulberry32(seed));
      tamanhos.add(pos.colonia.ovos.length);
    }
    expect(tamanhos.has(2)).toBe(true);
    expect(tamanhos.has(3)).toBe(true);
  });
});

type Acao =
  | { tipo: "avancar"; ms: number; presente: boolean }
  | { tipo: "morteNecessidade"; indice: number; presente: boolean }
  | { tipo: "escolherInterlocutor"; indice: number };

const genAcao: fc.Arbitrary<Acao> = fc.oneof(
  fc.record({
    tipo: fc.constant("avancar" as const),
    ms: fc.integer({ min: 1 * MIN, max: 15 * HORA }),
    presente: fc.boolean(),
  }),
  fc.record({
    tipo: fc.constant("morteNecessidade" as const),
    indice: fc.integer({ min: 0, max: 10 }),
    presente: fc.boolean(),
  }),
  fc.record({
    tipo: fc.constant("escolherInterlocutor" as const),
    indice: fc.integer({ min: 0, max: 10 }),
  }),
);

describe("propriedades de colonia.ts (fast-check, modelo independente)", () => {
  it("invariantes, modelo independente de vivos/ovos, morteDaMae e nenhum evento de populacao sem presenca", () => {
    let viuAbsorcao = false;
    let viuPostura = false;
    let viuEclosao = false;

    const cfgRapida: ConfigColonia = {
      ...CFG,
      intervaloMedioAbsorcaoMs: 4 * HORA,
    };

    fc.assert(
      fc.property(
        fc.integer({ min: 3, max: 6 }),
        fc.integer({ min: 2, max: 4 }),
        fc.integer({ min: 1, max: 10000 }),
        fc.array(genAcao, { minLength: 8, maxLength: 40 }),
        (qtdInicial, diaInicial, seed, acoes) => {
          const rng = mulberry32(seed);
          let agora = cfgRapida.elegibilidadeFilhoteMs;
          let diaDeJogo = diaInicial;

          let c: Colonia = coloniaInicial(qtdInicial, 0);
          c = escolherInterlocutor(c, 1).colonia;

          // Modelo independente guiado apenas pelos eventos
          let vivosModelo = qtdInicial;
          let ovosModelo = 0;
          const gestantesModelo = new Set<number>();
          const idsMembros = new Set<number>(c.membros.map((m) => m.id));
          const idsOvos = new Set<number>();

          for (const acao of acoes) {
            let eventos: readonly EventoColonia[] = [];
            let presenteNaAcao = true;

            if (acao.tipo === "avancar") {
              agora += acao.ms;
              if (acao.ms >= 8 * HORA) diaDeJogo += 1;
              presenteNaAcao = acao.presente;
              const r = avancarColonia(c, cfgRapida, OBS, agora, diaDeJogo, acao.presente, rng);
              c = r.colonia;
              eventos = r.eventos;

              // No maximo 1 evento principal (absorcao | postura | eclosao) por chamada de avancarColonia
              const principais = eventos.filter(
                (e) => e.tipo === "absorcao" || e.tipo === "postura" || e.tipo === "eclosao",
              );
              expect(principais.length).toBeLessThanOrEqual(1);
            } else if (acao.tipo === "morteNecessidade") {
              presenteNaAcao = acao.presente;
              const vivos = c.membros.filter((m) => m.vivo);
              if (vivos.length > 0) {
                const alvo = vivos[acao.indice % vivos.length]!;
                const r = registrarMorteNecessidade(c, cfgRapida, alvo.id, agora, acao.presente, rng);
                c = r.colonia;
                eventos = r.eventos;
              }
            } else {
              const vivos = c.membros.filter((m) => m.vivo);
              if (vivos.length > 0) {
                const alvo = vivos[acao.indice % vivos.length]!;
                const r = escolherInterlocutor(c, alvo.id);
                c = r.colonia;
                eventos = r.eventos;
              }
            }

            // Nenhum evento de populacao pode acontecer sem presenca!
            if (!presenteNaAcao) {
              expect(eventos).toEqual([]);
            }

            let mortesEv = 0;
            let nascimentosEv = 0;
            for (const ev of eventos) {
              if (ev.tipo === "morte") {
                mortesEv += 1;
                gestantesModelo.delete(ev.membroId);
                if (ev.motivo === "postura") {
                  expect(
                    eventos.some((x) => x.tipo === "morteDaMae" && x.gestanteId === ev.membroId),
                  ).toBe(true);
                }
              } else if (ev.tipo === "absorcao") {
                viuAbsorcao = true;
                expect(gestantesModelo.size).toBe(0);
                gestantesModelo.add(ev.absorvedorId);
              } else if (ev.tipo === "postura") {
                viuPostura = true;
                expect(ev.ovosIds.length).toBeGreaterThanOrEqual(cfgRapida.filhotesMin);
                expect(ev.ovosIds.length).toBeLessThanOrEqual(cfgRapida.filhotesMax);
                for (const oid of ev.ovosIds) {
                  expect(idsOvos.has(oid)).toBe(false);
                  idsOvos.add(oid);
                }
                ovosModelo += ev.ovosIds.length;
                expect(
                  eventos.some((x) => x.tipo === "morteDaMae" && x.gestanteId === ev.gestanteId),
                ).toBe(true);
              } else if (ev.tipo === "eclosao") {
                viuEclosao = true;
                ovosModelo -= ev.ovosIds.length;
              } else if (ev.tipo === "nascimento") {
                nascimentosEv += 1;
                expect(idsMembros.has(ev.membroId)).toBe(false);
                idsMembros.add(ev.membroId);
              }
            }

            vivosModelo = vivosModelo - mortesEv + nascimentosEv;

            expect(c.membros.filter((m) => m.vivo).length).toBe(vivosModelo);
            expect(c.ovos.length).toBe(ovosModelo);
            expect(c.ovos.length).toBeGreaterThanOrEqual(0);
            expect(coloniaExtinta(c)).toBe(vivosModelo === 0 && ovosModelo === 0);

            const interlocutores = c.membros.filter((m) => m.vivo && m.interlocutor);
            expect(interlocutores.length).toBeLessThanOrEqual(1);

            const gestantesVivas = c.membros.filter((m) => m.vivo && m.gestacao !== undefined);
            expect(gestantesVivas.length).toBeLessThanOrEqual(1);
            expect(new Set(gestantesVivas.map((m) => m.id))).toEqual(gestantesModelo);

            for (const m of c.membros) {
              if (!m.vivo) {
                expect(m.interlocutor).toBe(false);
                expect(m.gestacao).toBeUndefined();
              }
            }
          }
        },
      ),
      { numRuns: 300, seed: 20261201 },
    );

    expect(viuAbsorcao).toBe(true);
    expect(viuPostura).toBe(true);
    expect(viuEclosao).toBe(true);
  });
});
