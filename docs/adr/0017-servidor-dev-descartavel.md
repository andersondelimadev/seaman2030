# ADR-0017 — Servidor de desenvolvimento local descartável

- **Status:** Aceito (2026-11-29)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Antes de montar Next.js, login Google e Supabase (passo 2 da Fatia 0), o dono precisa testar no navegador o fluxo completo do cadastro do Dia 1 de jogo (`dia1-cadastro.ts`) ligado à cena `exemplo-trabalho`, incluindo reconhecimento de voz (`SpeechRecognition`) e síntese de voz (`speechSynthesis`), medidor de raiva/rancor e portão de idade.

## Decisão
Criar um servidor HTTP local em `web/src/dev/server.ts` (`node:http`, escutando apenas em `127.0.0.1:3030` para não colidir com túneis/serviços na porta 3000) servindo uma página única `web/src/dev/index.html` e expondo `GET /abertura`, `POST /turn` e `POST /reset` sobre uma função pura `criarApp({ hoje, rng, criarBrain })` testável sem abrir porta.

**Protótipo descartável, sem login nem banco; será substituído pelo Next.js da Fatia 0.**

Regras preservadas:
- Estado por sessão fica apenas em memória (`Map`); a ficha coletada nunca vai para o `Brain` nem para disco.
- O relógio (`new Date()`) é lido em `server.ts` e passado por parâmetro (`hoje`) ao domínio, nunca dentro de `domain/`.
- Nenhuma mensagem do jogador é registrada em logs de console.
- Nas cenas sensíveis (`campo.sensivel === true`), o servidor sinaliza `sensivel: true` e a UI desabilita o reconhecimento de voz (`SpeechRecognition`), aborta qualquer reconhecimento em andamento e exibe aviso pedindo consentimento específico (incluindo o aviso de que o áudio pode ser enviado a um serviço externo do navegador).
- **Nenhuma cena sensível é alcançável para coleta sem consentimento:** a única cena sensível (`preferencia`) nunca é lida nem gravada sem `consentimentoSensivel === true` — quando falta consentimento, o `handleTurn` ignora a entrada via `podePerguntar` e pula a cena com `motivo: "sem-consentimento"`.
- Sem LLM: usa `ScriptedBrain` / `FallbackBrain`.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Teste interativo imediato no navegador (texto e voz) sem esperar Next.js/Supabase | Código descartável fora da arquitetura final de rotas da Fatia 0 |
| Zero dependências de produção (apenas `tsx` em `devDependencies`) | Estado perdido ao reiniciar o processo Node |
| Testabilidade rápida com `criarApp` puro no Vitest | UI simples em HTML único, sem componentes reutilizáveis |

## Consequências
- Adicionado `tsx` em `devDependencies` de `web/package.json` e script `"dev": "tsx src/dev/server.ts"`.
- O fluxo do navegador pode ser validado manualmente em `http://127.0.0.1:3030`.

## Pendências
- Substituir `web/src/dev/` pelas rotas App Router do Next.js, login Google e persistência no Supabase com RLS na Fatia 0 (passo 2).

## Modularidade
- **Fronteiras:** `dev/` é a raiz de composição descartável; pode importar `domain/`, `brain/`, `chat/` e `data/`, mas nenhum módulo abaixo importa `dev/`.
- **Conascência aceita:** nome/formato das rotas HTTP (`/abertura`, `/turn`, `/reset`) entre `server.ts` e `index.html` (conascência de nome e algoritmo; distância curta dentro de `web/src/dev/`, aceita por ser protótipo descartável).
- **Conascência removida:** avanço condicional do roteiro (`avancarCondicionais`) movido para `proximaCena` em `domain/scene.ts`; tabela de famosos injetada pelo `server.ts` em vez de importada em `chat/`.

## Referências
- ADR-0030 (2026-12-03): o visual passa a ser 3D com three.js. O spike de render (`docs/tarefas/fatia-0h-spike-render.md`) roda neste servidor dev; nada do que este ADR decide muda.
