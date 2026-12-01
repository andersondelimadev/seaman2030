# ADR-0022 — Colônia e reprodução

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

## Contexto
Ao final do Dia 1 de jogo nascem vários Dogman formando uma colônia. É preciso definir quando a reprodução acontece e o que ocorre quando um membro ou toda a colônia morre (ver glossário **Dia de jogo vs tempo real** no ADR-0021).

## Decisão
1. **Colônia e interlocutor:**
   - Vários Dogman convivem no laboratório, todos com antena (órgão reprodutor representado de forma apenas sugerida).
   - **No máximo um** deles é o **interlocutor** (quem conversa com o jogador).
   - **Escolha ao fim do Dia 1 de jogo:** o interlocutor é **escolhido pelo jogador** ao fim do Dia 1 de jogo, e a escolha vira fato guardado (ADR-0003, ADR-0016).
2. **Reprodução (duas mortes por ciclo, em dois momentos):**
   - Fica **desligada** no início e liga a partir do **Dia 3 de jogo** (**inicial, ajustável**).
   - **Ciclo como máquina de estados (um ciclo por vez):**
     1. **Espera da próxima absorção:** sorteia-se com o `Rng` determinístico injetado o instante da próxima absorção (`agora + intervalo`, onde `intervalo` segue distribuição exponencial com média `intervaloMedioAbsorcaoMs`, inicial **`24 h` em tempo real**, **ajustável**). Esse instante fica salvo como `proximaAbsorcaoEmMs` e significa **"não antes de"**.
     2. **Absorção:** quando o relógio passa de `proximaAbsorcaoEmMs` **e o jogador está presente**, a absorção é aplicada depois do atraso aleatório curto do ADR-0025 (o absorvido morre; o absorvedor entra em gestação).
     3. **Gestação:** dura **`24 h` reais** (**inicial, ajustável**), contados a partir da **absorção real**.
     4. **Postura de ovos e morte da mãe (parto):** quando a gestação vence **e o jogador está presente** (após o atraso curto do ADR-0025), a gestante **bota `N = 2` ou `3` ovos e logo morre**, emitindo evento explícito `morteDaMae` (**DECIDIDO em 2026-12-01:** *"Se a mãe morre botando ovos, o jogador tem que ver isso"*). Os ovos entram no **estado `"ovo"`** (fora da tela, com **incubação** inicial de **`5 min` reais** a partir da postura — **DECIDIDO em 2026-12-01:** *"Ovos demorar cerca de 5 minutos para rachar"*, valor provisório ajustável pelo debug na chave `colonia.incubacaoMs`).
     5. **Eclosão e novo sorteio:** quando um ovo completa `colonia.incubacaoMs` **e o jogador está presente** (ADR-0025), o ovo racha e nasce um Dogman larval. Ao concluir a postura, sorteia-se um novo `proximaAbsorcaoEmMs`.
   - Substitui o antigo `chancePorTick = 0.25` por tick de `1 min` (que fazia uma colônia absorver tudo nos primeiros `~10 min` e parir junto `24 h` reais depois) e não usa catch-up em lote.
   - **Chave `interlocutorParticipaDaReproducao`:** padrão **`false`** (**inicial, ajustável, decisão do dono ainda a confirmar**).
     - Com **`false`**: o **interlocutor fica fora do sorteio** de absorvido e de absorvedor (no Seaman original a reprodução é um evento de fundo: um terceiro conversa com o jogador enquanto um absorve outro); sem **2 não interlocutores elegíveis**, não há reprodução.
     - Com **`true`**: vale a regra anterior de proteção — o **interlocutor é protegido de ser absorvido** enquanto houver outro membro elegível (com 2 membros elegíveis, o interlocutor fica obrigatoriamente como absorvedor e morre no parto).
   - **Definição de membro elegível (absorvido ou absorvedor):** membro **vivo, não gestante**, e filhote recém-nascido só após `X` horas reais (**a definir**).
   - **Caso de 1 membro (ou menos de 2 elegíveis para a chave ativa):** **sem reprodução**, colônia estável; se esse único membro morrer (por necessidade), nasce um **novo ovo** (**padrão inicial, ajustável**).
   - **Momento 1 — Absorção de nutrientes pela antena:** o **absorvido morre**; o absorvedor continua vivo e passa ao estado **gestante**.
   - **Duração da gestação:** **`24 h` reais** pelo relógio do servidor (**inicial, ajustável**).
   - **Momento 2 — Postura de ovos e incubação:** ao fim da gestação (aplicada só com presença, ADR-0025), a **gestante bota `N = 2` ou `3` ovos** (sorteado via `Rng` injetado, **inicial, ajustável**) **e logo morre** (evento `morteDaMae`); os ovos ficam em **incubação** por `colonia.incubacaoMs` (inicial **`5 min` reais**, provisório e ajustável pelo debug) contados da postura até racharem com presença e gerarem os novos Dogman.
   - **Gestante morta por necessidade antes da postura (`perdeOvosSeMaeMorrerAntes`):** controlado pela chave booleana `colonia.perdeOvosSeMaeMorrerAntes` (padrão **`true` = SUPOSIÇÃO a revisar**): com `true`, os ovos/filhotes se perdem quando a gestante morre de sede ou fome antes da postura; com `false`, ela bota os ovos ao morrer.
