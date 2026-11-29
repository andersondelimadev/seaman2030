# HANDOFF — seaman2030 (passagem para a próxima IA)

Atualizado em 2026-11-28. Leia este arquivo inteiro antes de qualquer ação.

## 1. Quem é o dono e como trabalhar com ele
- **Anderson**, estudante de Ciência da Computação (UNIFOR, Fortaleza). Ele é o **revisor e dono do produto**. A IA escreve o código; ele decide e revisa.
- Ele pediu:
  - Crítica direta, sem elogio genérico. Se o trabalho estiver comum ou previsível, dizer.
  - **Explicar antes de avançar.** Não aprovar nem avançar decisão sem ele entender o que está acontecendo. Ensinar com diagramas e linguagem simples.
  - Empurrar para criatividade: sugerir mecânicas e diferenciais, não só validar.
  - Foco em engenharia: código limpo, escalável, documentado, análise de requisitos rigorosa, organização de pastas.
  - **Nunca** usar analogias ou sugestões de modelagem/renderização 3D arquitetônica.
  - Terminar respostas técnicas complexas com uma pergunta provocativa ou desafio de implementação.
  - Estudo/ensino: lúdico, visual e passo a passo; quando a matéria for densa, ritmo mais paciente.
- Idioma: português do Brasil.

## 2. O projeto
Releitura moderna do conceito **Seaman**: um bicho rabugento que conversa com o jogador, lembra dele e reflete o cuidado real dele com trabalho e saúde, numa campanha fechada de **21 dias**.

- Repositório: `github.com/andersondelimadev/seaman2030`
- Pasta local (Windows): `D:\UNIFOR\Clones Github\seaman2030` (branch `main`, clone limpo de HEAD `1fb6c2c`).
- Conteúdo anterior do repositório: `PLANNING.md`, `docs/`, `prototype-fase1/` (motor em Node: `engine.js`, `state.js`, `classify.js`, `rules.js`, `script.js`, `index.js`) e `prototype-fase2/` (Express + Web Speech API).

## 3. Decisões fechadas (detalhe nos ADRs em `docs/adr/`)
| ADR | Decisão |
|---|---|
| 0001 | MVP **web**, em `web/` neste repositório |
| 0002 | **Híbrido**: roteiro + LLM. O motor decide estado (dia, eixos, finais); a LLM só fala |
| 0003 | Memória = **caderninho de fatos estruturados** por jogador (não a LLM, não hashes) |
| 0004 | Login **Google** via Supabase Auth |
| 0005 | Persistência **Supabase (Postgres) com RLS** |
| 0006 | Sem limite de produto; **teto técnico** por variáveis de ambiente: 200 turnos/dia/jogador, 10 palavras/120 caracteres de entrada, ~300 tokens de saída, timeout de 15 s; 429/timeout caem em falas roteirizadas |
| 0007 | Privacidade: **consentimento obrigatório** (sem consentimento, sem jogo; validado no servidor, versão e data gravadas); nível de contexto A (apelido + mensagem atual + 3–5 fatos) por padrão e B (histórico) opcional por configuração; nunca enviar e-mail nem nome Google; exclusão de conta; não é terapia; idade mínima a definir; LGPD (isto não é parecer jurídico) |
| 0008 | **Personagem original**: cão vira-lata caramelo com rosto humano que surge por estágio. Chaves de estágio: `ovo`, `larval`, `juvenil`, `quase-adulto`. "Seaman" é marca registrada: **não usar PNGs do Seaman** (repositório público) |
| 0009 | Entrada do jogador: **no máximo 10 palavras**, limite **rígido**, validado no servidor, contador na tela. Acima disso a mensagem nunca chega ao `Brain`, o bicho recusa com fala curta ("Curto. Tenta de novo.") e o passo não avança. `maxWords` pode variar por passo |
| 0011 | Fatia 0 começa pelo **miolo puro e testável** (`web/src/domain`, `brain`, `chat`), antes de login e banco; só TypeScript e Vitest instalados por ora; bateria de testes de propriedade e de mutação |
| 0012 | **Voz** é o modo principal: STT no navegador (push-to-talk) entra no mesmo caminho do texto; TTS agora sintético, depois falas pré-gravadas na voz do dono |
| 0013 | Correções da revisão de código (10 itens), com concessões e 33 mutantes pegos |
| 0016 | **Cadastro do Dia 1**: coleta de dados em cena (nascimentos, cônjuge, preferência) por leitor determinístico; pais só dia e mês; valores nunca vão à LLM; orientação é campo sensível (só com consentimento específico; recusar vale); falha de leitura não gera rancor |
| 0015 | **Rancor e tom**: `humor = {raiva, rancor}`; rancor (0 a 9) sobe a cada erro e NÃO zera ao acertar; tabela converte rancor em tom (3+ = passivo-agressivo); falas da cena trazem `tom`; árvore de roteiros por cena (`mapearCena`, `lacunas`, `renderizarArvore`) usa as mesmas funções do motor |
| 0014 | **Raiva e avanço**: a cena declara `espera` (leituras apropriadas); resposta fora da lista não avança, não chama o `Brain` e o motor repete a pergunta com frase de irritação do nível (raiva 0 a 3, no servidor; zera ao acertar) |
| 0010 | Roteiro em **cenas**: abertura, leitura (concorda/discorda/pergunta/vago/ofensivo), reação (concordar/discordar/perguntar/opinar/desviar/imprevisível), gancho (fato + retorno). Sorteio com peso feito pelo motor, sem repetir a última fala, com semente registrada. Sem LLM, a leitura só ramifica onde é confiável; o resto vira `vago` |

