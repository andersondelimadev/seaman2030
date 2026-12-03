# T26.5 — Correções do T26 (tabela de famosos)

**Status:** especificação pronta, **ainda não enviada ao Antigravity** (2026-12-03). Origem: revisão do T26 (HANDOFF, seção 13.6).
**Regras fixas (CLAUDE.md):** ler `docs/HANDOFF.md`; um commit por etapa; sem `git push`; mutação manual (plantar, ver falhar, restaurar, md5); rodar de verdade e mostrar a saída; `fast-check` com semente fixa e predicado com chaves; nenhuma função com CC > 8; relatório POR ETAPA com hashes.

## Contexto
O dono decidiu: "nada de ditadores; só figuras famosas não controversas". A auditoria achou na tabela: Heinrich Himmler (10-07) e Osama bin Laden (03-10), que vazaram do filtro; 46 pessoas repetidas em duas datas (ex.: Che Guevara 05-14/06-14; Woody Allen 11-30/12-01); ocupações sem critério (Dalí "guionista", Nadal "modelo"); acentos perdidos; ocupação em inglês; 195 de 366 datas com comentário de área. Himmler passou porque sua ocupação P106 é Q134499738 ("Holocaust perpetrator"), que não estava no mapa, e ele não tem P1399.

## Etapa A — Evidência do mapa (antes de mexer em qualquer coisa)
Imprima, consultando a Wikidata ao vivo, o rótulo EN de cada QID de `QIDS_BLOQUEADOS_CARGO_OCUPACAO`. Cole a tabela QID -> rótulo no relatório. Corrija QIDs que não correspondam ao comentário do código. Se a rede não responder, PARE e relate.

## Etapa B — Filtro sem lista fechada
1. Além do mapa de QIDs, rejeitar por palavras no rótulo de QUALQUER ocupação P106 ou cargo P39 (EN e PT, minúsculas, sem acento): perpetrator, terroris, war criminal, criminoso de guerra, dictator, ditador, genocid, nazi, fascis, collaborator, colaboracion, serial killer, assassino em serie, murderer. Lista em constante documentada no ADR-0029.
2. Rejeitar se tiver P1399 (condenado) OU P1595 (acusação formal) OU P102/P463 em partido/organização nazista ou fascista (Q7167 e equivalentes; confirme os rótulos ao vivo e imprima-os).
3. Semear `web/src/data/famosos-bloqueados.json` com Heinrich Himmler (Q43067) e Osama bin Laden. NÃO bloquear mais ninguém sem o dono mandar.
4. Teste de regressão com fixtures REAIS: o registro do Himmler (cache em `tools/.cache-famosos/detalhes-*.json`) deve ser rejeitado SEM depender da lista do dono; idem bin Laden por ocupação/cargo. Teste que prova que o teste "dados x bloqueados" não passa vazio (a lista tem >= 2 entradas e cada uma é verificada ausente nos dados).

## Etapa C — Datas
1. Usar apenas a data de nascimento de melhor ranking (`wdt:P569` ou rank preferred), com precisão de dia; ignorar datas alternativas/deprecated.
2. Deduplicação GLOBAL: um QID aparece em uma única data. Teste de dados: nenhum nome repetido na tabela inteira. Mutação: remover a deduplicação deve falhar.

## Etapa D — Ocupação, área, idioma
1. Escolher UMA ocupação por pessoa com critério determinístico: rank preferred se houver; senão a que tiver mais sitelinks no item da ocupação; desempate por QID. A área deriva dessa ocupação escolhida.
2. Ocupação só em português (rótulo pt); se não existir, usar a próxima ocupação; se nenhuma tiver pt, descartar o candidato e registrar no relatório.
3. Preservar acentos nos nomes e ocupações (nada de NFD/strip na saída). Teste: "Czesław Miłosz" e "Molière" mantêm acentos.
4. As 20 curadas continuam intocadas (nome/ano/ocupacao). Se o recálculo discordar, só listar.

## Etapa E — Relatório e números
Regerar `famosos.json` e `docs/roteiro/famosos-revisao.md`. O relatório deve trazer: distribuição por área ANTES e DEPOIS das correções; nº de datas com área dominante com `MINIMO_AREA` = 2 E com = 3; lista de TODOS os 1098 nomes por data com a ocupação escolhida e as outras ocupações (para o dono revisar); tabela de excluídos com motivo; lista das 5 curadas de política com a observação de que Vargas e Chirac não foram reconhecidos pelo filtro e por quê. NÃO alterar `MINIMO_AREA` (continua 2).

## Etapa F — Mutações
Para cada etapa: plantar, mostrar o teste que falha, restaurar, md5. Mutantes mínimos: remover palavras-chave; remover P1595; remover rank/precisão de data; remover dedup global; voltar a "primeira ocupação"; voltar a strip de acentos; semear lista do dono vazia. Reportar qualquer sobrevivente e se é equivalente.

## Entrega
Hashes dos commits, saída de `npm test` e `typecheck`, complexidade (topo 15), números do relatório, o que NÃO foi feito, e o que o dono precisa decidir.
