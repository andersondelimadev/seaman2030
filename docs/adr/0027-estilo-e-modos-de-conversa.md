# ADR-0027 — Estilo de fala e modos de conversa

- **Status:** Proposto (2026-12-01; atualizado 2026-12-03)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; os demais pontos estão **EM ABERTO** sem decisão.

## Contexto
As falas e perguntas precisam equilibrar personalidade marcante com o andamento da campanha por `Dia N de jogo` e o papel híbrido da LLM (ADR-0002). O dono definiu o tom desejado, os modos de interação (responder ao jogador e puxar conversa), os comentários sobre lançamentos recentes e o recorte de contexto das "coisas principais", mantendo em aberto os detalhes técnicos e operacionais.

## Decisão (DECIDIDO pelo dono, 2026-12-01)
1. **Tom das falas:**
   - Falas **ácidas, sarcásticas e filosóficas, mas informativas**, em praticamente todo assunto, sempre ligadas ao tema de cada `Dia N de jogo`.
2. **Dois modos de conversa:**
   - **Conversa livre:** o Dogman responde ao que o jogador falar.
   - **Puxar conversa:** o Dogman também puxa conversa com perguntas de **sim ou não**, de **números e datas**, e de **trabalho**.
   - O jogador responde, sendo o assunto **sensível ou não** (respeitando as regras de privacidade e consentimento dos ADR-0007 e ADR-0016).
3. **Lançamentos recentes e contexto limitado das coisas principais:**
   - O Dogman comenta **álbuns e atores lançados recentemente**, no mesmo estilo.
   - *"Ele vai ter um contexto das coisas principais"*: o Dogman conhece apenas um **conjunto limitado de coisas principais**, não tudo — a LLM só fala sobre o que o servidor entregar no contexto.
   - Fora desse contexto, ele responde *"isso eu não escuto"* e promete falar o que acha em outro momento, porque *"ele procura saber de tudo, mas não sabe de absolutamente tudo"*. A promessa vira **fato guardado** (**tópico pendente de opinião**), **decidido pelo motor**; a LLM só dá voz (ADR-0002).
4. **Palavras relativamente desconhecidas (sem regra no roteiro):**
   - Para palavras relativamente desconhecidas e sem regra no roteiro, o Dogman responde provocações curtas — direção dada pelo dono (2026-12-01; exemplos de **direção, não lista final**): `"Allooooooo"`, `"o que você quer"`, `"vindo, vossa majestade"`, `"Espero que seja importante"`, `"O que você realmente quer"`, `"Você é mesmo um chato"`, `"Simm?"` e coisas assim.
   - O dono enviará depois **palavras específicas com respostas específicas** para compor a tabela do roteiro.
5. **Repetição e tédio (DECIDIDO pelo dono em 2026-12-01 ou 2026-12-02; dia exato não registrado):**
   - *"O jogo só aguenta a repetição."* O jogador é quem precisa estar interessado; o jogo não prende a atenção dele nem reage ao tédio.
6. **Ligação com ADRs existentes:**
   - **ADR-0002 (papel híbrido da LLM):** a LLM **só fala**; o motor continua responsável por estado, regras, progressão de cenas, tópicos pendentes e fatos.
   - **ADR-0009 (entrada curta):** o limite de `10` palavras / `120` caracteres antes do `Brain` continua como regra base, ficando **em aberto** se vale igual na conversa livre.
   - **ADR-0013 (fronteira e `Guard`):** toda fala devolvida ao jogador passa pelo `Guard`, e o `Brain` recebe apenas o envelope `{apelido, mensagem, fatos}`.
   - **ADR-0006 (teto técnico):** o teto de mensagens/turnos por dia de jogo, tokens e timeout aplica-se à conversa com LLM, ficando **em aberto** o teto final de mensagens por dia.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Menos risco de fato inventado e custo previsível ao limitar o contexto às coisas principais | Trabalho de manter e atualizar a lista das coisas principais |
| Personalidade clara (ácida, sarcástica, filosófica e informativa) ligada aos temas diários | Maior risco de tom inadequado fora do roteiro fixo (exige `Guard` e revisão) |
| Conversa livre combinada com perguntas guiadas aumenta naturalidade e vínculo | Incerteza de custo/latência e necessidade de definir como conversa livre interage com cenas |

## Consequências
- Mantém a separação entre motor determinístico e fala via LLM (ADR-0002, ADR-0013).
- O motor passa a registrar tópicos pendentes de opinião como fatos estruturados quando o assunto estiver fora do contexto entregue.
- Exige definição posterior dos itens em aberto antes de integrar o provedor real de LLM e a árvore de falas por dia de jogo.

## Pendências (EM ABERTO — não decidir)
- **Curadoria das coisas principais:** quem cura a lista (dono à mão ou fonte automática), tamanho inicial, frequência de atualização e onde ela mora (configuração, ADR-0024).
- **Retorno ao tópico prometido:** quando e como o Dogman volta ao tópico pendente (dando opinião ou fazendo pergunta), limite de tópicos pendentes, se o tópico alimenta a curadoria, e se ele pode lembrar a promessa por conta própria entre sessões (vida entre conversas).
- **Provedor de LLM** a utilizar.
- **Regra para humor sobre pessoas reais** (limites editoriais e de segurança).
- **Teto de mensagens por dia de jogo** (ADR-0006).
- **Se o limite de `10` palavras e `120` caracteres vale na conversa livre** (ADR-0009).
- **Se a conversa livre cobra resposta como as cenas** (ex.: raiva/rancor ou avanço de passo).
- **Consentimento (ADR-0007):** texto precisa citar o envio do texto do jogador ao provedor de LLM.
- **Palavras desconhecidas e tabela específica:** se a lista vale também dentro de cena com pergunta pendente; se muda com tom e raiva; como o motor reconhece `"palavra desconhecida"`; tamanho mínimo da lista para não repetir; e tabela de palavras específicas com respostas específicas (a chegar do dono).
- **Árvore de falas por dia de jogo** e **tabela de famosos** (hoje `20` de `366` datas).
