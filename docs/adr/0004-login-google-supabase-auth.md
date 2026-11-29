# ADR-0004 — Login: Google via Supabase Auth

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto (contra a recomendação inicial de login anônimo na Fatia 0)

## Contexto
O dono quer login Google desde o início e precisa de um nome pelo qual o bicho o chame.

## Decisão
- Login com **Google** usando Supabase Auth. Nenhuma senha guardada por nós.
- O **apelido** é um campo próprio, escolhido pelo jogador. Não é o nome da conta Google.
- Só o apelido pode ser enviado à LLM. Nome e e-mail do Google nunca.

## Alternativas descartadas
- Login anônimo na Fatia 0 (validaria mais rápido).
- E-mail e senha (senhas para proteger).

## Consequências
- A Fatia 0 inclui o setup de OAuth no Google Cloud e as URLs de redirecionamento.
- O app pode ficar em modo de teste no Google, restrito a usuários listados. Suficiente para um único tester.

## Pendências
Nenhuma.
