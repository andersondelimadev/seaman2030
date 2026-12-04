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

## Resultado

### Commits por etapa (`ag/t26-5`, base `7356da3`)
- **Etapa A (`dda3d4a`):** `T26.5.A: evidencia ao vivo na Wikidata e correcao do mapa de QIDs bloqueados`
- **Etapa B (`5e39d0b`):** `T26.5.B: filtro por palavras-chave, P1595, P102/P463 e bloqueio de Himmler e bin Laden`
- **Etapa C (`09a5310`):** `T26.5.C: datas best-rank com precisao de dia e deduplicacao global`
- **Etapa D (`a972e82`):** `T26.5.D: selecao deterministica de ocupacao em pt, area derivada e acentos preservados`
- **Etapa E (`d4f59d1`):** `T26.5.E: regera famosos.json e relatorio famosos-revisao.md com estatisticas antes/depois`

### Etapa A — Tabela QID → rótulo ao vivo (`query.wikidata.org/sparql`, 2026-12-04)
| QID antigo/novo | Rótulo EN (ao vivo) | Rótulo PT (ao vivo) | Ação |
|---|---|---|---|
| `Q183318` | `Dictator` | `ditador` | mantido |
| `Q1049365` | `NGC 2491` (galáxia) | `-` | **removido** (estava errado) |
| `Q154549` | `carpenter` | `carpinteiro` | **removido** (estava errado) |
| `Q207978` | `consul` | `cônsul` | **removido** (estava errado) |
| `Q2354032` | `Straulino` (desambiguação) | `Straulino` | **removido** (estava errado) |
| `Q18074503` | `installation artist` | `artista de instalações` | **removido** (estava errado) |
| `Q2159907` | `criminal` | `criminoso` | mantido |
| `Q484188` | `serial killer` | `assassino em série` | mantido |
| `Q10715740` | `-` (`family`) | `-` | **removido** (estava errado) |
| `Q973658` | `Caudillo` | `caudilho` | adicionado |
| `Q12414919` | `terrorist` | `terrorista` | adicionado (P106 bin Laden) |
| `Q21512362` | `jihadist` | `Jihadista` | adicionado (P106 bin Laden) |
| `Q11075015` | `war criminal` | `criminoso de guerra` | adicionado |
| `Q134499738` | `Holocaust perpetrator` | `-` | adicionado (P106 Himmler e Hitler) |
| `Q162312` | `Reichsführer-SS` | `Reichsführer-SS` | adicionado (P39 Himmler) |
| `Q56543065` | `General Emir of Al-Qaeda` | `-` | adicionado (P39 bin Laden) |
| `Q7167` *(ref. plano)* | `colonialism` | `colonialismo` | **não** usado em `QIDS_PARTIDOS_ORG_BLOQUEADOS` |
| `Q7320` | `Nazi Party` | `Partido Nacional-Socialista...` | adicionado a `QIDS_PARTIDOS_ORG_BLOQUEADOS` (mais `Q139596`, `Q44687`, `Q43250`, `Q34490` etc.) |

### Verificações (`cd web/`)
- `npm run typecheck` (`tsc --noEmit`): exit 0 (sem erros).
- `npm test` (`vitest run`):
  ```text
  Test Files  23 passed (23)
       Tests  441 passed (441)
  ```
- `node tools/complexidade.cjs` (topo 15; nenhuma função nova com CC > 8):
  ```text
  funcoes 322 media 2.58 max 22
  {"1-5":288,"6-10":23,"11-15":7,"16-20":3,"21+":1}
   22 src\chat\handleTurn.ts handleTurn L49
   19 src\domain\config.ts validarEvolucao L289
   17 src\domain\campos.ts lerPreferencia L131
   17 src\domain\scene.ts valorCompativel L50
   15 src\domain\colonia.ts avancarColonia L372
   15 src\domain\config.ts validarColonia L208
   14 src\domain\config.ts validarVida L148
   14 src\domain\data.ts lerDia L101
   13 src\domain\arvore.ts mapearCena L20
   12 src\domain\arvore.ts lacunas L67
   11 src\domain\signos.ts relacaoEntre L80
    9 src\domain\arvore.ts lacunasCampo L49
    9 src\domain\config.ts mesclarSemMutar L389
    9 src\domain\data.ts parseDataCompleta L149
    9 src\domain\vida.ts entregarAviso L85
  ```

