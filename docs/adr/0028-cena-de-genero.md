# ADR-0028 — Cena de gênero do jogador

- **Status:** Proposto (2026-12-01; atualizado 2026-12-03)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; itens em **SUPOSIÇÃO** aguardam OK do dono; os demais pontos estão **EM ABERTO** sem decisão.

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
3. **Obrigatoriedade, desistência, retomada de 3 em 3 minutos e trava de evolução:**
   - `"Outro"`, `"não sei"` e `"prefiro não dizer"` **não** são respostas válidas.
   - O Dogman insiste; sem resposta, pergunta mais uma vez como se o jogador fosse burro; sem resposta, desiste.
   - Os **`3` minutos** contam com o jogador **dentro do jogo**, tentando obter respostas. Ele tenta de novo sempre **de `3` em `3` minutos**.
   - Durante esse intervalo, se o jogador diz `"oi"`, o Dogman responde algo como `"oi"`; se insiste em `"fale comigo"`, às vezes responde `"talvez mais tarde"`, `"um outro momento"` ou `"deixe de ser apressado"`. A intenção é **dar frustração ao jogador** de propósito, pois nem sempre se pode falar com as pessoas quando se quer.
   - Depois de **`3` tentativas sem resposta**, a pergunta **passa para o próximo dia** e **não há continuidade evolutiva**: o Dogman permanece no mesmo estado evolutivo, com a frustração/raiva (condição obrigatória para a evolução, ADR-0026).
   - O **Tailson** (ADR-0021) informa que a criatura é extremamente misteriosa e que aparentemente evolui de acordo com as respostas do jogador.
4. **Tensão com ADR-0016 e exigência no ADR-0007:**
   - **Tensão com ADR-0016:** no ADR-0016 campos sensíveis são opcionais (aceitando recusa) e exigem consentimento específico; nesta cena a resposta é obrigatória para liberar a evolução.
   - **Consentimento (ADR-0007):** o texto de consentimento deve citar explicitamente a pergunta obrigatória de gênero e o caráter filosófico/existencial da experiência.
5. **Complemento DECIDIDO (Anderson, 2026-12-03):**
   - **Ordem no Dia 2:** a cena de gênero **abre o `Dia 2 de jogo`, ANTES do cadastro (ADR-0016)**. Isso fecha a pendência *"ordem da cena dentro do Dia 2"*.
   - **Primeira fala do Dogman no Dia 2 (literal):** `"É meio difícil entender o que está do outro lado da tela, você por acaso é macho, fêmea ou não binário? Lembrando que isso já era para estar estabelecido."`
6. **Falas ao passar a pergunta ao dia seguinte (DECIDIDO pelo dono em 2026-12-01 ou 2026-12-02; dia exato não registrado; só registrado neste ADR em 2026-12-03):**
   - Após as `3` tentativas, o Dogman diz coisas como `"saia daqui"`, `"vamos falar amanhã"` e `"deixe para um outro momento"` — **direção do dono, não lista final de falas**.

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
- **INTERPRETAÇÃO a confirmar com o dono:**
  - `3` tentativas = `3` rodadas de (pergunta + repetição);
  - `"próximo dia"` = próximo `Dia N de jogo` ou dia em tempo real;
  - se a pergunta repete sem fim nos dias seguintes;
  - se o Tailson avisa uma vez ou sempre;
  - se a raiva decai;
  - se `"oi"` / `"fale comigo"` reiniciam a contagem de `3` minutos;
  - conversa curta (`"oi"`, `"fale comigo"`) tratada pelo motor antes de contar como resposta inválida.
- **Texto exato das falas** nos dois tons (`normal` e `passivo-agressivo`), incluindo explicitamente que o texto exato da fala de `repete` (*"como se o jogador fosse burro"*) continua pendente (além das falas finais de desistência/passagem de dia e respostas por ramo).
- **Pressuposto da frase de abertura:** `"isso já era para estar estabelecido"` pressupõe uma resposta anterior; no primeiro acesso do `Dia 2 de jogo` ninguém respondeu nada ainda — o que o jogo considera `"estabelecido"` e quando? A fala é mantida literalmente como está até o dono decidir; não reescrever.
- **Palavras aceitas** na leitura determinística.
- **Número de tentativas antes de desistir** em cada rodada (hoje o motor repete em `3` níveis).
- **Se o contato pendente ao sair do jogo** segue a regra de observação do ADR-0025.
- **Como o Dogman fala primeiro no cliente.**
- **Se o Dogman tem gênero próprio.**
- **Se a LLM pode receber o gênero** (hoje não recebe dados da ficha, ADR-0007 e ADR-0016).
- **Resposta do jogador à fala do ramo `"macho"`.**

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - (2026-12-01) pergunta macho/fêmea/não binário, respostas por ramo, obrigatoriedade, desistência, retomada de `3` em `3` minutos e trava de evolução (itens 1 a 4);
  - (2026-12-03) a cena abre o `Dia 2 de jogo` antes do cadastro e a primeira fala é a frase literal do item 5;
  - (2026-12-01 ou 2026-12-02; dia exato não registrado) falas ao passar a pergunta ao dia seguinte, como direção (item 6).
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - a frase literal do item 5 é a fala de `abertura` da cena;
  - ela passa pelo `Guard` (já cumpre as regras de TTS: sem link, emoji nem símbolos);
  - o limite de `10` palavras / `120` caracteres (ADR-0009) vale apenas para a resposta do jogador, não para a fala do bicho.
- **EM ABERTO:** tudo o que está em **Pendências** acima, em especial o pressuposto da frase de abertura ("já era para estar estabelecido") e o texto exato da fala de `repete`.
