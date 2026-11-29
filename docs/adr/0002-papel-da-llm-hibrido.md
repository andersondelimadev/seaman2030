# ADR-0002 — Papel da LLM: roteiro + LLM (híbrido)

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
Um bicho 100% roteirizado fica repetitivo. Um bicho 100% LLM é imprevisível, com custo variável e sem rede de segurança num tema sensível (trabalho e saúde).

## Decisão
Misturar roteiro e LLM:
- O **motor** decide o estado: dia, eixos, finais e quais passos são obrigatórios.
- O **roteiro** define a espinha (pontos fixos).
- A **LLM** gera reações e variações dentro desses limites.
- Se a LLM falhar, entra uma **fala roteirizada de reserva**.

Regra inviolável: a LLM **nunca altera estado diretamente**. Ela devolve fala e fatos *candidatos*, e o motor valida.

## Alternativas descartadas
- Tudo roteirizado (repetitivo, sem memória viva).
- LLM conduz tudo (finais imprevisíveis, sem controle em tema de saúde).

## Consequências
- Duas peças para manter, ligadas por uma interface `Brain` (`ScriptedBrain` e `LlmBrain`).
- O motor continua testável de forma determinística.

## Pendências
- Fronteira exata entre "roteirizado" e "LLM". Hipótese inicial: abertura do dia, Evento de Virada e epílogo roteirizados; reações e conversa livre pela LLM. A confirmar na Fatia 1.
