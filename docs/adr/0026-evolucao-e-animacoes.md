# ADR-0026 — Evolução por tabela e escopo de animações

- **Status:** Aceito com pendências (2026-12-01)
- **Decidido por:** Anderson (dono do produto)

## Contexto
O personagem possui quatro estágios visuais (`ovo`, `larval`, `juvenil`, `quase-adulto`, ADR-0008) ao longo da campanha de `22 dias de jogo` (ADR-0021). Com a colônia e sucessão (ADR-0022) e a regra de observação (ADR-0025), é preciso definir como ocorre a evolução visual, quais eventos têm animação e qual estágio o sucessor do interlocutor exibe.

## Decisão
1. **Evolução por função pura e tabela:**
   - A evolução (corpo e rosto) é definida pela função pura `estagioDoDia(diaDeJogo) -> "ovo" | "larval" | "juvenil" | "quase-adulto"`, dirigida por **tabela ajustável** na configuração central (ADR-0024).
   - A mudança ocorre quando um novo `Dia N de jogo` começa, **fora da tela**, **sem animação de evolução**. O jogador percebe pela imagem atualizada.
2. **Escopo de animações:**
   - Existem animações **apenas para absorção (procriação) e parto**.
   - Evolução **não** tem animação.
   - **Animação de morte:** **a definir**.
3. **Estágio do sucessor:**
   - O sucessor do interlocutor **herda o estágio da campanha** (**padrão inicial, ajustável, decisão revisável do dono**).
   - *Alternativa registrada:* calcular o estágio pela idade real do Dogman.
4. **Ideia a avaliar:**
   - O Dogman comenta a própria mudança na primeira fala do novo dia de jogo (ex.: `"reparou?"`, passando pelo `Guard`).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Evolução simples e testável por tabela pura | Mudanças visuais são notadas apenas se o jogador olhar |
| Menos arte e animação de transição para produzir | O sucessor "parece" mais velho do que a sua idade real |

## Consequências
- Função pura `estagioDoDia` em `domain/`, alimentada pela tabela `dia -> estágio` validada em `domain/config.ts` (ADR-0024).
- Escopo de animações na UI fica restrito a absorção e parto (e morte, caso seja definida).

## Pendências
- Definir a **tabela exata `diaDeJogo -> estágio`** cobrindo os dias `1` a `22` de jogo.
- Avaliar e escrever as **falas de comentário** sobre a mudança de estágio (passando pelo `Guard`).
- Definir se haverá **animação de morte** (e como representá-la).
