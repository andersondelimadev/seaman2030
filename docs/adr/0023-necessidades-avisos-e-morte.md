# ADR-0023 — Necessidades, avisos, morte e persistência

- **Status:** Aceito com pendências (2026-11-30)
- **Decidido por:** Anderson (dono do produto)

## Contexto
O cuidado real com o ambiente e com os Dogman precisa gerar estado físico, avisos justos quando o jogador está presente e persistência segura contra abas duplicadas ou perda de conexão, mantendo as regras de privacidade e arquitetura.

## Decisão
1. **Quatro necessidades:**
   - **Luz:** falta vira **medo**. Não mata sozinha.
   - **Gramado:** falta vira **desconforto**. Não mata sozinho.
   - **Água:** falta vira **sede**. **Mata.**
   - **Comida:** falta vira **fome**. **Mata.**
2. **Avisos e prioridade de tom:**
   - Cada necessidade tem **3 níveis de aviso** mais um **estado crítico**, com falas por nível e por tom (`normal` e `passivo-agressivo`, ADR-0015).
   - **Prioridade de tom:** aviso de morte vence estado físico, que vence rancor (`aviso de morte > estado físico > rancor`).
3. **Tick, salvamento e morte justa:**
   - **Tick de 1 minuto** e **salvamento por minuto**, usando o **relógio do servidor** (nunca `Date` dentro de `domain/`).
   - **Aviso entregue = registrado no estado salvo, na MESMA gravação do contador** (atomicidade entre entrega e contagem).
   - **"Jogador presente" = atividade recente** (clique ou fala numa janela a definir, sugestão: 5 minutos). Aba aberta sem atividade **não** conta como presença.
   - **Intervalo mínimo entre avisos:** a definir (sugestão: 5 minutos de presença); **carência ao voltar** antes do primeiro aviso após ausência: a definir.
   - **Morte** exige `N` avisos registrados em sessão com o jogador presente — **a definir (sugestão: N = 3 avisos no estado crítico)**.
   - **Tempo fora do jogo:** ao voltar, recalcula as necessidades até o estado crítico, mas **nunca mata** e **nunca conta aviso** offline.
4. **Concorrência e persistência (`Repositorio`):**
   - **Número de versão otimista** no estado salvo para proteger contra duas abas ou dois aparelhos simultâneos.
   - **Porta de persistência (`Repositorio`)** no domínio/aplicação, com **versão falsa em memória nos testes** e adaptador **Supabase** na `infra/` (ver ADR-0004 e ADR-0005).
   - **Bloqueio de menor por conta (ADR-0007/0016):** guarda **apenas o sinal** de bloqueio (`bloqueado: true`), **nunca a data de nascimento** do menor. Risco aceito: o bloqueio por conta é contornável criando outra conta.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Jogador nunca morre injustamente offline (só após avisos presenciais salvos) | Estado de necessidade e contagem de avisos exige gravação atômica por minuto |
| Versão otimista evita sobrescrita silenciosa entre abas/aparelhos | Cliente precisa tratar conflito de versão (recarregar estado) |
| Porta `Repositorio` permite testar tudo sem banco real | Mais uma interface de porta + adaptador para manter |
| Privacidade estrita: menor bloqueado não deixa data no banco | Não dá para auditar a idade declarada depois |

## Consequências
- Novo módulo puro de necessidades/avisos em `domain/`.
- Nova porta `Repositorio` com versão otimista e adaptador Supabase (Fatia de persistência).
- `Guard` valida também as falas de aviso por nível/tom.

## Pendências
- Definir janela de atividade recente que caracteriza "jogador presente": **a definir (sugestão: 5 minutos)**.
- Definir intervalo mínimo entre avisos (**a definir, sugestão: 5 minutos de presença**) e tempo de carência ao voltar após ausência (**a definir**).
- Definir valor exato de `N` (avisos presenciais para morte): **a definir (sugestão: 3)**.
- Definir taxas de decaimento por minuto para luz, gramado, água e comida: **a definir (sugestão: calibrar após testes de jogo)**.
- Definir limiares exatos dos 3 níveis e do estado crítico: **a definir (sugestão: 60%, 35%, 15% e 0%/crítico)**.
- Escrever falas de aviso por nível e por tom (passando pelo `Guard`).