Stack: Next.js (TypeScript estrito) em `web/`, Vercel, Supabase. Regra de dependência: `domain/` não importa `infra/`. Interface `Brain` com `ScriptedBrain` e `LlmBrain` (fallback roteirizado). Um `Guard` valida falas e fatos da LLM.

## 4. Estado dos arquivos (o que já está no disco)
- `docs/adr/0001` a `0016`: escritos. Árvore da cena de exemplo em `docs/roteiro/arvore-exemplo-trabalho.txt`.
- `docs/fatia-0-plano.md`: plano da Fatia 0, atualizado (limite rígido, tetos aprovados, cão original).
- `docs/roteiro/cena-exemplo-trabalho.md`: **exemplo** de cena para validar o formato; não é o Dia 1 final.
- `web/public/stages/`: `ovo`, `larval`, `juvenil`, `quase-adulto` em SVG e PNG. Arte simples, original, feita para validar a interface; vale trocar por ilustração profissional antes de divulgar.
- `docs/HANDOFF.md`: este arquivo.
- **Nada foi commitado nem enviado** (`git commit`/`push` não foram feitos). Os arquivos acima estão como arquivos novos no clone.
- **Plano da Fatia 0 aprovado pelo Anderson em 2026-11-28 ("por ora").**
- `web/` tem o **miolo puro** (passo 1 da Fatia 0), em TypeScript estrito:
  - `src/domain/`: `arvore.ts` (árvore de roteiros), `campos.ts` (leitura determinística de campos e consentimento sensível, ADR-0016), `data.ts` (parser/validação de datas e idade mínima de 16 anos sem `Date`), `humor.ts` (raiva 0 a 3, rancor 0 a 9, tom, resposta apropriada, fala de repetição, opção `contaRancor`), `input.ts` (limite 10 palavras/120 caracteres), `reader.ts` (leitura por palavras inteiras), `rng.ts` (sorteio com semente e peso), `scene.ts` (`campo`, `confirmacoes`, `semDado`, `pulou`, `recusaIdade`), `payload.ts` (envelope `{apelido, mensagem, fatos}`; remove e-mail e link, escritos ou falados; nome do jogador NÃO é removido), `patterns.ts`, `guard.ts` (fala compatível com TTS).
  - `src/brain/`: interface `Brain`, `ScriptedBrain`, `FallbackBrain` (reserva em erro/429/timeout/Guard; cancela a LLM no timeout), `scenes/exemplo-trabalho.ts`, `scenes/dia1-cadastro.ts` (5 cenas do cadastro do Dia 1).
  - `src/chat/handleTurn.ts`: valida a entrada antes do `Brain`; trata cenas de campo (consentimento, leitura determinística, portão de idade `>= 16`, `semDado` honesto, `contaRancor: false` em falha de leitura) sem chamar o `Brain`.
  - `tests/`: **314 testes** em 15 arquivos (propriedades com `fast-check`, simulação de 1000 turnos, teste de dependência, teste-armadilha de privacidade, cadastro Dia 1 ponta a ponta, servidor dev descartável). Mutação manual: **80 de 80** anteriores (`docs/mutacao-manual*.py`) + **42 de 42** do cadastro (`docs/mutacao-manual-cadastro.py`) + **4 de 4** do servidor dev. CI em `.github/workflows/ci.yml`. Rodar testes: `cd web && npm install && npm test`. Rodar protótipo local no navegador (ADR-0017): `cd web && npm install && npm run dev` → `http://127.0.0.1:3000`.
