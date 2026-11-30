# ADR-0022 — Colônia e reprodução

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Ao final do Dia 1 de jogo nascem vários Dogman formando uma colônia. É preciso definir quando a reprodução acontece e o que ocorre quando um membro ou toda a colônia morre (ver glossário **Dia de jogo vs tempo real** no ADR-0021).

## Decisão
1. **Colônia e interlocutor:**
   - Vários Dogman convivem no laboratório, todos com antena (órgão reprodutor representado de forma apenas sugerida).
   - **No máximo um** deles é o **interlocutor** (quem conversa com o jogador).
   - **Escolha ao fim do Dia 1 de jogo:** o interlocutor é **escolhido pelo jogador** ao fim do Dia 1 de jogo, e a escolha vira fato guardado (ADR-0003, ADR-0016).
2. **Reprodução (duas mortes por ciclo, em dois momentos):**
   - Fica **desligada** no início e liga a partir do **Dia 3 de jogo** (**inicial, ajustável**).
   - Ocorre em momentos aleatórios com **sorteio de semente fixa** (mesmo `Rng` determinístico injetado no motor).
   - **Escolha de absorvido e absorvedor:** por **sorteio com `Rng` injetado** (**inicial, ajustável**). O **interlocutor é protegido de ser absorvido** enquanto houver outro membro elegível (**decisão revisável do dono**, inicial, ajustável).
   - **Definição de membro elegível (absorvido ou absorvedor):** membro **vivo, não gestante**, e filhote recém-nascido só após `X` horas reais (**a definir**).
   - **Caso de 2 membros elegíveis:** pela proteção do interlocutor como absorvido, o outro membro é absorvido e o **interlocutor fica obrigatoriamente como absorvedor e morre no parto** (**consequência conhecida, decisão do dono: manter ou mudar**).
   - **Caso de 1 membro (ou menos de 2 elegíveis):** **sem reprodução**, colônia estável; se esse único membro morrer (por necessidade), nasce um **novo ovo** (**padrão inicial, ajustável**).
   - **Momento 1 — Absorção de nutrientes pela antena:** o **absorvido morre**; o absorvedor continua vivo e passa ao estado **gestante**.
   - **Duração da gestação:** **`24 h` reais** pelo relógio do servidor (**inicial, ajustável**).
   - **Momento 2 — Parto:** ao fim da gestação, a **gestante** (o absorvedor) **morre** e nascem `N = 2` ou `3` filhotes, sorteado via `Rng` injetado (**inicial, ajustável**).
   - **Gestante morta por necessidade antes do parto:** se a gestante morrer por sede ou fome (ADR-0023) antes de completar a gestação, **os filhotes se perdem** (**inicial, ajustável**).
3. **Sucessão e extinção:**
   - **Qualquer Dogman pode morrer** (gestante no parto, por necessidade, ou absorvido quando não for o interlocutor protegido).
   - **Sucessor:** se o interlocutor morrer, o sucessor é **escolhido pelo jogador entre os sobreviventes** (**inicial, ajustável**) e a escolha **vira fato guardado** (ADR-0003, ADR-0016); o sucessor **herda a ficha e os fatos**, **não herda humor nem rancor** (ADR-0014/0015), e comenta o anterior na primeira fala.
   - **Colônia extinta:** nasce um **novo ovo**, reiniciando o ciclo **mantendo a ficha** do jogador.
4. **Invariantes obrigatórias (testes de propriedade):**
   - A população nunca é negativa (`populacao >= 0`).
   - Sempre há **no máximo um interlocutor** (0 se extinta, 1 se ativa).
   - **Gestante não absorve de novo até parir.**
   - **Membro morto nunca mantém `interlocutor = true` nem `gestacao` definida** (limpo na absorção, no parto e na morte por necessidade).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Colônia que se renova com custo real e risco de perder a gestação por descuido | Mais estados (`gestante`, relógio real de `24 h`), acoplamento com necessidades e mais testes |
| Interlocutor protegido contra absorção enquanto houver outro membro | Membros não interlocutores são absorvidos com mais frequência; com 2 membros elegíveis, o interlocutor vira absorvedor e morre no parto |
| Regra explícita para 1 membro (sem reprodução) evita bloqueio ou autoabsorção | Colônia reduzida a 1 membro não se renova sozinha até morrer e gerar novo ovo |
| Escolha do sucessor pelo jogador reforça vínculo e vira fato guardado | Exige tela/etapa de escolha antes de retomar a conversa quando o interlocutor morre |
| Ciclo de vida e consequência real com sucessão contínua | Mais estado para persistir (membros, interlocutor, linhagem, fim da gestação) |
| Memória do jogo preservada (ficha e fatos sobrevivem ao indivíduo) | Sucessor zera rancor, reduzindo punição acumulada entre gerações |
| Regras verificáveis por testes de propriedade (`fast-check`) | Eventos aleatórios exigem cuidado na reprodução com semente fixa |

## Consequências
- Novo módulo puro de colônia em `domain/`, separado do `Brain`, recebendo `Rng` e relógio do servidor por parâmetro.
- Interação explícita entre colônia e módulo de vida (`vida.ts`): morte por necessidade de uma gestante cancela a gestação e perde os filhotes.
- Fluxo de escolha do interlocutor (ao fim do Dia 1 de jogo) e de escolha do sucessor (entre sobreviventes) grava fato estruturado na ficha.
- Sucessor precisa de falas próprias de transição (validadas pelo `Guard`).

## Pendências
- Definir se `escolherInterlocutor` com um **interlocutor vivo já definido** deve **trocar à força** (comportamento atual do motor) ou **recusar**.
- Definir **idade mínima (`X` horas reais)** para um filhote se tornar membro elegível à reprodução (**a definir**).
- Decisão do dono para o **caso de 2 membros elegíveis**: **manter ou mudar** a consequência de o interlocutor virar obrigatoriamente absorvedor e morrer no parto.
- Definir probabilidade/intervalo de reprodução por tick ou turno: **a definir (sugestão: 1 evento a cada X turnos/horas com semente fixa)**.
- Escrever falas de comentário do sucessor sobre o anterior (passando pelo `Guard`).
