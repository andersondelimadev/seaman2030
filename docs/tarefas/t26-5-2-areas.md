# T26.5.2 — Correção manual das áreas dos famosos (ESPECIFICAÇÃO)

- **Origem:** revisão do Claude Code da T26.5.1 (2026-12-04): a `area` derivada da Wikidata erra muito (Dalí=cinema-tv, Rihanna=cinema-tv, Madre Teresa=musica, Ronaldinho=literatura, Che Guevara=ciencia, e dezenas de políticos em `literatura`).
- **DECIDIDO (dono, 2026-12-04):** "corrigir à mão as óbvias".
- **O que o revisor fez (SUPOSIÇÃO, aguarda OK):** `docs/tarefas/t26-5-2-areas-curadas.json` mapeia **317 nomes** para a área correta (todos conferidos como presentes na tabela de `ag/t26-5-1`). Não é a lista toda: só o que é óbvio pelo nome. Não corrige a ocupação (já removida).
- **Regra de política:** a área `politica` fica só com as 5 curadas; políticos, monarcas, papas e ativistas políticos vão para `outros` (o dono não pediu comentários de política).
- **Concessão:** ganhamos fala certa nas pessoas corrigidas; pagamos uma tabela manual que o gerador precisa respeitar (senão uma regeração desfaz tudo) e **o resto da tabela (≈780 pessoas) continua sem revisão humana**; as áreas ainda podem errar em casos não óbvios.

## Prompt para o Antigravity (enviar só com o OK do dono)
```text
Você é o Antigravity no repositório seaman2030. Dono: Anderson. Idioma: português do Brasil. Leia AGENTS.md, CLAUDE.md, docs/HANDOFF.md (13 e 14), docs/adr/0029 e docs/tarefas/t26-5-2-areas.md. Traga da branch claude/seaman2030-orientation-5049fd: git checkout claude/seaman2030-orientation-5049fd -- docs/tarefas/t26-5-2-areas.md docs/tarefas/t26-5-2-areas-curadas.json

TAREFA: T26.5.2. BRANCH `ag/t26-5-2` a partir de `ag/t26-5-1`. Sem git push. Um commit por etapa, "T26.5.2.x: ...", com Co-Authored-By.

A) Testes primeiro (vermelhos): (1) todo nome de web/src/data/famosos-areas-curadas.json existe na tabela famosos.json e a tabela tem exatamente a área curada; (2) todo valor do mapa está no conjunto de áreas permitido; (3) `politica` só aparece nas 5 pessoas curadas do dono (Martin Luther King Jr., Abraham Lincoln, Getulio Vargas, Elizabeth I, Jacques Chirac), nenhuma outra; (4) o gerador, ao regerar, aplica o mapa (regerar não desfaz a correção).
B) Copie docs/tarefas/t26-5-2-areas-curadas.json para web/src/data/famosos-areas-curadas.json e faça gerar-famosos.cjs aplicar o mapa depois de derivar a área. Se algum nome do mapa sumir da tabela por regeração, o gerador FALHA com mensagem clara (não ignora).
C) Aplique à famosos.json e regere famosos-revisao.md (contagem por área antes e depois). Não mexa em mais nada.
D) Mutação manual em cópia (git worktree add ../rev HEAD), md5 conferido: remover uma entrada do mapa, trocar a área de uma entrada, valor inválido, mapa não aplicado no gerador, uma pessoa fora das 5 em `politica`.
E) Saída REAL de npm test, npm run typecheck e node tools/complexidade.cjs; sobreviventes e se são equivalentes.

NÃO FAÇA: mexer em bloqueados, em expressões de área, em ocupação, em MINIMO_AREA nem nas outras listas de risco. Se algo contradisser um ADR ou ficar ambíguo, PARE e pergunte.
```

## Resultado

- **Branch:** `ag/t26-5-2` (a partir de `ag/t26-5-1` em `4b1551d`), sem `git push`.
- **Arquivos modificados/criados na implementação:**
  - `web/tests/famosos.test.ts` (4 testes novos `(T26.5.2-1)` a `(T26.5.2-4)`, incluindo propriedade `fast-check` com semente fixa `20261204`)
  - `web/src/data/famosos-areas-curadas.json` (cópia exata das 317 entradas de `docs/tarefas/t26-5-2-areas-curadas.json`)
  - `web/tools/lib/processar-famosos.cjs` (`validarAreasCuradas`, `aplicarAreasCuradas` e auxiliares, todas com CC <= 6)
  - `web/tools/gerar-famosos.cjs` (`carregarAreasCuradas`, `montarTabelaGerada` aplicando `aplicarAreasCuradas` após derivação e falhando se faltar algum nome do mapa; todas as funções novas/alteradas com CC <= 7)
  - `web/src/data/famosos.json` (áreas corrigidas via `node tools/gerar-famosos.cjs`)
  - `docs/roteiro/famosos-revisao.md` (relatório regerado com contagem ANTES x DEPOIS)
