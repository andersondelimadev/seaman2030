# ADR-0006 — Custo: sem limite de produto, com teto técnico de segurança

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto (sem limite de produto por ora; valores do teto técnico aprovados)

## Contexto
Chave de API própria, em plano gratuito, único jogador. **Hoje não há provedor de LLM.** Estes limites só entram em código quando existir um `LlmBrain` real.

## Decisão
- **Sem limite de produto** por enquanto.
- **Teto técnico configurável** por variável de ambiente:

| Limite | Valor | Observação |
|---|---|---|
| Turnos por dia por jogador | 200 | uma sessão de 3 h a 1 mensagem por minuto dá cerca de 180 |
| Entrada do jogador | 10 palavras / 120 caracteres | definido no ADR-0009 |
| Resposta da LLM | cerca de 300 tokens no máximo | o bicho deve responder em 1 ou 2 frases |
| Tempo máximo por resposta | 15 s | passou disso, cai na fala de reserva |

- Erros de limite (HTTP 429), timeout ou falha da LLM caem na **fala roteirizada de reserva** (ADR-0002).

## Alternativas descartadas
- Cota paga ou "pular dias" (fora do MVP; contradiz o "sem culpa" do jogo).

## Consequências
- Planos gratuitos costumam ter limite de requisições e regras de uso de dados menos favoráveis. **Verificar os termos do provedor escolhido antes de enviar dados sensíveis** (ver ADR-0007).
- A hipótese mais arriscada do projeto (tom da LLM e memória) fica sem teste até existir um provedor.

## Pendências
- Escolher o provedor de LLM (idealmente antes da Fatia 1).