3. **Sucessão, ciclo natural, abandono e extinção:**
   - **Qualquer Dogman pode morrer** (gestante ao botar ovos, por necessidade, ou absorvido quando elegível).
   - **Sucessor (incluindo gestante):** se o interlocutor morrer, o sucessor é **escolhido pelo jogador entre os sobreviventes** (**inicial, ajustável**) e a escolha **vira fato guardado** (ADR-0003, ADR-0016). **A gestante PODE ser sucessora** (decidido em 2026-12-01): pode sobrar um só Dogman gestante, que bota ovos e logo morre; depois de um tempo os ovos racham e os novos Dogman falam com o jogador. O sucessor **herda a ficha e os fatos**, **não herda humor nem rancor** (ADR-0014/0015), e comenta o anterior na primeira fala.
   - **Separação entre (1) ciclo natural e (2) abandono (DECIDIDO, 2026-12-01):**
     1. **Ciclo natural:** o Dogman deixa ovos, morre, e os ovos racham em novos animais; isso permanece. **`0` vivos com ovos NÃO é extinção.**
     2. **Abandono** (ex.: uma semana sem atenção, `0` vivos e `0` ovos): o jogador volta e **só há o bicho morto, sem vida, no chão, sem cerimônia**; o jogador **pode escolher reiniciar o save desde o começo, só se quiser**.
   - **SUPOSIÇÃO SUPERADA (não foi decisão do dono):** a regra anterior *"colônia extinta (`0` vivos e `0` ovos): nasce um novo ovo mantendo a ficha"* é superada pela situação **(2) Abandono**. *(Nota: `reiniciarPorExtincao` em `web/src/domain/colonia.ts` hoje faz o reinício automático e deverá mudar apenas quando o dono pedir — não alterar código agora.)*
4. **Invariantes obrigatórias (testes de propriedade):**
   - A população viva e a quantidade de ovos nunca são negativas (`populacao >= 0`, `ovos >= 0`).
   - **`0` vivos com `ovos > 0` não é extinção.**
   - Sempre há **no máximo um interlocutor** (0 se sem vivos, 1 se houver interlocutor vivo).
   - **Gestante não absorve de novo até botar os ovos.**
   - **Membro morto nunca mantém `interlocutor = true` nem `gestacao` definida** (limpo na absorção, na postura/parto e na morte por necessidade).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Colônia que se renova com custo real e risco de perder a gestação por descuido | Mais estados (`gestante`, relógio real de `24 h`), acoplamento com necessidades e mais testes |