### Números do relatório (`docs/roteiro/famosos-revisao.md`)
- **Total:** `366` datas, `1098` pessoas (`0` repetidas; `0` datas com `< 3` pessoas; `22` com `brasil: true`; `1057` candidatos excluídos pelo filtro).
- **Datas com área dominante:** `203` com `MINIMO_AREA = 2` (antes: `195`); `28` com `MINIMO_AREA = 3` (antes: `25`).
- **Distribuição por área (ANTES × DEPOIS):**
  - `literatura`: `241` → `393` (`+152`)
  - `cinema-tv`: `363` → `306` (`-57`)
  - `outros`: `57` → `149` (`+92`)
  - `ciencia`: `215` → `130` (`-85`)
  - `musica`: `117` → `63` (`-54`)
  - `esporte`: `54` → `43` (`-11`)
  - `desenho-artes`: `45` → `9` (`-36`)
  - `politica`: `5` → `5` (`+0`, todas nas 20 curadas)
  - `culinaria`: `1` → `0` (`-1`)

### Etapa F — Mutação manual (`git worktree add ../rev HEAD`, restaurado e MD5 conferido contra `git show HEAD:<arquivo>`)
| # | Arquivo | Mutante | Resultado | Teste que pegou | MD5 igual ao HEAD |
|---|---------|---------|-----------|-----------------|-------------------|
| 1 | `web/tools/lib/filtro-famosos.cjs` | remover palavras-chave (`PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO = []`) | MORTO | `rejeita por palavras-chave (EN/PT), P1595 (acusacao) e P102/P463...` | sim |
| 2 | `web/tools/lib/filtro-famosos.cjs` | remover checagem de `P1595` | MORTO | `rejeita por palavras-chave (EN/PT), P1595 (acusacao) e P102/P463...` | sim |
| 3 | `web/tools/lib/filtro-famosos.cjs` | remover checagem de `P102`/`P463` | MORTO | `rejeita por palavras-chave (EN/PT), P1595 (acusacao) e P102/P463...` | sim |
| 4 | `web/tools/lib/processar-famosos.cjs` | remover filtro de rank e precisão de data | MORTO | `datas best-rank e deduplicacao global...` | sim |
| 5 | `web/tools/lib/processar-famosos.cjs` | remover deduplicação global | MORTO | `datas best-rank e deduplicacao global...` | sim |
| 6 | `web/tools/lib/processar-famosos.cjs` | voltar `escolherOcupacao` à primeira ocupação | MORTO | `ocupacao deterministica em pt (preferred > sitelinks > QID)...` | sim |
| 7 | `web/tools/lib/processar-famosos.cjs` | voltar `limparTextoPreservandoAcentos` a strip NFD | MORTO | `ocupacao deterministica em pt... e acentos preservados` | sim |
| 8 | `web/src/data/famosos-bloqueados.json` | semear lista do dono vazia (`[]`) | MORTO | `dados reais: lista de bloqueados nao e vazia (>= 2)...` | sim |

- **Sobreviventes:** 0 (8/8 mortos).

### O que NÃO foi feito e o que o dono precisa decidir
- **Não foi feito:** não foram bloqueados candidatos além de Himmler (`Q43067`) e bin Laden (`Q1317`); `MINIMO_AREA` continua `2` em `web/src/domain/config.ts`; as `20` datas curadas (incluindo `01-15 Moliere` sem acento e as `5` de política: `Martin Luther King Jr.`, `Abraham Lincoln`, `Getulio Vargas`, `Elizabeth I`, `Jacques Chirac`) não foram tocadas; não houve `git push`.
- **O dono precisa decidir:**
  1. Se quer bloquear mais alguma figura listada em `docs/roteiro/famosos-revisao.md` (ex.: figuras controversas ou curadas como `Getulio Vargas` e `Jacques Chirac`).
  2. Se mantém `MINIMO_AREA = 2` (`203` datas com comentário de área) ou muda para `3` (`28` datas).
  3. Casos onde a Wikidata sem `preferred` deu mais sitelinks a uma ocupação secundária em vez da principal (ex.: `05-11 Salvador Dalí` saiu como `ator` / `cinema-tv`, e `06-03 Rafael Nadal` saiu como `modelo` / `outros`) — ajustar manualmente ou adicionar peso/exclusão de ocupações secundárias como `"modelo"`.
