# ADR-0014 — Raiva do bicho e avanço só com resposta apropriada

- **Status:** Aceito (2026-11-29)
- **Decidido por:** dono do produto ("o bicho precisa da resposta APROPRIADA para continuar; senão repete com mais raiva, como o original")

## Contexto
O jogo é um bicho que empurra o jogador por um roteiro de dilemas. Sem resposta apropriada, não há progresso. Quem decide o estado é o **motor** (ADR-0002); a LLM só fala. Logo "apropriada" não pode ser julgada por uma LLM: tem de ser uma regra determinística, testável com semente fixa.

## Decisão
1. **A cena declara o que espera** (dado, não código): `espera: Reading[]`, as leituras que contam como resposta apropriada àquela pergunta. Cena sem `espera` aceita tudo (compatível com o que já existe).
2. **Resposta fora da lista não avança o passo.** O motor não chama o `Brain` (sem custo de LLM) e responde com a **repetição**: uma frase de irritação do nível atual + a pergunta da cena de novo.
3. **Raiva é um número de 0 a 3 (`MAX_RAIVA`)**, guardado no servidor, nunca vindo do cliente. Sobe 1 a cada resposta inapropriada seguida; **zera** quando o jogador responde de forma apropriada. No teto, continua em 3.
4. **Entrada inválida** ("Curto. Tenta de novo.") não altera a raiva: o limite de palavras é regra de interface, não má vontade do jogador.
5. As frases de repetição ficam na cena (`repete`, uma lista por nível) e passam pelo `Guard` como qualquer fala (voz, ADR-0012).
6. `avancou` passa a significar **"o passo do roteiro avançou"**, não "a entrada era válida".

## Alternativas descartadas
- **LLM julga se a resposta é apropriada:** não determinístico, custa a cada turno e tira a decisão do motor.
- **Lista de respostas aceitas por cena, escrita à mão:** não escala e o jogador fala de infinitas formas.
- **Raiva descendo devagar (−1 por acerto):** guarda mais "memória de humor", mas é mais difícil de testar e de explicar; fica como evolução.

## Concessões
| Ganhamos | Pagamos |
|---|---|
| Determinístico: mesma entrada e mesmo estado dão sempre a mesma decisão | O leitor por palavra-chave erra: resposta boa lida como `vago` faz o bicho brigar sem motivo |
| Repetição não chama a LLM: custo zero e sem risco de fala estranha | A repetição é repetitiva; precisa de várias variantes por nível |
| A árvore de finais sai das listas `espera` (dá para simular) | Cada cena precisa declarar `espera` com cuidado |
| Raiva zera ao acertar: simples e previsível | Perde-se o rancor ("você me irritou antes") |

## Consequências
- Reações antigas de `vago`/`incerto`/`ofensivo` ficam sem uso nas cenas com `espera` (o jogador nunca passa por elas); a irritação vem de `repete`.
- A decisão vive em `domain/humor.ts` (puro); `handleTurn` só orquestra.
- Risco principal: **falso negativo do leitor**. Mitigação futura: classificar com a LLM, que continua só *dizendo* o veredito para o motor validar, nunca decidindo o estado.

## Pendências
- **Decidido (2026-11-29):** no teto de raiva o jogador **fica travado** (sem avanço e sem final) **por ora**. Quem tenta forçar o sistema terá partes próprias do roteiro, a descrever depois. **Risco aceito:** um jogador de boa-fé, mal lido pelo leitor, também trava (ver ADR-0015, Pendências).
- Persistir `humor` no banco (passo 2); por ora o chamador passa em `estado.humor`.
- **Árvore de roteiros:** a versão por cena existe (ADR-0015). Falta a árvore entre cenas/dias e os finais.
- Migrar as reações de `incerto`/`ofensivo` para variantes de `repete` por leitura.
