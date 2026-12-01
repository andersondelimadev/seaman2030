# ADR-0021 — Laboratório, estágios do Dia 1 de jogo e Tailson Silva

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

## Contexto
Antes da conversa com a criatura, o jogador precisa preparar o ambiente no Dia 1 de jogo (criação). Além disso, o jogo conta com um narrador/assistente humano (Tailson Silva) para acolhimento inicial e dicas contextuais, e pistas de mistério liberadas ao longo dos dias de jogo.

## Glossário: Dia de jogo vs tempo real
- **Dia de jogo (`Dia N de jogo`):** etapa ou capítulo da campanha (ex.: `Dia 1 de jogo` = criação no laboratório; `Dia 2 de jogo` = início da conversa e cadastro; `Dia 3 de jogo` = ativação da reprodução; campanha total de `22 dias de jogo`). Avança pela progressão do jogo, não necessariamente a cada 24 horas corridas.
- **Tempo real (relógio do servidor):** tempo físico em horas, minutos e dias reais medido pelo relógio do servidor e injetado por parâmetro em `domain/` (nunca `Date` dentro do domínio). Governa necessidades e carência após crítico visto (`48 h`, `120 h`, `6 h`, ADR-0023) e a duração da gestação (`24 h` reais, ADR-0022), correndo mesmo quando o jogador está ausente.

## Decisão
1. **Dia 1 de jogo é a criação (cadastro passa para o Dia 2 de jogo):**
   - Estágios em sequência: preparar o local (gramado e umidade) → colocar o ovo → uma salamandra comum engole o ovo → a salamandra sofre por um tempo → a salamandra morre e saem **`5` Dogman iniciais** (decidido em 2026-12-01; configurável), com sons de bebê (representação sugerida, não detalhada) → fim do Dia 1 de jogo.
   - Do **Dia 2 de jogo em diante**, o jogador conversa com um Dogman; o fluxo de cadastro (ADR-0016/0018/0019) passa para o Dia 2 de jogo.
   - O nome **"Dogman"** é mantido por ora como provisório (decidido em 2026-12-01; revisar nome definitivo antes de divulgação).
   - **Morte:** por ora representada **apenas por uma descrição de `"morto"`**, sem animação (decidido em 2026-12-01).
2. **Máquina de estados pura:** os estágios e transições do laboratório rodam em função pura no domínio, com **relógio injetado** (nunca `Date` dentro de `domain/`). As entradas do jogador no Dia 1 de jogo são **ajustes discretos** (ex.: gramado, umidade) validados no servidor, com testes de fronteira.
3. **Tailson Silva (narrador/assistente):**
   - Aparece no menu ao iniciar (boas-vindas e agradecimento).
   - Depois atua como assistente de dicas com falas vindas de **tabela do motor conforme o estado**.
   - **Não narra eventos** do laboratório ou da colônia e **não usa `Brain` nem LLM**.
4. **Mistério:** pistas liberadas por dia de jogo em tabela estática (no mesmo padrão de `famosos.json`, ADR-0018), sem chamada externa nem LLM.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Dia 1 de jogo focado em ambientação e cuidado antes da conversa | Cadastro e coleta de dados atrasam para o Dia 2 de jogo |
| Máquina de estados pura com ajustes discretos, fácil de testar nas fronteiras | Menos liberdade de texto livre no Dia 1 de jogo |
| Tailson determinístico por tabela, sem custo de LLM e sem vazar estado | Dicas menos variadas até ampliar a tabela |
| Pistas do mistério em tabela estática previsível | Exige autoria prévia das pistas por dia de jogo |

## Consequências
- O plano da campanha passa de 21 para **22 dias de jogo** (`Dia 1 de jogo` = criação; `Dias 2–22 de jogo` = temas).
- O módulo de laboratório entra como peça pura em `domain/`, testável sem UI.

## Pendências
- Definir tempo exato de sofrimento da salamandra até a morte: **a definir (sugestão: 30 minutos a 2 horas ou N ticks)**.
- Definir faixas/valores exatos dos ajustes discretos de gramado e umidade: **a definir (sugestão: níveis inteiros de 0 a 10)**.
- Escolher nome definitivo para substituir "Dogman" antes de divulgação pública.
- Escrever a tabela de pistas de mistério por dia de jogo e as falas de Tailson.

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - `Dia 1 de jogo` é a criação no laboratório;
  - Tailson Silva é narrador no menu e assistente (sem LLM);
  - (2026-12-01) Nome da criatura por ora: **`"Dogman"`**;
  - (2026-12-01) Morte: **por ora só uma descrição de `"morto"`**, sem animação;
  - (2026-12-01) Quantidade inicial ao fim do `Dia 1 de jogo`: **`5` Dogman**.
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Campanha de `22 dias de jogo` (`Dia 1 de jogo` = criação; cadastro e temas nos `Dias 2–22 de jogo`);
  - Máquina de estados pura com ajustes discretos, tabela estática de pistas de mistério e faixas sugeridas (`30 min a 2 h`, níveis `0..10`).
- **EM ABERTO:**
  - Nome definitivo da criatura (para divulgação);
  - Falas de Tailson, pistas de mistério e valores exatos dos estágios do laboratório.
