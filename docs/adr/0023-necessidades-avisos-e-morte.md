# ADR-0023 — Necessidades, avisos, morte e persistência

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

## Contexto
O cuidado real com o ambiente e com os Dogman precisa gerar estado físico, avisos justos e persistência segura contra abas duplicadas ou perda de conexão, mantendo as regras de privacidade e arquitetura.

## Decisão
1. **Quatro necessidades:**
   - **Luz:** falta vira **medo**. Não mata sozinha; muda o tom.
   - **Gramado:** falta vira **desconforto**. Não mata sozinho; muda o tom.
   - **Água:** falta vira **sede**. **Mata.**
   - **Comida:** falta vira **fome**. **Mata.**
2. **Avisos, limiares e prioridade de tom:**
   - Cada necessidade tem **3 níveis de aviso** mais um **estado crítico**, com falas por nível e por tom (`normal` e `passivo-agressivo`, ADR-0015).
   - Os limiares (**a definir, sugestão: `60% / 35% / 15% / 0%`**) são **frações do tempo restante até o limite letal**. O **crítico dispara quando a necessidade chega ao limite letal (`0%`)**.
   - **Prioridade de tom:** aviso de morte vence estado físico, que vence rancor (`aviso de morte > estado físico > rancor`).
3. **Escala em dias, definição de "visto" e condições para morte:**
   - O tempo das necessidades corre em **escala de dias** pelo **relógio real do servidor** (nunca `Date` dentro de `domain/`), **com ou sem o jogador** (como animais, o bicho se adapta ao passar do tempo).
   - **Definição de "visto":** um nível de aviso conta como visto **somente** se foi **entregue, salvo (autosave por minuto, na mesma gravação do contador) E houve atividade do jogador** (clique, fala ou foco da aba) numa janela curta em torno da entrega (**valor inicial, ajustável: `5 min`**), contado por **nível distinto** (repetições do mesmo nível não somam contagem extra).
   - **Aba aberta sem atividade NÃO conta** como visto; nível entregue sem presença fica pendente e é **re-entregue na próxima atividade** (caso **"aba esquecida a noite toda"**: o jogador não morre dormindo com a aba aberta parada).
   - A **morte** exige **três condições juntas** — onde **(a)** e **(b)** não se anulam (**`(a)`** permite o crítico e **`(b)`** exige que o jogador o veja):
     - **(a)** necessidade letal sem atendimento por `X` tempo (**valores iniciais, ajustáveis:** sede `48 h`, fome `120 h`);
     - **(b)** nível **crítico** visto;
     - **(c)** **carência** desde que o crítico foi visto (**valor inicial, ajustável: `6 h`**).
   - **Caso de retorno após dias fora:** quando o jogador volta depois de dias e vê todos os níveis de uma vez com atividade, a carência **(c)** passa a valer a partir daquele momento — o Dogman não morre instantaneamente ao abrir o jogo.
   - **Aplicação com presença e graça (ADR-0025):** `avaliarMorte` permanece pura em `domain/vida.ts`, mas a morte só é **aplicada** com o **jogador presente** e depois de uma **graça** (`gracaMorteMs`, inicial **`3 min` de presença**, **ajustável**), durante a qual **atender a necessidade cancela a morte**. Mortes cujo prazo venceu na ausência ficam **pendentes** (estado implícito) até haver presença e expirar a graça.
   - **Estado `"morto"` (DECIDIDO, 2026-12-01):** o estado `"morto"` é **só descrição**, sem animação nem cerimônia (no abandono, o bicho fica morto no chão e o jogador pode escolher reiniciar o save desde o começo, só se quiser; ver ADR-0022).
4. **Concorrência e persistência (`Repositorio`):**
   - **Número de versão otimista** no estado salvo para proteger contra duas abas ou dois aparelhos simultâneos.
   - **Porta de persistência (`Repositorio`)** no domínio/aplicação, com **versão falsa em memória nos testes** e adaptador **Supabase** na `infra/` (ver ADR-0004 e ADR-0005).
   - **Bloqueio de menor por conta (ADR-0007/0016):** guarda **apenas o sinal** de bloqueio (`bloqueado: true`), **nunca a data de nascimento** do menor. Risco aceito: o bloqueio por conta é contornável criando outra conta.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Proteção contra morte com ninguém olhando (ex.: aba esquecida a noite toda) | Sinal de presença vem do cliente (pode ser forjado: risco aceito, afeta só o próprio jogo) |
| Morte justa com carência após o crítico ser visto e graça de presença (`gracaMorteMs`) para reagir | Jogador que some vê o bicho piorar ao voltar; mais temporizador de graça para testar e persistir |
| Contagem por nível distinto evita morte por repetição do mesmo aviso | Mais estado persistido (níveis vistos distintos, pendências e timestamp do crítico visto) |
| Versão otimista evita sobrescrita silenciosa entre abas/aparelhos | Cliente precisa tratar conflito de versão (recarregar estado) |
| Porta `Repositorio` permite testar tudo sem banco real | Mais uma interface de porta + adaptador para manter |
| Privacidade estrita: menor bloqueado não deixa data no banco | Não dá para auditar a idade declarada depois |

## Consequências
- Novo módulo puro de necessidades/avisos em `domain/` (recebe o relógio do servidor por parâmetro).
- Nova porta `Repositorio` com versão otimista e adaptador Supabase (Fatia de persistência).
- `Guard` valida também as falas de aviso por nível/tom.

## Pendências
- Definir **como o servidor valida presença sem confiar cegamente no cliente**.
- Definir **gestante que morre de sede/fome antes do parto** (filhotes nascem ou se perdem; ver ADR-0022).
- Definir **tabela de sinais de piora por tempo** (magro, fraco, falas).
- **Notificação ao jogador ausente** (fora do escopo agora).
- Validar **valores finais dos tempos** (atualmente iniciais ajustáveis: sede `48 h`, fome `120 h`, janela de atividade `5 min`, carência após crítico visto `6 h`, graça de presença antes de aplicar morte `3 min`).
- Confirmar limiares exatos dos 3 níveis e do crítico como frações do tempo restante até o limite letal: **a definir (sugestão: 60%, 35%, 15% e 0%)**.
- Escrever falas de aviso por nível e por tom (passando pelo `Guard`).

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - Água e comida matam; luz e gramado assustam ou incomodam e não matam; o bicho avisa várias vezes antes;
  - O jogador pode deixar o bicho sofrer por dias; o tempo das necessidades é em dias reais;
  - Contadores (fome, sede, prazo depois do crítico) correm em tempo real com o jogador ausente;
  - Autosave a cada minuto; aviso salvo conta como entregue;
  - (2026-12-01) O estado `"morto"` é **só descrição**, sem animação nem cerimônia (reinício do save opcional em caso de abandono, ADR-0022).
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Sede `48 h`, fome `120 h` (luz e gramado `24 h`, não letais), carência de `6 h` depois do crítico visto, janela de presença `5 min`, graça da morte `3 min`, limiares `60% / 35% / 15% / 0%`;
  - Definição de "visto" exigindo atividade recente por nível distinto; versão otimista e porta `Repositorio`.
- **EM ABERTO:**
  - Falas de aviso por nível e por tom;
  - Tabela de sinais de piora por tempo e validação de presença no servidor;
  - Se `"desde o começo"` no reinício após abandono inclui consentimento e apelido; se o Tailson comenta a morte; como o jogador pede para recomeçar (ver ADR-0022).