- **Fora de escopo preservado intocado:** `web/src/data/famosos-bloqueados.json`, `web/src/domain/famosos.ts` (`EXPRESSOES_AREA`), `web/src/domain/config.ts` (`MINIMO_AREA = 2`), `web/tools/lib/filtro-famosos.cjs`, `web/src/brain/scenes/falas-famosos.ts`, campo `ocupacao` (ausente).

### Contagem por área — ANTES (T26.5.1) x DEPOIS (T26.5.2)

- **Datas dominantes (`MINIMO_AREA = 2`):** `204` -> `158`
- **Datas dominantes (`MINIMO_AREA = 3`):** `28` -> `10`

| Área | Antes (T26.5.1) | Depois (T26.5.2) | Diferença |
|---|---|---|---|
| `literatura` | 393 | 308 | -85 |
| `cinema-tv` | 309 | 234 | -75 |
| `outros` | 144 | 181 | +37 |
| `ciencia` | 131 | 152 | +21 |
| `musica` | 63 | 117 | +54 |
| `esporte` | 44 | 68 | +24 |
| `desenho-artes` | 9 | 33 | +24 |
| `politica` | 5 | 5 | +0 |
| `culinaria` | 0 | 0 | +0 |

### Comandos rodados (saída real)

- **Etapa A (VERMELHO):** `cd web; npx vitest run tests/famosos.test.ts` -> `Test Files 1 failed (1) | Tests 4 failed | 30 passed (34)`.
- **Etapa C (`cd web; node tools/gerar-famosos.cjs`):** `Concluido: 366 datas, 1067 excluidos.` (usando cache local v3).
- **`cd web; npm run typecheck`:** `tsc --noEmit` -> exit `0` (sem erros).
- **`cd web; npm test`:** `Test Files 23 passed (23) | Tests 449 passed (449)` (`tests/famosos.test.ts` com 34 testes).
- **`cd web; node tools/complexidade.cjs`:** `funcoes 324 media 2.59 max 22` (`{"1-5":290,"6-10":23,"11-15":7,"16-20":3,"21+":1}` — `web/src/` inalterado; nas ferramentas editadas, novas/alteradas têm CC <= 7).

### Mutação manual (worktree `../rev`, MD5 conferido contra `git show HEAD:<arquivo>`)

Worktree `../rev` criada a partir de `d719b05`, rodada com `npx vitest run tests/famosos.test.ts`, restaurada e removida (`git worktree remove --force ../rev`).

| Mutante | Arquivo | Mutação plantada | Teste que falhou | MD5 (`HEAD` = restaurado) |
|---|---|---|---|---|
| M1 | `web/src/data/famosos-areas-curadas.json` | Remover `"Ed Sheeran": "musica"` | `(T26.5.2-1)` (`expected 316 to be >= 317`) | `7abb9944259924a8bbb653170d54eb03` |
| M2 | `web/src/data/famosos-areas-curadas.json` | Trocar `"Ed Sheeran"` para `"esporte"` | `(T26.5.2-1)` (`expected 'musica' to be 'esporte'`) | `7abb9944259924a8bbb653170d54eb03` |
| M3 | `web/src/data/famosos-areas-curadas.json` | Colocar área inválida `"astronomia"` | `(T26.5.2-1)` e `(T26.5.2-2)` (`Area invalida para Ed Sheeran: astronomia`) | `7abb9944259924a8bbb653170d54eb03` |
| M4 | `web/tools/gerar-famosos.cjs` | Desativar `aplicarAreasCuradas` em `montarTabelaGerada` (`const tabelaOrdenada = tabelaAntes;`) | `(T26.5.2-4)` (`expected 'cinema-tv' to be 'desenho-artes'`) | `63fc3ad2efe9553f6d6297902beba05e` |
| M5 | `web/src/data/famosos.json` | Alterar `area` de `"J. D. Salinger"` (`01-01`, fora das 5) para `"politica"` | `(T26.5.2-3)` (`expected [ 'J. D. Salinger', …(5) ] to have a length of 5 but got 6`) | `74cc882600e5d2f4e7a9eaba0b2d70ce` |

- **Sobreviventes:** `0` (todos os 5 mutantes foram mortos; nenhum equivalente).
- **Dúvidas:** Nenhuma.
