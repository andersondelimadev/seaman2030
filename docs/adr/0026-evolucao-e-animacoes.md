# ADR-0026 — Evolução por maturidade de conversas e escopo de animações

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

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

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - Mudanças de corpo e rosto acontecem fora da tela, **sem animação de evolução**; só há animação de procriação (absorção) e de parir;
  - O bicho **só evolui de verdade quando absorve as conversas** (evolução ligada às conversas, não ao relógio).
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Faixas de maturidade `7` (`juvenil`) e `14` (`quase-adulto`);
  - Só o interlocutor ganha maturidade e os demais ficam `larval`;
  - O sucessor nasce pequeno (`larval`) e assume o estágio herdado (`maturidadeHerdada`) após o primeiro dia de conversa (`"1 dia"` entendido como `1` dia de conversa de jogo);
  - `estagioMaximo` guardado por Dogman para impedir regressão.
- **EM ABERTO:**
  - Animação de morte;
  - Falas de comentário sobre a evolução;
  - Confirmação do sentido de `"1 dia"` pelo dono.

## Referências
- ADR-0030 (2026-12-03): o visual passa a ser 3D com three.js. Este ADR segue valendo sem mudança: evolução **sem animação**, animações só de absorção e parto, animação de morte a definir. O ADR-0030 apenas propõe (suposição S4) animações novas de ocioso, fala e reação, que pedem OK do dono.
