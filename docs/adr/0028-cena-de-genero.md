# ADR-0028 — Cena de gênero do jogador

- **Status:** Proposto (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; os demais pontos estão **EM ABERTO** sem decisão.

## Contexto
Durante as perguntas de conhecimento sobre o jogador a partir do `Dia 2 de jogo` (ADR-0016, ADR-0021), o dono definiu uma cena de gênero com papel filosófico e existencial, que também funciona como trava de evolução (ADR-0026). Isso cria tensão direta com a regra atual de campos sensíveis opcionais do ADR-0016 e exige aviso explícito no consentimento (ADR-0007).

## Decisão (DECIDIDO pelo dono, 2026-12-01)
1. **Pergunta e opções principais:**
   - A cena entra a partir do **`Dia 2 de jogo`**.
   - O Dogman pergunta se o jogador é **macho**, **fêmea** ou **não binário**.
   - O tópico é sensível, mas o jogo é filosófico e existencial; **o jogo julga o jogador por ser homem, de propósito (*"esse é o objetivo"*)**.
2. **Direção da resposta por ramo (sem texto final definido):**
   - **Macho:** o Dogman diz que preferiria que o jogador fosse cuidado por uma criatura fêmea, mas não tem o poder de escolher.
   - **Fêmea:** diz que está interessado e feliz de conhecer, mesmo a uma tela de distância.
   - **Não binário:** diz que o Dogman também é um ser similar e que já têm coisas em comum.
3. **Obrigatoriedade, desistência, retomada e trava de evolução:**
   - `"Outro"`, `"não sei"` e `"prefiro não dizer"` **não** são respostas válidas.
   - O Dogman insiste; sem resposta, pergunta mais uma vez como se o jogador fosse burro; sem resposta, desiste.
   - Cerca de **`3` minutos** depois, o Dogman tenta contato de novo.
   - **Sem a resposta, o animal não evolui** (condição obrigatória para a evolução, ADR-0026).
4. **Tensão com ADR-0016 e exigência no ADR-0007:**
   - **Tensão com ADR-0016:** no ADR-0016 campos sensíveis são opcionais (aceitando recusa) e exigem consentimento específico; nesta cena a resposta é obrigatória para liberar a evolução.
   - **Consentimento (ADR-0007):** o texto de consentimento deve citar explicitamente a pergunta obrigatória de gênero e o caráter filosófico/existencial da experiência.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Fidelidade ao tom filosófico, existencial e provocador pedido pelo dono | Tensão direta com o ADR-0016 (campos sensíveis opcionais) e necessidade de explicitar isso no consentimento (ADR-0007) |
| Trava real de evolução ligada ao vínculo e à resposta do jogador | Risco de abandono ou rejeição por jogadores desconfortáveis com o julgamento intencional |
| Inclusão explícita da resposta não binária | Nova mecânica de desistência e retomada após ~3 min com o Dogman falando primeiro |

## Consequências
- Exige atualização do texto de consentimento (ADR-0007) e resolução da tensão com o ADR-0016 antes da implementação em código.
- A evolução (ADR-0026) passa a depender do cumprimento desta cena.
- As falas finais (quando redigidas) devem passar pelo `Guard` (ADR-0013).

## Pendências (EM ABERTO — não decidir)
- **Texto exato das falas** nos dois tons (`normal` e `passivo-agressivo`).
- **Palavras aceitas** na leitura determinística.
- **Ordem da cena** dentro do `Dia 2 de jogo`.
- **Número de tentativas antes de desistir** (hoje o motor repete em `3` níveis).
- **Se os `3` minutos contam só com o jogador presente** e se o contato fica pendente quando ele sai (ADR-0025).
- **Quantas vezes ele tenta de novo** e se o intervalo cresce.
- **Como o Dogman fala primeiro no cliente.**
- **Se o Dogman tem gênero próprio.**
- **Se a LLM pode receber o gênero** (hoje não recebe dados da ficha, ADR-0007 e ADR-0016).
- **Resposta do jogador à fala do ramo `"macho"`.**
