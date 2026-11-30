# ADR-0023 — Necessidades, avisos, morte e persistência

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
O cuidado real com o ambiente e com os Dogman precisa gerar estado físico, avisos justos e persistência segura contra abas duplicadas ou perda de conexão, mantendo as regras de privacidade e arquitetura.

## Decisão
1. **Quatro necessidades:**
   - **Luz:** falta vira **medo**. Não mata sozinha; muda o tom.
   - **Gramado:** falta vira **desconforto**. Não mata sozinho; muda o tom.
   - **Água:** falta vira **sede**. **Mata.**
   - **Comida:** falta vira **fome**. **Mata.**
2. **Avisos e prioridade de tom:**
   - Cada necessidade tem **3 níveis de aviso** mais um **estado crítico**, com falas por nível e por tom (`normal` e `passivo-agressivo`, ADR-0015).
   - **Prioridade de tom:** aviso de morte vence estado físico, que vence rancor (`aviso de morte > estado físico > rancor`).
3. **Escala em dias, relógio real e duas condições para morte:**
   - O tempo das necessidades corre em **escala de dias** pelo **relógio real do servidor** (nunca `Date` dentro de `domain/`), **com ou sem o jogador** (como animais, o bicho se adapta ao passar do tempo).
   - **Autosave por minuto** (tick de 1 minuto): **aviso salvo e entregue** conta como visto (atividade recente pode ser usada apenas para garantir que o aviso foi visto antes de gravar).
   - A **morte** exige **duas condições juntas**:
     - **(a)** necessidade letal não atendida por `X` tempo (**valores iniciais, ajustáveis:** sede `48 h`, fome `120 h`);
     - **(b)** o jogador **viu** ao menos `N` avisos (**valor inicial, ajustável:** `3` avisos) durante sessões, registrados no estado salvo na mesma gravação do contador.
4. **Concorrência e persistência (`Repositorio`):**
   - **Número de versão otimista** no estado salvo para proteger contra duas abas ou dois aparelhos simultâneos.
   - **Porta de persistência (`Repositorio`)** no domínio/aplicação, com **versão falsa em memória nos testes** e adaptador **Supabase** na `infra/` (ver ADR-0004 e ADR-0005).
   - **Bloqueio de menor por conta (ADR-0007/0016):** guarda **apenas o sinal** de bloqueio (`bloqueado: true`), **nunca a data de nascimento** do menor. Risco aceito: o bloqueio por conta é contornável criando outra conta.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Morte justa e escolha real do jogador | Jogador que some vê o bicho piorar ao voltar sem poder reagir de imediato |
| Tempo realista em dias sem matar quem fecha a aba sem ver avisos | Mais estado persistido (avisos vistos por necessidade e timestamps) |
| Versão otimista evita sobrescrita silenciosa entre abas/aparelhos | Cliente precisa tratar conflito de versão (recarregar estado) |
| Porta `Repositorio` permite testar tudo sem banco real | Mais uma interface de porta + adaptador para manter |
| Privacidade estrita: menor bloqueado não deixa data no banco | Não dá para auditar a idade declarada depois |

## Consequências
- Novo módulo puro de necessidades/avisos em `domain/` (recebe o relógio do servidor por parâmetro).
- Nova porta `Repositorio` com versão otimista e adaptador Supabase (Fatia de persistência).
- `Guard` valida também as falas de aviso por nível/tom.

## Pendências
- Definir **tabela de sinais de piora por tempo** (magro, fraco, falas).
- **Notificação ao jogador ausente** (fora do escopo agora).
- Validar **valores finais dos tempos** (atualmente iniciais ajustáveis: sede `48 h`, fome `120 h`, `3` avisos vistos).
- Definir limiares exatos dos 3 níveis e do estado crítico: **a definir (sugestão: 60%, 35%, 15% e 0%/crítico)**.
- Escrever falas de aviso por nível e por tom (passando pelo `Guard`).
