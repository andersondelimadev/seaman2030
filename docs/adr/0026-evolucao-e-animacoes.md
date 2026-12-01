# ADR-0026 — Evolução por idade/fator e escopo de animações

- **Status:** Aceito com pendências (2026-12-01 — decisão corrigida pelo dono)
- **Decidido por:** Anderson (dono do produto)

## Contexto
O personagem possui quatro estágios visuais (`ovo`, `larval`, `juvenil`, `quase-adulto`, ADR-0008) ao longo da campanha de `22 dias de jogo` (ADR-0021). Como na colônia nascem filhotes novos em momentos diferentes (ADR-0022), a evolução precisa refletir bebês nascendo pequenos sem impedir que um filhote nascido tarde alcance o ritmo da campanha.

## Decisão
1. **Evolução pela idade de cada Dogman (padrão `"idade"`):**
   - A evolução (corpo e rosto) depende da **idade** de cada Dogman, não apenas do dia de jogo:
     - `estagioDoDogman(membro, diaDeJogo, agoraMs, cfg)` calcula `idadeEfetiva = (agoraMs - nascidoEmMs) * fatorEvolucao(diaDeJogo)`.
     - O estágio vem de **faixas de `idadeEfetiva`** (`larval` → `juvenil` → `quase-adulto`).
     - A tabela `fatorEvolucao(diaDeJogo)` por dia de jogo é **não decrescente** (a evolução acelera mais tarde na campanha para que um filhote nascido tarde alcance a conversa do dia).
   - **Invariante e `estagioMaximo`:** o rosto **nunca regride**. Cada Dogman guarda o **maior estágio já mostrado (`estagioMaximo`)**, e o estágio exibido é sempre `max(salvo, calculado)`, garantindo que não haja regressão mesmo ao trocar `modoEvolucao` ou editar faixas. O **sucessor** do interlocutor é apenas um filhote que evolui pela regra normal.
2. **Chave `modoEvolucao`:**
   - `modoEvolucao = "idade" | "campanha"`, com padrão **`"idade"`** (ajustável pelo debug, ADR-0024).
   - No modo `"campanha"`, usa `estagioDoDia(diaDeJogo)` por tabela para todos os membros.
   - Dois modos = um `switch` simples; **não criar hierarquia de classes até existir um terceiro modo**.
3. **Fora da tela e escopo de animações:**
   - A evolução ocorre **fora da tela**, **sem animação**. O jogador percebe pela imagem atualizada.
   - Existem animações **apenas para absorção (procriação) e parto**. **Animação de morte:** **a definir**.
4. **Cenas desacopladas do estágio:**
   - As cenas de cada dia de jogo **não devem assumir o estágio** do Dogman.
5. **Ideia a avaliar:**
   - O Dogman comenta a própria mudança na primeira fala após mudar de estágio (ex.: `"reparou?"`, passando pelo `Guard`).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Bebês nascem pequenos (estágio `larval`) em vez de surgirem já adultos | Duas regras de evolução (`"idade"` e `"campanha"`) para testar |
| Troca barata de regra por chave (`switch` simples) | Mais campos de configuração para validar (fatores, faixas, modo) |
| Menos arte e nenhuma animação de evolução para produzir | Risco de alguma cena assumir o estágio do Dogman por engano |

## Consequências
- Função pura `estagioDoDogman` em `domain/`, com teste de propriedade garantindo que o estágio nunca regride.
- Validação da tabela de fatores, faixas de `idadeEfetiva` e `modoEvolucao` entra em `domain/config.ts` (ADR-0024).
- Revisão das cenas da campanha para não dependerem de estágio fixo.

## Pendências
- Definir **faixas de `idadeEfetiva`** (`larval`, `juvenil`, `quase-adulto`).
- Definir **tabela de fatores por dia de jogo** (dias `1` a `22` de jogo).
- Avaliar e escrever **falas de comentário** sobre a mudança de estágio (passando pelo `Guard`).
- Definir se haverá **animação de morte** (e como representá-la).
