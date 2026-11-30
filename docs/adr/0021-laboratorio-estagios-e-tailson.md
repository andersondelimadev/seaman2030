# ADR-0021 — Laboratório, estágios do Dia 1 e Tailson Silva

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Antes da conversa com a criatura, o jogador precisa preparar o ambiente no Dia 1 (criação). Além disso, o jogo conta com um narrador/assistente humano (Tailson Silva) para acolhimento inicial e dicas contextuais, e pistas de mistério liberadas ao longo dos dias.

## Decisão
1. **Dia 1 é a criação (cadastro passa para o Dia 2):**
   - Estágios em sequência: preparar o local (gramado e umidade) → colocar o ovo → uma salamandra comum engole o ovo → a salamandra sofre por um tempo → a salamandra morre e vários **Dogman** saem, com sons de bebê (representação sugerida, não detalhada) → fim do Dia 1.
   - Do **Dia 2 em diante**, o jogador conversa com um Dogman; o fluxo de cadastro (ADR-0016/0018/0019) passa para o Dia 2.
   - O nome **"Dogman"** é provisório (possível conflito com obras existentes; revisar antes de divulgação).
2. **Máquina de estados pura:** os estágios e transições do laboratório rodam em função pura no domínio, com **relógio injetado** (nunca `Date` dentro de `domain/`). As entradas do jogador no Dia 1 são **ajustes discretos** (ex.: gramado, umidade) validados no servidor, com testes de fronteira.
3. **Tailson Silva (narrador/assistente):**
   - Aparece no menu ao iniciar (boas-vindas e agradecimento).
   - Depois atua como assistente de dicas com falas vindas de **tabela do motor conforme o estado**.
   - **Não narra eventos** do laboratório ou da colônia e **não usa `Brain` nem LLM**.
4. **Mistério:** pistas liberadas por dia em tabela estática (no mesmo padrão de `famosos.json`, ADR-0018), sem chamada externa nem LLM.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Dia 1 focado em ambientação e cuidado antes da conversa | Cadastro e coleta de dados atrasam para o Dia 2 |
| Máquina de estados pura com ajustes discretos, fácil de testar nas fronteiras | Menos liberdade de texto livre no Dia 1 |
| Tailson determinístico por tabela, sem custo de LLM e sem vazar estado | Dicas menos variadas até ampliar a tabela |
| Pistas do mistério em tabela estática previsível | Exige autoria prévia das pistas por dia |

## Consequências
- O plano da campanha passa de 21 para **22 dias** (Dia 1 = criação; Dias 2–22 = temas).
- O módulo de laboratório entra como peça pura em `domain/`, testável sem UI.

## Pendências
- Definir tempo exato de sofrimento da salamandra até a morte: **a definir (sugestão: 30 minutos a 2 horas ou N ticks)**.
- Definir faixas/valores exatos dos ajustes discretos de gramado e umidade: **a definir (sugestão: níveis inteiros de 0 a 10)**.
- Definir quantidade inicial de Dogman que saem ao fim do Dia 1: **a definir (sugestão: 3 a 5)**.
- Escolher nome definitivo para substituir "Dogman" antes de divulgação pública.
- Escrever a tabela de pistas de mistério por dia e as falas de Tailson.
