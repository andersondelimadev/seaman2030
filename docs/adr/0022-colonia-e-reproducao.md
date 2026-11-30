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
   - **Um ciclo por vez:** não inicia nova absorção enquanto existir membro vivo gestante (**inicial, ajustável**).
   - **Ritmo de absorção (agendamento de evento):** ao fim de uma gestação (ou ao ligar a reprodução), sorteia-se com o `Rng` determinístico injetado o instante da próxima absorção: `agora + intervalo`, onde `intervalo` segue distribuição exponencial com média `intervaloMedioAbsorcaoMs` (inicial **`24 h` em tempo real**, ajustável). O instante fica salvo na colônia como `proximaAbsorcaoEmMs`.
   - **Catch-up após ausência:** ao voltar de uma ausência, o motor processa em **ordem cronológica** todos os eventos vencidos (absorções e partos) até o relógio atual, com **limite máximo de eventos por chamada** (**a definir**). `tickMs` deixa de existir porque o tick só roda com o jogador presente, enquanto a reprodução corre em tempo real com ou sem ele (ao contrário da morte por necessidade, que **não** ocorre na ausência pois o ADR-0023 exige o crítico visto; só a reprodução avança).
   - **Chave `interlocutorParticipaDaReproducao`:** padrão **`false`** (**inicial, ajustável, decisão do dono ainda a confirmar**).
     - Com **`false`**: o **interlocutor fica fora do sorteio** de absorvido e de absorvedor (no Seaman original a reprodução é um evento de fundo: um terceiro conversa com o jogador enquanto um absorve outro); sem **2 não interlocutores elegíveis**, não há reprodução.
     - Com **`true`**: vale a regra anterior de proteção — o **interlocutor é protegido de ser absorvido** enquanto houver outro membro elegível (com 2 membros elegíveis, o interlocutor fica obrigatoriamente como absorvedor e morre no parto).
   - **Definição de membro elegível (absorvido ou absorvedor):** membro **vivo, não gestante**, e filhote recém-nascido só após `X` horas reais (**a definir**).
   - **Caso de 1 membro (ou menos de 2 elegíveis para a chave ativa):** **sem reprodução**, colônia estável; se esse único membro morrer (por necessidade), nasce um **novo ovo** (**padrão inicial, ajustável**).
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
| Interlocutor fora da reprodução (`interlocutorParticipaDaReproducao = false`) evita perda abrupta de quem conversa | Exige ao menos 2 não interlocutores elegíveis; com 2 membros no total, não há reprodução |
| Agendamento de evento (`proximaAbsorcaoEmMs`) garante ritmo independente da presença e teste determinístico por semente | Um campo a mais persistido (`proximaAbsorcaoEmMs`) e regra de catch-up cronológico com teto de eventos |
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
- Confirmar com o dono a chave **`interlocutorParticipaDaReproducao`** (padrão `false` com interlocutor fora da reprodução vs `true` com proteção apenas contra ser absorvido, que no caso de 2 membros força o interlocutor a absorvedor e morte no parto).
- Com `interlocutorParticipaDaReproducao = false`, decidir o que fazer se o jogador escolher uma **gestante** como sucessor (viola a regra porque ela morre no parto): **recusar a escolha ou aceitar como drama?**
- Definir **limite máximo de eventos por chamada** no catch-up ao voltar de uma ausência (**a definir**).
- Definir se `escolherInterlocutor` com um **interlocutor vivo já definido** deve **trocar à força** (comportamento atual do motor) ou **recusar**.
- Definir **idade mínima (`X` horas reais)** para um filhote se tornar membro elegível à reprodução (**a definir**).
- Validar o valor inicial de ritmo (**`intervaloMedioAbsorcaoMs = 24 h` em tempo real**).
- Escrever falas de comentário do sucessor sobre o anterior (passando pelo `Guard`).
