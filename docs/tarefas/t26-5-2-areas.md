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
