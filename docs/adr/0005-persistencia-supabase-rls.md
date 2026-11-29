# ADR-0005 — Persistência: Supabase (Postgres) com RLS

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
Os dados são por jogador e sensíveis. O dono já usa Postgres e Prisma.

## Decisão
Postgres no Supabase, com **RLS** (cada jogador só enxerga as próprias linhas) em **toda** tabela com dados de jogador.

Tabelas previstas (rascunho, a refinar por fatia):
- `profiles` (id do usuário, apelido, versão do consentimento, data do consentimento)
- `game_state` (dia, passo, eixos)
- `memories` (fatos, ver ADR-0003)

## Alternativas descartadas
- Arquivo local/SQLite (não serve para vários jogadores).
- Firebase (outro ecossistema para aprender).

## Consequências
- Todo PR que cria tabela traz política RLS e teste de isolamento entre jogadores.
- A chave de serviço do Supabase fica só no servidor.

## Pendências
Nenhuma.
