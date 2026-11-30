> Aviso: este documento descreve o desenho ANTERIOR (21 dias, Dia 1 = ovo, finais não punitivos). O desenho vigente está nos ADRs 0021 a 0023 e em docs/dias/plano-22-dias.md. Onde houver conflito, valem os ADRs.

# 03 — Storyboard de Cutscenes

Volta para [PLANNING.md](../PLANNING.md). Contexto narrativo em [01-narrative-design.md](01-narrative-design.md).

Cada cutscene abaixo é curta (10–30s), com o mínimo de animação necessária para o efeito emocional — nada de cinemática longa, o jogo é sobre a conversa, não sobre o vídeo.

---

## Cena 1 — Eclosão (fim do Dia 1)

| # | Quadro | Descrição visual | Áudio/fala |
|---|---|---|---|
| 1 | Close no ovo, imóvel, luz ambiente baixa | Ovo texturizado, orgânico, levemente translúcido | Silêncio, som ambiente sutil |
| 2 | Ovo estremece | Pequenas rachaduras de luz aparecem | Som de casca rachando, abafado |
| 3 | Rachadura se abre, luz forte de dentro | Câmera aproxima, contraluz | Som de respiração/gemido — deliberadamente incômodo |
| 4 | Rosto humano emerge do corpo de peixe | Reveal completo, iluminação normaliza | Primeira fala (ver [02-roteiro-dialogos.md](02-roteiro-dialogos.md#dia-1--eclosão-prólogo)) |
| 5 | Bicho "olha" para a câmera/jogador | Leve tilt de cabeça, expressão curiosa | — |

**Nota de produção:** este é o único momento do jogo em que a estranheza visual deve ser jogada como assustadora antes de virar cômica — replica o efeito de choque do Seaman original.

---

## Cena 2 — Transição Larval → Juvenil (fim do Dia 7 / início Dia 8)

| # | Quadro | Descrição visual | Áudio/fala |
|---|---|---|---|
| 1 | Bicho em repouso, textura de pele ainda lisa/imatura | — | Bicho comenta que está "sentindo algo estranho" |
| 2 | Leve luminescência sob a pele | Efeito de partículas sutil | Som contínuo baixo, tensão leve |
| 3 | Mudança física rápida mas não-violenta (escamas mais definidas, feições um pouco mais "adultas") | Morph em 2-3 segundos | — |
| 4 | Bicho se olha (nadadeira/reflexo na água do aquário) | Reação de surpresa genuína, não performática | Fala reconhecendo a mudança e comentando o quanto o jogador já revelou dele mesmo até aqui |

---

## Cena 3 — Evento de Virada (Dias 10–12, sem transformação visual)

Diferente das outras, esta cena **não muda a aparência do bicho** — a virada é emocional, não física, e o storyboard reflete isso deliberadamente:

| # | Quadro | Descrição visual | Áudio/fala |
|---|---|---|---|
| 1 | Câmera mais próxima que o normal do check-in padrão | Enquadramento mais fechado no rosto | Bicho hesita antes de falar (pausa perceptível) |
| 2 | Sem cortes de câmera, sem música | Estático, deliberadamente "cru" | Fala de confronto (ver roteiro) |
| 3 | Pausa longa após a fala do bicho, aguardando resposta do jogador sem pressa | Bicho parado, olhando | — |

**Nota de produção:** a ausência de transformação visual/musical aqui é intencional — contraste com as outras cutscenes reforça que esse momento é sobre atenção, não sobre progresso de jogo.

---

## Cena 4 — Transição Juvenil → Quase-adulto (fim do Dia 14 / início Dia 15)

Estrutura similar à Cena 2, porém mais sutil — a mudança física é menor, e o foco visual é na **postura** do bicho (mais ereto, olhar mais direto/estável) em vez de mudança de textura.

---

## Cena 5 — Finais (Dia 21)

Quatro variantes, compartilhando a mesma estrutura de 4 quadros mas com paletas e movimento opostos:

| # | Quadro | Florescimento | Equilíbrio | Alerta | Reencontro (secreto) |
|---|---|---|---|---|---|
| 1 | Ambiente | Luz quente, água clara | Luz neutra, estável | Luz fria, água ligeiramente turva | Igual ao Equilíbrio, com um elemento fora de lugar (ex. uma segunda rachadura de luz ao fundo) |
| 2 | Bicho | Brilho/partículas ascendentes | Postura calma, parado | Postura curvada, cores dessaturadas | Como Equilíbrio |
| 3 | Ação | Transformação final, ascensão/partida luminosa | Sem transformação — permanece, câmera afasta lentamente | Sem transformação — bicho se aproxima do "vidro"/câmera | Bicho olha diretamente para a câmera por tempo mais longo que o normal |
| 4 | Encerramento | Fade para branco, créditos/epílogo de stats | Fade suave, epílogo de stats | Fade lento para escuro, epílogo de stats + nota de tom (ver [01-narrative-design.md](01-narrative-design.md#6-tom-e-limites-diretriz-para-todo-roteiro)) | Fade não-conclusivo, texto sugerindo continuidade |

**Tela de epílogo (todos os finais):** resumo textual não-numérico da jornada (ex. "Você apareceu 18 de 21 dias", "As conversas mais longas foram sobre [tópico recorrente]") — nunca mostra os números crus dos eixos, mantendo a diretriz de não virar régua de autocobrança.