| Interlocutor fora da reprodução (`interlocutorParticipaDaReproducao = false`) evita perda abrupta de quem conversa | Exige ao menos 2 não interlocutores elegíveis; com 2 membros no total, não há reprodução |
| Agendamento de evento (`proximaAbsorcaoEmMs` = "não antes de") e regra de observação (ADR-0025) dão ritmo independente da presença sem rajada | Um campo a mais persistido (`proximaAbsorcaoEmMs`) e eventos não disparam enquanto o jogador estiver ausente |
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
- Revisar com o dono a chave **`perdeOvosSeMaeMorrerAntes`** (padrão `true` = SUPOSIÇÃO a revisar, pois conflita com o desenho de postura de ovos).
- **Colapsar `protegerInterlocutor` e `interlocutorParticipaDaReproducao` em uma chave só** assim que o dono confirmar a regra (o dono ainda não confirmou se o interlocutor fica fora da reprodução ou apenas protegido de ser absorvido).
- Confirmar com o dono a chave **`interlocutorParticipaDaReproducao`** (padrão `false` com interlocutor fora da reprodução vs `true` com proteção apenas contra ser absorvido).
- Definir se `escolherInterlocutor` com um **interlocutor vivo já definido** deve **trocar à força** (comportamento atual do motor) ou **recusar**.
- Definir **idade mínima (`X` horas reais)** para um filhote se tornar membro elegível à reprodução (**a definir**).
- Validar o valor inicial de ritmo (**`intervaloMedioAbsorcaoMs = 24 h` em tempo real**).
- Escrever falas de comentário do sucessor sobre o anterior (passando pelo `Guard`).

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - Os Dogman têm antena (órgão reprodutor); quantidade inicial ao fim do `Dia 1 de jogo`: **`5` Dogman** (2026-12-01);
  - Reprodução em dois momentos: na absorção pela antena o absorvido morre e o absorvedor continua; no parto quem pare morre;
  - O jogador escolhe o interlocutor (`"justo que o jogador escolha"`);
  - Eventos de reprodução e parto acontecem quando o jogador está assistindo;
  - (2026-12-01) **A gestante PODE ser sucessora:** pode sobrar um só Dogman, que **bota ovos e logo morre**; depois de um tempo **os ovos racham** e os novos Dogman falam com o jogador (cria o estado `"ovo"` fora da tela com incubação, e `0` vivos com ovos **não** é extinção);
  - (2026-12-01) **Incubação inicial de `5 minutos` reais** (*"Ovos demorar cerca de 5 minutos para rachar"*, valor provisório ajustável pelo debug em `colonia.incubacaoMs`, contado da postura);
  - (2026-12-01) **O jogador vê a morte da mãe na postura** (*"Se a mãe morre botando ovos, o jogador tem que ver isso"* — postura só aplicada com presença, ADR-0025);
  - (2026-12-01) **Ciclo natural vs abandono:** no ciclo natural o Dogman deixa ovos, morre, e os ovos racham em novos animais; no abandono (ex.: uma semana sem atenção), o jogador volta e só há o bicho morto, sem vida, no chão, **sem cerimônia**, podendo escolher reiniciar o save desde o começo, **só se quiser**.
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Interlocutor fora da reprodução (`interlocutorParticipaDaReproducao = false`);
  - Um ciclo por vez; intervalo médio de absorção `24 h` em tempo real com sorteio exponencial (`proximaAbsorcaoEmMs`);
  - Gestação de `24 h` reais; `2 ou 3` filhotes/ovos; filhote elegível após `12 h` reais; ativação no `Dia 3 de jogo`;
  - **SUPOSIÇÃO a revisar:** `perdeOvosSeMaeMorrerAntes = true` (gestante morta por necessidade antes da postura perde os ovos/filhotes; conflita com o desenho de postura de ovos);
  - **SUPOSIÇÃO SUPERADA:** reinício automático com novo ovo mantendo a ficha quando `0` vivos e `0` ovos (superada pela decisão de abandono em 2026-12-01);
  - Sucessor também escolhido pelo jogador.
- **EM ABERTO:**
  - Se `"desde o começo"` no reinício após abandono inclui consentimento e apelido;
  - Se o Tailson comenta a morte por abandono;
  - Como o jogador pede para recomeçar;
  - Colapsar `protegerInterlocutor` e `interlocutorParticipaDaReproducao` em uma chave só após confirmação do dono;
  - Falas do sucessor comentando o anterior.
