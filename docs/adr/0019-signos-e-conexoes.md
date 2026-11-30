# ADR-0019 — Signos e conexões no cadastro do Dia 1 de jogo

- **Status:** Aceito (2026-11-29)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Depois da coleta de datas no Dia 1 de jogo (jogador, pai, mãe e, condicionalmente, cônjuge), o bicho pode comentar o signo de cada pessoa e a conexão entre eles (por elemento do zodíaco), aprofundando o vínculo sem usar LLM.

## Decisão
1. **Signos por faixas padrão:** `web/src/domain/signos.ts` (puro) mapeia `(dia, mes)` para os 12 signos (`29/02` = Peixes) e seus 4 elementos (`fogo`, `terra`, `ar`, `agua`).
2. **Conexão por elemento e precedência:** `relacaoEntre(a, b)` devolve `"opostos" | "mesmo-elemento" | "combinam" | "atrito"`:
   - **Precedência:** signos a 6 posições no zodíaco (`opostos`) são sempre pares `fogo-ar` ou `terra-agua` (que também seriam `combinam`). Por isso, `"opostos"` é avaliado **antes** de `"combinam"`, seguido por `"mesmo-elemento"`, `"combinam"` (`fogo-ar`, `terra-agua`) e `"atrito"` (`fogo-agua`, `terra-ar`). A relação é estritamente simétrica.
   - **Trio (jogador, pai, mãe):** `lerTrio` devolve `"todos-iguais" | "dois-iguais" | "todos-diferentes" | "incompleto"` (0, 1 ou 2 signos).
3. **Cena condicional:** `Scene` ganha `condicao?: { campo: string; valor: string }`. A cena `nascimento-conjuge` (`dia-mes`, opcional) só entra quando `ficha.conjuge?.valor === "sim"`.
4. **Falas montadas por código:** modelos em `web/src/brain/scenes/falas-signos.ts` por relação/trio/casal e por tom (`normal`, `passivo-agressivo`), todos validados pelo `Guard`.
5. **Privacidade:** `TurnState` recebe `ficha` do servidor apenas para montar a fala de conexão em campos `dia-mes` com valor; a `ficha` **nunca** é enviada ao `Brain`, dados de terceiros continuam só com dia/mês, e menor bloqueado ou `"desconhecido"`/`"recusou"` não geram signo.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Comentários personalizados e simétricos sem custo de LLM | Regras astrológicas fixas (sem cúspide/horário) |
| Cena do cônjuge só aparece para quem tem cônjuge | Roteiro deixa de ser lista linear fixa e passa a pular cenas por condição |
| Ficha preservada fora do `Brain` | `TurnState` carrega `ficha` em memória no servidor |

## Consequências
- Novo módulo puro `web/src/domain/signos.ts` e modelos em `web/src/brain/scenes/falas-signos.ts`.
- Nova cena condicional `nascimento-conjuge` em `web/src/brain/scenes/dia1-cadastro.ts`.
- `handleTurn.ts` e `web/src/dev/server.ts` passam a repassar `ficha` e pular cenas cuja condição não bate.

## Pendências
- Persistir `ficha` e `nascimento-conjuge` no banco na Fatia 0 (passo 2).
- Atualizar `arvore.ts` (`lacunas`/`mapearCena`) para cenas com `campo` e `condicao` (T6).

## Modularidade
- **Fronteiras:** `domain/signos.ts` é puro; `brain/scenes/falas-signos.ts` guarda os modelos tipados por relação/casal/trio; `chat/complementos.ts` monta o complemento sem poluir `handleTurn.ts`.
- **Conascência aceita:** `ID_CAMPO` compartilhado entre `dia1-cadastro.ts` e `chat/complementos.ts` para ler jogador/pai na `ficha` (conascência de nome explícita por constantes, em vez de strings soltas).
- **Conascência removida:** strings soltas de ID substituídas por `ID_CAMPO`, `Campo.dono` fechado (`"jogador" | "pai" | "mae" | "conjuge"`), `condicao.igual` tipada como `Valor` e validada em `validarRoteiro`, e marcadores `{signo}`/`{outro}`/`{dono}` substituídos por funções tipadas.
