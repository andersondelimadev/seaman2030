# ADR-0028 — Cena de gênero do jogador

- **Status:** Proposto (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; os demais pontos estão **EM ABERTO** sem decisão.

## Contexto
Durante as perguntas de conhecimento sobre o jogador (ADR-0016), o dono pediu uma cena específica perguntando o gênero do jogador, mantendo o caráter filosófico do jogo e o cuidado com dados sensíveis (ADR-0007, ADR-0016).

## Decisão (DECIDIDO pelo dono, 2026-12-01)
1. **Pergunta e opções principais:**
   - O Dogman pergunta ao jogador se ele é **macho**, **fêmea** ou **não binário**.
   - O dono considera o tópico **relativamente sensível, mas adequado a um jogo filosófico**.
2. **Direção da resposta por ramo (sem texto final definido):**
   - **Macho:** o Dogman diz que preferiria que o jogador fosse cuidado por uma criatura fêmea, mas não tem o poder de escolher.
   - **Fêmea:** o Dogman diz que está interessado e feliz de conhecer, mesmo a uma tela de distância.
   - **Não binário:** o Dogman diz que também é um ser similar e que já têm coisas em comum.
3. **Risco registrado:**
   - A fala do ramo **"macho"** deve ser redigida com cuidado para **não parecer julgamento do jogador**.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Cena alinhada ao tom filosófico do jogo, com inclusão explícita da opção não binária | Mais um dado potencialmente sensível exigindo cuidado de consentimento e privacidade (ADR-0007, ADR-0016) |
| Respostas distintas e memoráveis por ramo sem depender de LLM | Risco editorial na redação do ramo "macho" (não soar como julgamento) e mais casos de leitura para testar |

## Consequências
- Exige definição posterior de leitura determinística, consentimento aplicável e proteção de privacidade antes de entrar no roteiro e no código (ADR-0016).
- As falas finais (quando redigidas) devem passar pelo `Guard` (ADR-0013).

## Pendências (EM ABERTO — não decidir)
- **Texto exato das falas** nos dois tons (`normal` e `passivo-agressivo`).
- **Palavras aceitas na leitura** determinística.
- **`Dia N de jogo` e ordem da cena** no plano da campanha.
- **Consentimento específico ou geral** (ADR-0007, ADR-0016).
- **Fala para `"outro"`, `"não sei"` e recusa**.
- **Se o Dogman tem gênero próprio.**
- **Se a LLM pode receber o gênero** (hoje não recebe dados da ficha, ADR-0007 e ADR-0016).
