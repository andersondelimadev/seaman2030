# AGENTS.md — instruções para agentes de código (Antigravity e outros)

Papéis neste projeto: **Claude planeja e revisa; o agente de código (você) implementa; Anderson é o dono do produto e aprova.**

1. Leia `CLAUDE.md` (regras de trabalho; valem para você também) e `docs/HANDOFF.md` (estado do projeto).
2. Implemente **somente** a tarefa indicada em `docs/tarefas/`. Não invente escopo. Se a especificação estiver ambígua ou contradisser um ADR, **pare e pergunte ao Anderson**; não decida sozinho.
3. **Testes primeiro** (vermelho), depois o código (verde). Em seguida o **teste de mutação manual**: plante cada bug listado na tarefa, um por vez, e confirme que algum teste falha; restaure. Mutante que sobrevive = teste faltando.
4. Rodar de verdade e mostrar a saída: `cd web && npm ci && npm run typecheck && npm test`. Não afirme que passa sem rodar.
5. Não quebre as regras duras: entrada ≤ 10 palavras/120 caracteres antes do `Brain`; `domain/` não importa `brain/`, `chat/` nem `infra/`; o `Brain` só recebe o envelope; nada de `Date` dentro de `domain/` (o relógio entra por parâmetro); fala do bicho passa pelo `Guard`.
6. Commits pequenos, mensagem em português sem acentos problemáticos, um por tarefa. Não faça push sem o Anderson pedir.
7. Ao terminar, escreva no fim do arquivo da tarefa uma seção `## Resultado` (comandos rodados, contagem de testes, mutantes pegos/sobreviventes, dúvidas). Claude revisa a partir dela.
