# ADR-0026 — Evolução por maturidade de conversas e escopo de animações

- **Status:** Aceito com pendências (2026-12-01 — decisão corrigida pelo dono)
- **Decidido por:** Anderson (dono do produto)

## Contexto
O personagem possui quatro estágios visuais (`ovo`, `larval`, `juvenil`, `quase-adulto`, ADR-0008) ao longo da campanha de `22 dias de jogo` (ADR-0021). Pela decisão do dono, o Dogman **só evolui quando absorve conversas**: tempo real corrido não faz o rosto crescer.

## Decisão
1. **Maturidade por conversas absorvidas:**
   - Cada Dogman tem `maturidade` = número de **dias de jogo de conversa** que ele absorveu.
   - Apenas o **interlocutor** conversa, portanto apenas ele ganha maturidade; os demais membros da colônia permanecem `larval`.
2. **Faixas de maturidade (`larval` → `juvenil` → `quase-adulto`):**
   - O estágio após o nascimento vem de faixas ajustáveis de maturidade (suposição inicial, ajustável na configuração do ADR-0024): `juvenil >= 7`, `quase-adulto >= 14`.
   - O `Dia 1 de jogo` (criação no laboratório, ADR-0021) usa a chave `ovo`.
3. **Sucessor do interlocutor:**
   - Nasce `larval`, herda ficha, fatos e a maturidade do antecessor (guardada à parte como `maturidadeHerdada`).
   - Ao concluir o **primeiro dia de conversa** dele, assume o estágio correspondente à `maturidadeHerdada` (*interpretação do "1 dia": 1 dia de conversa de jogo; a confirmar com o dono*).
4. **Invariante:**
   - O estágio **nunca regride**: cada Dogman guarda `estagioMaximo` e exibe sempre `max(salvo, calculado)`.
5. **Simplicidade e isolamento (remoção de regras anteriores):**
   - Ficam removidos `idadeEfetiva`, `fatoresPorDia`, `tabelaDiaEstagio` e o modo `"idade"`.
   - A função de estágio fica **isolada** em `domain/`, permitindo acrescentar outro modo depois se fizer falta, sem criar estrutura nem hierarquia agora.
6. **Fora da tela, animações e cenas:**
   - Mantém-se: evolução **fora da tela**, **sem animação**; animações **apenas para absorção e parto** (`animação de morte: a definir`); as cenas de cada dia de jogo **não assumem o estágio** do Dogman.
   - Ideia a avaliar: o Dogman comenta a própria mudança na primeira fala após mudar de estágio (passando pelo `Guard`).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Evolução ligada diretamente à história e às conversas absorvidas | Os outros Dogman não crescem (colônia de bebês `larval` ao redor de um bicho que "amadurece") |
| Regra única e simples de testar (sem fatores por dia nem `idadeEfetiva`) | Quem deixa de jogar não vê mudança de estágio |
| Menos arte e nenhuma animação de evolução para produzir | Risco de alguma cena assumir o estágio do Dogman por engano |

## Consequências
- Função pura e isolada de estágio em `domain/`, com teste de propriedade garantindo não regressão via `estagioMaximo`.
- Configuração de evolução em `domain/config.ts` (ADR-0024) simplificada para faixas de maturidade e `maturidadeInicialSucessor`.

## Pendências
- Confirmar com o dono a interpretação de `"1 dia"` na ativação de `maturidadeHerdada` do sucessor (`1` dia de conversa de jogo).
- Validar as faixas iniciais de maturidade (`juvenil >= 7`, `quase-adulto >= 14`).
- Avaliar e escrever **falas de comentário** sobre a mudança de estágio (passando pelo `Guard`).
- Definir se haverá **animação de morte** (e como representá-la).