- **Ainda não existe:** Next.js, login, consentimento, Supabase/RLS (passo 2; testes 1 e 2 do plano dependem disso), interface, LLM real.
- Regra de ouro dos testes: todo teste de proteção só vale depois de ser validado quebrando a proteção (mutação).

## 5. Fatia 0 (resumo; detalhe em `docs/fatia-0-plano.md`)
Login Google, consentimento, apelido, chat com a imagem `ovo`, respostas do `ScriptedBrain` (Dia 1), limite de 10 palavras no servidor, tabela `profiles` com RLS. **Sem LLM por ora.** Testes obrigatórios: RLS, 403 sem consentimento, privacidade do payload, fallback em 429/timeout, `domain` sem importar `infra`, mensagem com mais de 10 palavras recusada antes do `Brain`.

## 6. Pendências que bloqueiam ou vêm a seguir
1. O Anderson escrever o **critério de sucesso** da Fatia 0 (em termos de como o jogador se sente) e **aprovar o plano**.
2. **Provedor de LLM** indefinido (ele quer versões gratuitas). Decidir antes da Fatia 1; checar termos de dados dos planos gratuitos. Ofereci pesquisar.
3. **Nome de trabalho** sem "Seaman" antes de qualquer divulgação.
4. **Texto de consentimento** e **idade mínima** (ADR-0007).
5. ADR-0010: pesos iniciais, teto de falas imprevisíveis por dia, tipos de leitura que o `ScriptedBrain` lê com segurança, formato de arquivo das cenas (JSON ou YAML).
6. Ele quer **definir as conversas filosóficas** do bicho ao longo do jogo, não no começo.
7. ADR-0014 aceito e implementado. **No teto de raiva o jogador trava (decisão do dono, 2026-11-29); partes do roteiro para quem força o sistema serão descritas depois; falta uma saída para o jogador de boa-fé mal lido.** Pendências dele: persistir `humor` no banco, **árvore de várias cenas/dias** (a de uma cena já existe, ADR-0015), perdão do rancor (desce por dia), migrar reações de `incerto`/`ofensivo` para `repete`.
8. Voz: medir contagem tolerante (opção B), decidir voz das falas da LLM (ADR-0012).
9. Pergunta aberta que fiz a ele: o que o bicho faz quando não entende o jogador 3 vezes seguidas (sem quebrar o personagem).
10. **Cadastro do Dia 1 (ADR-0016, `docs/tarefas/dia1-cadastro.md`) — implementado (T1–T5, 2026-11-29).** Pendências abertas do cadastro:
    - `lacunas` e `mapearCena` em `arvore.ts` ainda não entendem cena com `campo` (T6).
    - Saída para quem se recusa a dar a data de nascimento (campo obrigatório hoje repete indefinidamente).
    - Fala de falha de leitura para quem trava no teto de raiva.
    - Persistência da ficha do jogador no banco (RLS e eventual criptografia em repouso no passo 2).
    - Evitar repetir `abertura` inteira quando a dica de formato já está em `repete` (decisão pendente de aprovação).

