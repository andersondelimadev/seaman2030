# ADR-0027 — Estilo de fala e modos de conversa

- **Status:** Proposto (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; os demais pontos estão **EM ABERTO** sem decisão.

## Contexto
As falas e perguntas precisam equilibrar personalidade marcante com o andamento da campanha por `Dia N de jogo` e o papel híbrido da LLM (ADR-0002). O dono definiu o tom desejado, os dois modos de interação (responder ao jogador e puxar conversa) e o comentário sobre lançamentos recentes, mantendo em aberto os detalhes técnicos e operacionais.

## Decisão
1. **Tom das falas (DECIDIDO, 2026-12-01):**
   - Falas **ácidas, sarcásticas e filosóficas, mas informativas**, em praticamente todo assunto, sempre ligadas ao tema de cada `Dia N de jogo`.
2. **Dois modos de conversa (DECIDIDO, 2026-12-01):**
   - **Conversa livre:** o Dogman responde ao que o jogador falar.
   - **Puxar conversa:** o Dogman também puxa conversa com perguntas de **sim ou não**, de **números e datas**, e de **trabalho**.
   - O jogador responde, sendo o assunto **sensível ou não** (respeitando as regras de privacidade e consentimento dos ADR-0007 e ADR-0016).
3. **Lançamentos recentes (DECIDIDO, 2026-12-01):**
   - O Dogman comenta **álbuns e atores lançados recentemente**, no mesmo estilo ácido, sarcástico, filosófico e informativo.
4. **Ligação com ADRs existentes:**
   - **ADR-0002 (papel híbrido da LLM):** a LLM **só fala**; o motor continua responsável por estado, regras, progressão de cenas e fatos.
   - **ADR-0009 (entrada curta):** o limite de `10` palavras / `120` caracteres antes do `Brain` continua como regra base, ficando **em aberto** se vale igual na conversa livre.
   - **ADR-0013 (fronteira e `Guard`):** toda fala devolvida ao jogador passa pelo `Guard`, e o `Brain` recebe apenas o envelope `{apelido, mensagem, fatos}`.
   - **ADR-0006 (teto técnico):** o teto de mensagens/turnos por dia de jogo, tokens e timeout aplica-se à conversa com LLM, ficando **em aberto** o teto final de mensagens por dia.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Personalidade clara (ácida, sarcástica, filosófica e informativa) ligada aos temas diários | Maior risco de tom inadequado ou desvio fora do roteiro fixo (exige `Guard` e revisão) |
| Conversa livre combinada com perguntas guiadas aumenta naturalidade e vínculo | Incerteza de custo/latência e necessidade de definir como conversa livre interage com cenas |
| Comentários sobre álbuns e atores recentes aproximam o diálogo do presente | Dependência de fonte externa ou de mecanismo da LLM para dados atualizados |

## Consequências
- Mantém a separação entre motor determinístico e fala via LLM (ADR-0002, ADR-0013).
- Exige definição posterior dos itens em aberto antes de integrar o provedor real de LLM e a árvore de falas por dia de jogo.

## Pendências (EM ABERTO — não decidir)
- **Provedor de LLM** a utilizar.
- **Fonte dos lançamentos recentes** (dados externos vs busca pela LLM).
- **Regra para humor sobre pessoas reais** (limites editoriais e de segurança).
- **Teto de mensagens por dia de jogo** (ADR-0006).
- **Se o limite de `10` palavras e `120` caracteres vale na conversa livre** (ADR-0009).
- **Se a conversa livre cobra resposta como as cenas** (ex.: raiva/rancor ou avanço de passo).
- **Consentimento (ADR-0007):** texto precisa citar o envio do texto do jogador ao provedor de LLM.
- **Árvore de falas por dia de jogo** e **tabela de famosos** (hoje `20` de `366` datas).

## Decisões do dono / Em aberto
- **DECIDIDO (Decidido por: Anderson, 2026-12-01):**
  - Falas ácidas, sarcásticas e filosóficas, mas informativas, ligadas ao tema de cada dia de jogo;
  - O Dogman responde ao que o jogador falar (conversa livre) e puxa conversa (perguntas de sim/não, números/datas e trabalho);
  - O jogador responde, sendo o assunto sensível ou não;
  - O Dogman comenta álbuns e atores lançados recentemente no mesmo estilo.
- **EM ABERTO:**
  - Provedor de LLM; fonte dos lançamentos; regra para humor sobre pessoas reais; teto de mensagens por dia; limite de 10 palavras / 120 caracteres na conversa livre; cobrança de resposta na conversa livre; menção ao envio de texto no consentimento; árvore de falas por dia e tabela de famosos (`20/366`).
