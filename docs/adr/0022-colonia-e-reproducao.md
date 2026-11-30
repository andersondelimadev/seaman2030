# ADR-0022 — Colônia e reprodução

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Ao final do Dia 1 nascem vários Dogman formando uma colônia. É preciso definir quando a reprodução acontece e o que ocorre quando um membro ou toda a colônia morre.

## Decisão
1. **Colônia e interlocutor:**
   - Vários Dogman convivem no laboratório, todos com antena (órgão reprodutor representado de forma apenas sugerida).
   - **No máximo um** deles é o **interlocutor** (quem conversa com o jogador).
   - **Escolha ao fim do Dia 1:** o interlocutor é **escolhido pelo jogador** ao fim do Dia 1, e a escolha vira fato guardado (ADR-0003, ADR-0016).
2. **Reprodução (duas mortes por ciclo, em dois momentos):**
   - Fica **desligada** no início e liga a partir do **Dia 3 — a definir (sugestão: Dia 3)**.
   - Ocorre em momentos aleatórios com **sorteio de semente fixa** (mesmo `Rng` determinístico do motor).
   - **Momento 1 — Absorção de nutrientes pela antena:** o **absorvido morre**; o absorvedor continua vivo e passa ao estado **gestante**.
   - **Momento 2 — Parto:** a **gestante** (o absorvedor) **morre** e nascem `N` filhotes.
3. **Sucessão e extinção:**
   - **Qualquer Dogman pode morrer** (absorvido ou gestante), inclusive o interlocutor.
   - **Sucessor:** se o interlocutor morrer (absorvido ou gestante), outro Dogman da colônia assume como interlocutor; **herda a ficha e os fatos** (ADR-0003, ADR-0016), **não herda humor nem rancor** (ADR-0014/0015), e comenta o anterior na primeira fala.
   - **Colônia extinta:** nasce um **novo ovo**, reiniciando o ciclo **mantendo a ficha** do jogador.
4. **Invariantes obrigatórias (testes de propriedade):**
   - A população nunca é negativa (`populacao >= 0`).
   - Sempre há **no máximo um interlocutor** (0 se extinta, 1 se ativa).
   - **Gestante não absorve de novo até parir.**

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Colônia que se renova com custo real | Mais estados (gestante) e mais casos de teste |
| Ciclo de vida e consequência real com sucessão contínua | Mais estado para persistir (membros, interlocutor, linhagem) |
| Memória do jogo preservada (ficha e fatos sobrevivem ao indivíduo) | Sucessor zera rancor, reduzindo punição acumulada entre gerações |
| Regras verificáveis por testes de propriedade (`fast-check`) | Eventos aleatórios exigem cuidado na reprodução com semente fixa |

## Consequências
- Novo módulo puro de colônia em `domain/`, separado do `Brain`.
- Sucessor precisa de falas próprias de transição (validadas pelo `Guard`).

## Pendências
- Definir **duração da gestação** (**a definir**).
- Definir **como se escolhem absorvido e absorvedor** (**a definir, sugestão: sorteio com `Rng` injetado**).
- Definir se o **sucessor** é sorteado ou escolhido pelo jogador (**a definir**).
- Definir **interação gestante × morte por necessidade** (filhotes nascem ou se perdem; ver ADR-0023).
- Confirmar dia de ativação da reprodução: **a definir (sugestão: Dia 3)**.
- Definir probabilidade/intervalo de reprodução por tick ou turno: **a definir (sugestão: 1 evento a cada X turnos/horas com semente fixa)**.
- Definir quantos filhotes `N` nascem no parto da gestante: **a definir (sugestão: 2 ou 3)**.
- Escrever falas de comentário do sucessor sobre o anterior (passando pelo `Guard`).
