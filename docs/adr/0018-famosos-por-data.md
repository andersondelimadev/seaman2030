# ADR-0018 — Aniversariante famoso por data de nascimento

- **Status:** Aceito (2026-11-29)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Quando o jogador informa uma data de nascimento (dele, do pai ou da mãe) nas cenas de campo do Dia 1 de jogo, o bicho pode comentar que alguém famoso também nasceu naquele dia e mês. Isso dá personalidade e memória sem custo de LLM e sem chamadas externas em tempo de jogo.

## Decisão
1. **Tabela estática por dia e mês:** armazenar em `web/src/data/famosos.json` uma tabela indexada por `"MM-DD"` (366 chaves, incluindo `"02-29"`), com lista de pessoas `{ nome, ano, ocupacao, brasil?, area? }` gerada offline por `web/tools/gerar-famosos.cjs` (Wikidata SPARQL, CC0 — detalhes, mapa de áreas e comentário por área dominante no **ADR-0029**). Nenhuma chamada de rede ocorre durante o jogo.
2. **Frase montada por código (nunca pela LLM, ADR-0013):** modelos fixos em `web/src/brain/scenes/falas-famosos.ts` por tom (`normal` e `passivo-agressivo`), usando `{nome}`, `{ano}`, `{ocupacao}` e `{dono}` (`"o seu pai"`, `"a sua mãe"`, `"você"`). Toda fala montada passa no `Guard`.
3. **Privacidade e portão de idade:** a busca usa **só dia e mês** (o ano do jogador nunca entra na busca); menor bloqueado (`bloqueado: true`) **não gera fala de famoso**, e `recusou`/`desconhecido` também não. O `Brain` nunca recebe o nome do famoso nem a data.
4. **Sem repetição na sessão:** `escolherFamoso(dia, mes, rng, jaUsados)` evita repetir nomes já citados na mesma sessão enquanto houver opção disponível.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Zero latência, zero custo de LLM e zero chamada externa em produção | Base fixa que precisa de regeneração manual se quiser atualizar |
| Determinismo com `rng` fixo e validação garantida pelo `Guard` | Variedade limitada aos modelos e pessoas da tabela estática |
| Privacidade preservada (só dia/mês, nada para LLM) | Menor bloqueado e recusas ficam sem comentário extra |

## Consequências
- Novo módulo puro `web/src/domain/famosos.ts` (sem `Date`, sem `brain/`, `chat/` ou `infra/`).
- Novos modelos em `web/src/brain/scenes/falas-famosos.ts` e integração em `handleTurn.ts`.
- O servidor dev (`web/src/dev/server.ts`) passa a guardar `famososUsados` por sessão em memória.

## Pendências
- Revisar/enriquecer `famosos.json` com mais personalidades brasileiras (`brasil: true`) se necessário.
- Decidir se o nome do famoso citado entra ou não no caderninho de fatos no futuro (por ora, não entra).

## Modularidade
- **Fronteiras:** `domain/famosos.ts` é puro (não importa `data/`, `brain/`, `chat/` ou `infra/`); `brain/scenes/falas-famosos.ts` guarda os modelos de fala tipados; `chat/complementos.ts` orquestra e recebe `tabelaFamosos` por injeção.
- **Conascência aceita:** formato da chave `"MM-DD"` entre `famosos.json` e `chaveDiaMes` (conascência de algoritmo/significado; distância média, validada por testes de fronteira incluindo `"02-29"`).
- **Conascência removida:** removido `import famosos.json` de `chat/handleTurn.ts` (agora injetado pela raiz de composição); marcadores de string (`{nome}`, `{dono}`) substituídos por funções tipadas (`ModeloFamoso`).