## 7. Bugs conhecidos do protótipo antigo (`prototype-fase1`, não corrigidos)
- Clone novo quebra com `ENOENT` em `data/game-state.json` (falta criar a pasta `data`).
- `classify.js`: "descansado" é lido como negativo (casa com o trecho "cansad"); negação é invertida; "sistema" gera falso positivo.
- `script.js` tem 609 linhas, dias 1–21; dias 11, 12 e 21 são funções. `AXIS_DELTA = 6`.
- A auditoria SOLID/GRASP apontou o motor acoplado a persistência em arquivo e classificadores por palavra-chave. Recomendação: testes de caracterização/simulação dos 21 dias antes de migrar.

## 8. Armadilhas do ambiente (importante)
- A sessão em nuvem (`Bash`) **não enxerga o disco do usuário**. O disco do Anderson é acessado pelas ferramentas `mcp__remote-devices__*`:
  - `device_bash` roda numa VM Linux com as pastas conectadas montadas em `$HOME/mnt/<pasta>`.
  - Para gravar arquivos no disco: escrever em `/mnt/user-data/outputs/...` e usar `device_commit_files` com caminho Windows (ex.: `D:\UNIFOR\Clones Github\seaman2030\...`).
- **Exclusão de arquivos está desligada por padrão.** `git commit`, `pull`, `stash`, `checkout`, `merge` deixam arquivos `.lock` em `.git` e falham. Para operações de escrita do git, pedir `device_request_delete_permission` para a pasta conectada **uma vez**; senão, deixar o Anderson commitar no terminal dele.
- Leituras de git: `git --no-optional-locks` e `-c core.fileMode=false`. O git mostra 36 arquivos "modificados" só por mudança de modo (100644 para 100755) causada pela montagem; sem diferença de conteúdo. Não "consertar" com `git config` enquanto a exclusão estiver desligada.
- A pasta `seaman2030_clone-falhou_pode-apagar` (mesma pasta pai) é um clone parcial que falhou; o Anderson deve apagá-la. Não mexer nos outros repositórios da pasta (ClankWebGame, MarcaSync, YBY, fsw-foods etc.).
- **Não usar zip** para entregar trabalho: ele pediu para salvar direto na pasta.
- O `WebFetch` é bloqueado pelo robots.txt do GitHub; foi usado o navegador do usuário (Claude in Chrome) para ler o repositório. O Figma `generate_diagram` exige que o usuário escolha um plano num widget; os diagramas foram explicados em texto.

## 9. Material de referência sobre o Seaman original
Não há roteiro oficial completo público. Para estudar **estrutura de temas**, não para copiar falas (protegidas por direitos autorais):
- Wikipedia, MobyGames, Giant Bomb e TV Tropes (visão geral e momentos marcantes).
- Diário dia a dia "Seaman: Day N" de johnthegamer no Giant Bomb.
- Entrevista da MariNaomi (localização inglesa) no Sega-16 e entrevista com Yoot Saito no Game Developer.
- Regra: não copiar nem parafrasear de perto as falas; o roteiro do projeto é original.

## 9b. Como trabalhamos agora (desde 2026-11-29)
**Claude planeja e revisa; o Antigravity escreve o código; o Anderson aprova.** Cada tarefa tem uma especificação em `docs/tarefas/` (testes primeiro, mutantes a plantar, critério de pronto) e o agente de código segue `AGENTS.md`. Tarefa concluída: `docs/tarefas/dia1-cadastro.md` (ADR-0016, T1–T5). Claude revisa o resultado a partir da seção `## Resultado`.

## 10. Próximo passo sugerido
1. Combinado com o Anderson: **conversar as concessões (prós e contras de cada decisão) e fazer o passo 2** (Next.js, login Google, consentimento, apelido, `profiles` com RLS, testes 1 e 2). Ele quer usar o jogo para **estudar fundamentos de arquitetura**: explicar sempre os prós e contras e registrar nos ADRs, sem encher de perguntas.
2. O Anderson precisa criar o projeto Supabase e o OAuth do Google; guiá-lo com o porquê de cada configuração.
3. O critério de sucesso da Fatia 0 (dele, por escrito) segue em aberto.
4. Escrever o Dia 1 como cena no formato do ADR-0010 e testar com semente fixa.
