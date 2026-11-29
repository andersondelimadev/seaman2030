# ADR-0001 — Plataforma do MVP: web

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
O MVP precisa validar rápido se o tom do bicho funciona. O dono já domina Next.js, Supabase e Vercel. O `PLANNING.md` previa Unity mobile, mas isso era hipótese, não decisão.

## Decisão
MVP **web**: Next.js com TypeScript em modo estrito, hospedagem na Vercel.

## Alternativas descartadas
- **Godot:** login, banco e chamada de LLM viram trabalho extra.
- **Unity mobile:** o caminho mais lento para validar o tom.

## Consequências
- Sem push nativo no MVP.
- O domínio (motor do jogo) fica em código puro, sem dependências de rede ou banco, para poder ser portado a outra plataforma depois.

## Pendências
Nenhuma.
