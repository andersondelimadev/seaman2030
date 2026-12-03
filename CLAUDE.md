# CLAUDE.md — seaman2030

Leia primeiro `docs/HANDOFF.md` (estado do projeto, decisões, pendências e armadilhas do ambiente). Este arquivo só resume as regras de trabalho.

## Quem é o dono
Anderson, estudante de Ciência da Computação (UNIFOR). Ele é o **revisor e dono do produto**; a IA escreve o código. Idioma: português do Brasil.

## Como trabalhar com ele
- Crítica direta, sem elogio genérico. Se algo estiver comum ou frágil, dizer.
- **Explicar antes de avançar.** Cada decisão de arquitetura vem com o que se ganha e o que se paga (concessões). Ele usa o projeto para estudar *Fundamentos de Arquitetura de Software*. Ensinar de forma simples, passo a passo.
- Não encher de perguntas. Perguntar só quando a resposta muda o que será feito.
- Nunca usar analogias ou sugestões de modelagem/renderização 3D arquitetônica.
- Sugerir diferenciais criativos (mecânicas, gamificação) em vez de só validar.

## Regras do projeto
- **Personagem original** (cão vira-lata com rosto humano). Não usar imagens, falas ou nomes do Seaman original ("Seaman" é marca registrada; o repositório é público). Estudar a *estrutura* dos temas do original, nunca copiar texto.
- Entrada do jogador: no máximo **10 palavras / 120 caracteres**, validada no servidor, antes do `Brain` (ADR-0009).
- O motor decide o estado; a LLM só fala (ADR-0002). Dependência: `domain/` não importa `infra/`.
- Privacidade: nunca enviar e-mail, link nem nome do Google para a LLM; o `Brain` só recebe o envelope `{apelido, mensagem, fatos}` (ADR-0007, 0013).
- O jogador só avança com resposta apropriada (`espera` da cena); senão o motor repete a pergunta com mais raiva, sem chamar o `Brain`. Raiva, rancor e `ultimaFala` vêm do servidor; o rancor vira tom por tabela e a cena traz falas por tom (ADR-0014, 0015). Cena nova: rodar `lacunas`.
- Voz é o modo principal; voz e texto passam pelo mesmo caminho de validação (ADR-0012). Fala do bicho passa pelo `Guard`.
- Não escrever código além do plano aprovado (`docs/fatia-0-plano.md`) sem aprovação.

## Disciplina de testes
- Todo teste de proteção só vale depois de **quebrar a proteção de propósito** e ver o teste falhar (teste de mutação manual). Já houve teste que passava com a violação plantada.
- Preferir testes de propriedade (`fast-check`, semente fixa) para regras gerais, mais testes de fronteira nos limites (120 passa, 121 não).
- Rodar de verdade e mostrar a saída; não afirmar que passa sem rodar.
- Em `fast-check`, usar bloco com chaves no predicado (`(x) => { expect(...) }`).

## ADRs
Novo ADR em `docs/adr/NNNN-titulo.md` com: Status, Contexto, Decisão, **Concessões (ganhamos / pagamos)**, Consequências, Pendências.

## Comandos
`cd web && npm install && npm test` (Vitest) e `npm run typecheck`.

## Ambiente (resumo; detalhe no HANDOFF, seções 8 e 14)
- **Claude Code rodando na pasta do projeto (caso normal desde 2026-12-03):** use `npm`, `git` e o shell direto; ignore as regras da nuvem abaixo. Veja `docs/HANDOFF.md` seção 14 (comandos, mutação manual, segredos). **Nunca `git push` sem o Anderson dizer "push".**
- Só na sessão em nuvem (chat, sem acesso ao disco): gravar via `device_commit_files`; `git push` pelo dispositivo é bloqueado (caminho: `git bundle` no disco, `device_stage_files`, `add_repo` com push e fast-forward de lá, mantendo os mesmos códigos de commit); commit no disco precisa de `device_request_delete_permission`, senão o git deixa `.lock`.
- Identidade de commit: a dos commits existentes do repositório.
