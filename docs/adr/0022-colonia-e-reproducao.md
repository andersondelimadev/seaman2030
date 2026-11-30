# ADR-0022 — Colônia e reprodução

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Ao final do Dia 1 nascem vários Dogman formando uma colônia. É preciso definir como o interlocutor da conversa é escolhido, quando a reprodução acontece e o que ocorre quando um membro ou toda a colônia morre.

## Decisão
1. **Colônia e interlocutor:**
   - Vários Dogman convivem no laboratório, todos com antena (órgão reprodutor representado de forma apenas sugerida).
   - **No máximo um** deles é o **interlocutor** (quem conversa com o jogador).
2. **Reprodução:**
   - Fica **desligada** no início e liga a partir do **Dia 3 — a definir (sugestão: Dia 3)**.
   - Ocorre em momentos aleatórios com **sorteio de semente fixa** (mesmo `Rng` determinístico do motor).
   - A reprodução entre dois Dogman deixa **exatamente um morto**: **quem pare morre**.
3. **Sucessão e extinção:**
   - **Qualquer Dogman pode morrer**, inclusive o interlocutor.
   - **Sucessor:** outro Dogman da colônia assume como interlocutor; **herda a ficha e os fatos** (ADR-0003, ADR-0016), **não herda humor nem rancor** (ADR-0014/0015), e comenta o anterior na primeira fala.
   - **Colônia extinta:** nasce um **novo ovo**, reiniciando o ciclo **mantendo a ficha** do jogador.
4. **Invariantes obrigatórias (testes de propriedade):**
   - Toda reprodução deixa exatamente **um morto**.
   - **Quem pare morre.**
   - A população nunca é negativa (`populacao >= 0`).
   - Sempre há **no máximo um interlocutor** (0 se extinta, 1 se ativa).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Ciclo de vida e consequência real com sucessão contínua | Mais estado para persistir (membros, interlocutor, linhagem) |
| Memória do jogo preservada (ficha e fatos sobrevivem ao indivíduo) | Sucessor zera rancor, reduzindo punição acumulada entre gerações |
| Regras verificáveis por testes de propriedade (`fast-check`) | Eventos aleatórios exigem cuidado na reprodução com semente fixa |

## Consequências
- Novo módulo puro de colônia em `domain/`, separado do `Brain`.
- Sucessor precisa de falas próprias de transição (validadas pelo `Guard`).

## Pendências
- Definir **como o interlocutor é escolhido ao fim do Dia 1** (opções: sorteio, jogador escolhe, evento).
- Confirmar **uma morte ou duas na reprodução** (sem mudar as invariantes até o dono responder).
- Confirmar dia de ativação da reprodução: **a definir (sugestão: Dia 3)**.
- Definir probabilidade/intervalo de reprodução por tick ou turno: **a definir (sugestão: 1 evento a cada X turnos/horas com semente fixa)**.
- Definir quantos filhotes nascem por reprodução (além do que pare morrer): **a definir (sugestão: 1 filhote, mantendo a população estável, ou 2)**.
- Escrever falas de comentário do sucessor sobre o anterior (passando pelo `Guard`).
