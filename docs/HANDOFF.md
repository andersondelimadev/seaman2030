# HANDOFF — seaman2030 (passagem para a próxima IA)

Atualizado em 2026-12-03 para a **passagem ao Claude Code local** (agente que roda direto na pasta do projeto, no disco do Anderson). **Leia primeiro as seções 13 (estado e fila) e 14 (como trabalhar localmente)**; as seções 11 e 12 são o histórico de 2026-11-30 e 2026-12-01; a seção 8 vale só para a sessão em nuvem. Leia este arquivo inteiro antes de qualquer ação.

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
Releitura moderna do conceito **Seaman**: um bicho rabugento que conversa com o jogador, lembra dele e reflete o cuidado real dele com trabalho e saúde, numa campanha fechada de **22 dias de jogo** (Dia 1 = criação no laboratório; Dias 2–22 = temas; ver ADR-0021 e `docs/dias/plano-22-dias.md`). Os documentos `docs/01` a `docs/15` descrevem o desenho ANTERIOR (21 dias, Dia 1 = ovo) e têm aviso no topo; onde houver conflito, valem os ADRs.

- Repositório: `github.com/andersondelimadev/seaman2030`
- Pasta local (Windows): `D:\UNIFOR\Clones Github\seaman2030` (branch `main`; remoto sincronizado até `f2ad8c2`, ver seção 11).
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
| 0017 | **Servidor dev descartável**: `node:http` em `127.0.0.1:3030` + HTML único, `consentimentoSensivel` na sessão do servidor, sem login/banco |
| 0018 | **Famosos por data**: tabela estática `MM-DD` sem rede em jogo, frase montada por código, só dia e mês, nunca para menor |
| 0019 | **Signos e conexões**: faixas padrão (`29/02` = Peixes), precedência `opostos > mesmo-elemento > combinam > atrito`, cena condicional `nascimento-conjuge` |
| 0020 | **Fronteiras dos módulos**: `domain` (puro) ← `brain` (falas/roteiro) ← `chat` (orquestração) ← `dev/` (composição descartável); sem ciclos em `domain/` |
| 0021 | **Laboratório, estágios e Tailson**: Dia 1 **de jogo** = criação (gramado/umidade, ovo, salamandra, nascimento dos Dogman); cadastro passa para o Dia 2 de jogo; Tailson no menu e assistente por tabela (sem LLM); pistas de mistério por dia de jogo. Glossário: **dia de jogo** (capítulo da campanha) vs **tempo real** (relógio do servidor injetado) |
| 0022 | **Colônia e reprodução**: vários Dogman, no máximo 1 interlocutor (escolhido pelo jogador ao fim do Dia 1 de jogo; sucessor também escolhido por ele). Reprodução em DOIS momentos com DUAS mortes por ciclo: absorção pela antena (o absorvido morre; o absorvedor vira gestante) e parto (a gestante morre; nascem 2 ou 3). Gestação 24 h reais; gestante morta por necessidade perde os filhotes; reprodução desde o Dia 3 de jogo. **Em revisão:** interlocutor FORA da reprodução (ver seção 11) |
| 0023 | **Necessidades, avisos e morte**: luz (medo) e gramado (desconforto) não matam; água e comida matam. Tempo em **dias reais** (relógio do servidor), com ou sem o jogador. Morte exige: (a) necessidade letal sem atendimento por X (sede 48 h, fome 120 h); (b) nível **crítico visto** (entregue, salvo e com **atividade do jogador** na janela de 5 min; contado por nível distinto); (c) **carência** de 6 h depois do crítico visto. Autosave 1 min; versão otimista; porta `Repositorio`; bloqueio de menor só por sinal (contornável: risco aceito) |

Stack: Next.js (TypeScript estrito) em `web/`, Vercel, Supabase. Regra de dependência: `domain/` não importa `infra/`. Interface `Brain` com `ScriptedBrain` e `LlmBrain` (fallback roteirizado). Um `Guard` valida falas e fatos da LLM.

## 4. Estado dos arquivos (o que já está no disco)
- `docs/adr/0001` a `0029`: escritos (0024 a 0029 em 2026-11-30 a 2026-12-02). Árvore da cena de exemplo em `docs/roteiro/arvore-exemplo-trabalho.txt`.
- `docs/fatia-0-plano.md`: plano organizado em fatias (`0a` a `0f`, cobrindo conversa do Dia 2, vida, colônia, laboratório Dia 1, Tailson e persistência).
- `docs/roteiro/cena-exemplo-trabalho.md`: **exemplo** de cena para validar o formato; não é o Dia 1 final.
- `docs/estudo-original/`: fichas de estudo estrutural do jogo original (`README.md`, `dia-01.md` a `dia-30.md`, `exemplo-ficha.md`) com validador anti-cópia e agregador em `scripts/estudo-original.ts`:
  - Validar: `cd web && npx tsx ../scripts/estudo-original.ts validar`
  - Resumir (`RESUMO.md`, ignorado pelo Git): `cd web && npx tsx ../scripts/estudo-original.ts resumir`
- `docs/dias/plano-22-dias.md`: rascunho dos 22 dias da campanha (Dia 1 criação; Dias 2–22 temas; sensíveis 13, 14 e 15).
- `web/public/stages/`: `ovo`, `larval`, `juvenil`, `quase-adulto` em SVG e PNG. Arte simples, original, feita para validar a interface; vale trocar por ilustração profissional antes de divulgar.
- `docs/HANDOFF.md`: este arquivo.
- **Remoto no GitHub sincronizado até `f2ad8c2`** (push feito em 2026-11-30 a pedido do Anderson, pelo caminho do bundle, seção 8). Commits posteriores ficam só locais até ele pedir novo push. Nunca fazer push sem pedido explícito.
- **Plano da Fatia 0 aprovado pelo Anderson em 2026-11-28 ("por ora").**
- `web/` tem o **miolo puro** (passo 1 da Fatia 0), em TypeScript estrito:
  - `src/domain/`: `arvore.ts`, `campos.ts` (com `DonoCampo`), `data.ts`, `famosos.ts` (ADR-0018), `humor.ts` (ADR-0014/0015), `input.ts`, `reader.ts`, `rng.ts`, `scene.ts` (`condicao`, `validarRoteiro`, `proximaCena`), `signos.ts` (ADR-0019), `vida.ts` (ADR-0023), `colonia.ts` (ADR-0022), `payload.ts`, `patterns.ts`, `guard.ts`.
  - `src/brain/`: `Brain`, `ScriptedBrain`, `FallbackBrain`, `scenes/exemplo-trabalho.ts`, `scenes/dia1-cadastro.ts` (6 cenas com `ID_CAMPO` e `nascimento-conjuge` condicional), `scenes/falas-famosos.ts`, `scenes/falas-signos.ts`.
  - `src/chat/`: `handleTurn.ts` (126 linhas) e `complementos.ts` (signo, famoso por injeção, trio após `nascimento-mae`).
  - `src/dev/`: servidor local descartável em `127.0.0.1:3030` (`server.ts` + `index.html`, ADR-0017).
  - `tests/`: **406 testes** em 20 arquivos em 2026-11-30 (**436 testes em 23 arquivos em 2026-12-03**, ver seção 13) (`vida.test.ts` e `colonia.test.ts` entraram em T20 e T23). Mutação manual: **80 de 80** anteriores + **42 de 42** do cadastro + mutantes de T6, T7, T8, T9, T10, T11, T12, T14, T20 (vida) e T23 (colônia); o revisor planta mutantes próprios além dos do agente. CI em `.github/workflows/ci.yml`. Rodar testes: `cd web && npm install && npm test`. Rodar protótipo local no navegador (ADR-0017): `cd web && npm install && npm run dev` → `http://127.0.0.1:3030`.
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
    - `web/src/data/famosos.json`: tabela com 20 dias, fatos a conferir pelo dono; 346 dias sem dado.
    - Fronteiras dos módulos formalizadas no ADR-0020 (T7, T8 e T9 concluídos em 2026-11-29).
11. **Pendências dos ADRs 0021 a 0023 (atualizado em 2026-11-30):**
    - ADR-0021: nome definitivo para substituir "Dogman", tempo da salamandra, faixas de gramado/umidade, quantidade inicial de Dogman (sugestão 3 a 5), tabela de pistas e falas do Tailson.
    - ADR-0022: ritmo da reprodução (ver seção 11, item sobre `chancePorTick`), `X` horas para o filhote ser elegível (suposição 12 h), falas do sucessor, o que fazer em `escolherInterlocutor` com interlocutor vivo (trocar à força hoje).
    - ADR-0023: tabela de sinais de piora por tempo (magro, fraco, falas), falas de aviso por nível e tom (passando pelo `Guard`), como o servidor valida presença sem confiar no cliente, notificação ao jogador ausente (fora do escopo), `Repositorio` + Supabase, camada `infra/` ainda não existe na regra de módulos (ADR-0020 e `architecture.test.ts`).
    - Os números iniciais foram **aprovados pelo Anderson como valores provisórios** (2026-11-30); ele quer ajustá-los depois por uma função de debug (seção 11).

## 7. Bugs conhecidos do protótipo antigo (`prototype-fase1`, não corrigidos)
- Clone novo quebra com `ENOENT` em `data/game-state.json` (falta criar a pasta `data`).
- `classify.js`: "descansado" é lido como negativo (casa com o trecho "cansad"); negação é invertida; "sistema" gera falso positivo.
- `script.js` tem 609 linhas, dias 1–21; dias 11, 12 e 21 são funções. `AXIS_DELTA = 6`.
- A auditoria SOLID/GRASP apontou o motor acoplado a persistência em arquivo e classificadores por palavra-chave. Recomendação: testes de caracterização/simulação dos 21 dias antes de migrar.

## 8. Armadilhas do ambiente (importante)
**Esta seção descreve a sessão em nuvem (Claude no chat, sem acesso direto ao disco). Se você é o Claude Code rodando na pasta do projeto, nada daqui se aplica: use a seção 14.**
- A sessão em nuvem (`Bash`) **não enxerga o disco do usuário**. O disco do Anderson é acessado pelas ferramentas `mcp__remote-devices__*`:
  - `device_bash` roda numa VM Linux com as pastas conectadas montadas em `$HOME/mnt/<pasta>`.
  - Para gravar arquivos no disco: escrever em `/mnt/user-data/outputs/...` e usar `device_commit_files` com caminho Windows (ex.: `D:\UNIFOR\Clones Github\seaman2030\...`).
- **Exclusão de arquivos está desligada por padrão.** `git commit`, `pull`, `stash`, `checkout`, `merge` deixam arquivos `.lock` em `.git` e falham. Para operações de escrita do git, pedir `device_request_delete_permission` para a pasta conectada **uma vez**; senão, deixar o Anderson commitar no terminal dele.
- Leituras de git: `git --no-optional-locks` e `-c core.fileMode=false`. O git mostra 36 arquivos "modificados" só por mudança de modo (100644 para 100755) causada pela montagem; sem diferença de conteúdo. Não "consertar" com `git config` enquanto a exclusão estiver desligada.
- A pasta `seaman2030_clone-falhou_pode-apagar` (mesma pasta pai) é um clone parcial que falhou; o Anderson deve apagá-la. Não mexer nos outros repositórios da pasta (ClankWebGame, MarcaSync, YBY, fsw-foods etc.).
- **Não usar zip** para entregar trabalho: ele pediu para salvar direto na pasta.
- **Push (só quando o Anderson pedir):** `git push` pelo dispositivo é bloqueado. Caminho que funciona: `git bundle create <pasta-conectada>/.claude-tmp-x.bundle 851d233..main` (ou o último commit do remoto), trazer com `device_stage_files`, fazer `git fetch <bundle> main:refs/remotes/bundle/main` e `git merge --ff-only` no clone da nuvem (`add_repo` com acesso de push), conferir `git rev-parse HEAD` (mesmos códigos) e `git -c push.negotiate=true push origin main`. Staging recusa arquivo "hardlinked" (nlink > 1): copiar com `cp --reflink=never` funcionou; `cat >`, `dd` e Python nem sempre. Apagar os temporários depois (exclusão precisa de `device_request_delete_permission`). Antes de enviar, varrer segredos, `.env`, `.bat` e dados pessoais (o repositório é público).
- **Revisão de código sem sujar o disco:** `git archive HEAD | tar -x -C $HOME/revNN`, copiar um `node_modules` já instalado na VM (o do disco é de Windows), rodar `typecheck` e `vitest` lá, plantar mutantes por script Python e conferir o `md5` do arquivo restaurado contra `git show HEAD:arquivo`.
- O `WebFetch` é bloqueado pelo robots.txt do GitHub; foi usado o navegador do usuário (Claude in Chrome) para ler o repositório. O Figma `generate_diagram` exige que o usuário escolha um plano num widget; os diagramas foram explicados em texto.

## 9. Material de referência sobre o Seaman original
Não há roteiro oficial completo público. Para estudar **estrutura de temas**, não para copiar falas (protegidas por direitos autorais):
- Wikipedia, MobyGames, Giant Bomb e TV Tropes (visão geral e momentos marcantes).
- Diário dia a dia "Seaman: Day N" de johnthegamer no Giant Bomb.
- Entrevista da MariNaomi (localização inglesa) no Sega-16 e entrevista com Yoot Saito no Game Developer.
- Regra: não copiar nem parafrasear de perto as falas; o roteiro do projeto é original.

## 9b. Como trabalhamos agora (desde 2026-11-29)
**Claude planeja e revisa; o Antigravity escreve o código; o Anderson aprova.** Cada tarefa tem uma especificação em `docs/tarefas/` (testes primeiro, mutantes a plantar, critério de pronto) e o agente de código segue `AGENTS.md`. Tarefa concluída: `docs/tarefas/dia1-cadastro.md` (ADR-0016, T1–T5). As tarefas T6 a T23.1 foram passadas por prompt na conversa e não estão em `docs/tarefas/`; o histórico delas está nos commits (`T12`, `T14`, `T20`, `T23`...). Claude revisa o resultado a partir da seção `## Resultado`. **Desde 2026-12-03** o revisor e executor local passa a ser o Claude Code (seção 14); o Antigravity continua escrevendo código e docs quando o Anderson o acionar; o Anderson decide. Quem escreve não deve ser o único a revisar.

## 10. Próximo passo sugerido (atualizado em 2026-12-03)
A fila completa e o status de cada tarefa estão na **seção 13.5**. Ordem sugerida:
1. Enviar/rodar **T26.5** (`docs/tarefas/t26-5-correcoes-famosos.md`): a tabela de famosos vazou Himmler e bin Laden e tem datas e ocupações erradas. Revisar o resultado com mutantes próprios.
2. Docs pendentes: **T24.0n** (falas do ADR-0028 quando a pergunta passa ao próximo dia) e o registro da decisão "o jogo só aguenta a repetição" no ADR-0027.
3. **T24.3.1** (testes que fecham 3 mutantes sobreviventes de `colonia.ts`).
4. Só quando o Anderson pedir: o código do estado final de morte (substitui `reiniciarPorExtincao`) e a refatoração de `handleTurn` (CC 22).
5. Mais adiante: T24.2 (`evolucao.ts`, depois que ele confirmar as suposições de evolução), T24.4 (`vida.ts` com morte só com presença e `gracaMorteMs`), T24.5 (rotas `/debug/*`), passo 2 da Fatia 0 (Next.js, login, consentimento, Supabase) e a escolha do provedor de LLM (necessária antes de testar conversa livre).
6. Ele usa o projeto para **estudar arquitetura**: explicar sempre o que se ganha e o que se paga, registrar nos ADRs, sem encher de perguntas.

## 11. Estado em 2026-11-30 (fim do dia)
**Entregue hoje (T16 a T23.1):** correções dos ADRs 0020 a 0023; glossário dia de jogo vs tempo real e `Dia N de jogo` em todos os ADRs e no plano; aviso de desenho anterior em `docs/01` a `docs/15`; módulos puros `domain/vida.ts` (necessidades, avisos e morte justa) e `domain/colonia.ts` (absorção, gestação, parto, interlocutor, sucessão); 406 testes; push do remoto até `f2ad8c2` (81 commits sobre `851d233`). Commits locais depois do push: `8b47f28` e `fb98b34` (T23.1), mais o desta atualização do HANDOFF.

**Decisões do Anderson hoje:** (1) reprodução em dois momentos com duas mortes por ciclo; (2) o jogador escolhe o interlocutor ao fim do Dia 1 e o sucessor; (3) necessidades correm em dias reais, com ou sem o jogador; (4) os números iniciais abaixo ficam como **provisórios**; ele quer ajustá-los depois por uma **função de debug** que mostre os parâmetros do Dogman; (5) no Seaman original a reprodução é um evento de fundo, quase ignorado: um terceiro conversa com o jogador enquanto um absorve outro; (6) **regra de observação:** todo evento que muda a população (absorção, parto, morte) só acontece com o jogador PRESENTE (mesma definição de presença do ADR-0023), para ele ver; na ausência o evento fica pendente e dispara ao voltar, um por vez, não em rajada. (7) os contadores do Dogman (luz, gramado, sede, fome e o prazo de reação depois do crítico visto) correm em TEMPO REAL com o jogador ausente; (8) mudanças de corpo e de rosto (evolução) também acontecem fora da tela, SEM animação de evolução; só há animação para procriação (absorção) e para parir. Animação de morte: a definir. Regra de evolução (por dia de jogo ou por idade real do Dogman) ainda por confirmar; ver T24.0d.

**Números provisórios aprovados:** gestação 24 h; sede letal 48 h; fome letal 120 h; carência após o crítico visto 6 h; janela de presença 5 min; limiares de aviso 60/35/15/0 % do tempo restante; filhote elegível após 12 h (suposição); filhotes 2 ou 3; reprodução desde o Dia 3 de jogo; luz e gramado 24 h (suposição, não letais).

**Problemas conhecidos (não corrigidos):**
- `chancePorTick = 0.25` com tick de 1 min faz a colônia absorver tudo nos primeiros ~10 min e parir junto 24 h depois (simulado com 5 membros, 3 sementes). **Desenho corrigido (substitui a proposta por tick):** um ciclo por vez, como máquina de estados: espera da próxima absorção (instante sorteado com `Rng`, média `intervaloMedioAbsorcaoMs` = 24 h, guardado como `proximaAbsorcaoEmMs`) → quando o instante vence E o jogador está presente, a absorção acontece naquele momento e a gestação (24 h reais) começa dali → quando vence E há presença, o parto acontece e um novo instante é sorteado. Sem catch-up em lote e sem `tickMs`: o tick só roda com o jogador presente, então sorteio por tick congelaria na ausência. Pendências: pequeno atraso aleatório depois de o jogador entrar para o evento não disparar no instante exato em que ele abre o jogo; o mesmo vale para a morte por necessidade (`avaliarMorte` é pura; quem integra só aplica a morte com presença).
- A proteção do interlocutor ("não absorvido enquanto houver outro") vira armadilha com 2 membros: ele é forçado a absorvedor e morre no parto. Proposta em avaliação: **interlocutor fora da reprodução** (como no Seaman); sem dois não interlocutores elegíveis, não há reprodução. Como o Anderson não confirmou, o T24 trata isso como uma chave de configuração (`interlocutorParticipaDaReproducao`), padrão `false`, ajustável.
- `escolherInterlocutor` troca em silêncio um interlocutor vivo (comportamento fixado por teste; decisão pendente).
- `vida.ts` e `colonia.ts` não validam configuração (limite zero, limiares fora de ordem, `filhotesMin > filhotesMax`).
- `tomFisico` só olha luz e gramado; sede e fome ainda não têm tom físico. `prioridadeDeTom` recebe `morteIminente` pronto, mas nada o calcula.
- Nenhum módulo novo está integrado ao servidor dev ou ao chat.
- Ordem entre eventos pendentes ao voltar (ex.: morte da gestante e parto vencidos juntos) ainda não está definida (ADR-0025).
- `jogar.bat` e `testar.bat` seguem sem versionamento (decisão do dono: versionar ou ignorar).

**Nota sobre a revisão:** os mutantes plantados pelo revisor já acharam 3 lacunas que os testes do agente não pegavam (carência reiniciando a cada visita, `atender` mantendo pendentes, filhote nascendo elegível). Manter a prática.

## 12. Registro de decisões (2026-12-01): o que o dono decidiu x o que o revisor supôs
**Regra de trabalho (pedido do Anderson):** o software precisa poder mudar conforme as preferências dele, que está aprendendo. **Nunca tratar uma suposição como decisão dele.** Em cada ADR e prompt, marcar cada ponto como **DECIDIDO** (com a frase ou a data dele), **SUPOSIÇÃO** (valor ou regra que a IA propôs; aguarda OK) ou **EM ABERTO**. Valores numéricos viram configuração (ADR-0024), nunca constantes fixas. Um ADR só tem "Decidido por: Anderson" nos pontos DECIDIDOS.

**DECIDIDO pelo dono (palavras dele, resumidas):**
- Dia 1 de jogo é a criação no laboratório; Tailson é narrador no menu e assistente (sem LLM); criatura provisória "Dogman"; os Dogman têm antena (órgão reprodutor).
- Reprodução em dois momentos: na absorção pela antena o absorvido morre e o absorvedor continua; no parto quem pare morre.
- Água e comida matam; luz e gramado assustam ou incomodam e não matam; o bicho avisa várias vezes antes. O jogador pode deixar o bicho sofrer por dias; o tempo das necessidades é em dias reais.
- Autosave a cada minuto; aviso salvo conta como entregue.
- O jogador escolhe o interlocutor ("justo que o jogador escolha").
- Eventos de reprodução, parto e semelhantes acontecem **quando o jogador está assistindo**.
- Contadores (fome, sede, prazo depois do crítico) correm em tempo real com o jogador ausente.
- Mudanças de corpo e rosto acontecem fora da tela, **sem animação de evolução**; só há animação de procriação e de parir.
- O bicho **só evolui de verdade quando absorve as conversas** (evolução ligada às conversas, não ao relógio).
- Os números iniciais são provisórios e ele quer ajustá-los depois por uma função de debug que mostre os parâmetros.
- (2026-12-01, respostas do dono aos pontos em aberto) Nome da criatura por ora: **Dogman**. Morte: **por ora só uma descrição de "morto"**, sem animação. Quantidade inicial: **5 Dogman**. **A gestante pode ser sucessora**: pode sobrar um só Dogman, que bota ovos e logo morre; depois de um tempo os ovos racham e os novos Dogman falam com o jogador. **Incubação dos ovos:** *"Ovos demorar cerca de 5 minutos para rachar"* (`5 min` reais iniciais, provisório e ajustável pelo debug em `colonia.incubacaoMs`). **Morte da mãe na postura:** *"Se a mãe morre botando ovos, o jogador tem que ver isso"* (postura só com presença, ADR-0025). Consentimento: **o jogador precisa consentir 100% antes de jogar** (já era o ADR-0007; falta só redigir o texto). **Tabela de famosos (ADR-0029):** máximo `3` por data, todas as `366` datas, fonte Wikipedia/Wikidata (CC0) com comentário de área dominante.

**SUPOSIÇÃO do revisor (aguarda OK explícito do dono):**
- Interlocutor fora da reprodução (`interlocutorParticipaDaReproducao = false`); um ciclo por vez; intervalo médio de absorção 24 h com sorteio exponencial; gestação de 24 h; gestante morta por necessidade perde os filhotes; 2 ou 3 filhotes; filhote elegível após 12 h.
- Sede 48 h, fome 120 h, carência de 6 h depois do crítico visto, janela de presença 5 min, graça da morte 3 min, atraso dos eventos 1 a 5 min, limiares 60/35/15/0 %.
- Ordem dos eventos pendentes (cronológica; empate: morte, parto, absorção).
- Sucessor também escolhido pelo jogador; rotas `/debug/estado`, `/debug/config`, `/debug/relogio` e a flag `DEBUG_JOGO`.
- Evolução: faixas de maturidade 7 e 14; só o interlocutor ganha maturidade e os demais ficam `larval`; o sucessor nasce pequeno e assume o estágio herdado após o primeiro dia de conversa; "1 dia" entendido como 1 dia de conversa de jogo (o dono disse "demoraria 1 dia" sem esclarecer).

**EM ABERTO:** nome definitivo da criatura; animação de morte (por ora só descrição); falas (Tailson, avisos, sucessor, comentários de evolução) e a **árvore de falas**; filtro de controvérsia e revisão humana das `366` datas de famosos (ADR-0029); ativação da reprodução no "Dia 3 de jogo" (suposição que está só no ADR-0022); limites de catch-up; provedor de LLM (adiado, decidir antes da Fatia 1); texto de consentimento (redigir e validar com pessoa qualificada).

**Consequência técnica da decisão "gestante pode ser sucessora":** o parto deixa de produzir filhotes na hora. Passa a existir o estado **ovo** (fora da tela, com incubação), e colônia com 0 vivos e N ovos **não é extinção**. `colonia.ts` hoje trata 0 vivos como extinção e faz nascer os filhotes no parto; isso muda em T24.3. Os ADRs 0022/0023 ainda não registram essa decisão.

**Estado do código x docs (2026-12-01):** `domain/config.ts` (T24.1) ainda traz o bloco de evolução por IDADE (`modoEvolucao`, `fatoresPorDia`, `faixasIdadeEfetivaMs`, `tabelaDiaEstagio`), enquanto os ADRs 0024 e 0026 já descrevem evolução por MATURIDADE. Não corrigir o código até o dono confirmar as suposições de evolução acima. O bloco `evolucao` é isolado em `config.ts` (tipo, valor inicial e `validarEvolucao`), então trocar a regra é uma mudança local.


## 13. Estado em 2026-12-03 (passagem para o Claude Code)

### 13.1 Onde estamos
- HEAD local: `e23d83a`. O remoto (GitHub `main`) está em `f2ad8c2`; **66 commits locais ainda não foram enviados**. Push só quando o Anderson disser "push".
- Verificado em 2026-12-03 num clone limpo: `tsc --noEmit` limpo e **436 testes em 23 arquivos passando**.
- `jogar.bat` e `testar.bat` seguem sem versionamento (decisão do dono: versionar ou ignorar). Não usar `git add -A` sem conferir.
- Modelo de trabalho: o Anderson decide; o Antigravity escreve código e docs a partir de prompts; o revisor (até aqui o Claude do chat, daqui em diante o Claude Code local) confere com mutantes próprios. Os prompts das tarefas T6 a T26 foram passados na conversa e **não estão em `docs/tarefas/`**; o histórico está nos commits. A exceção é a T26.5, que já está em arquivo.

### 13.2 Entregue desde 2026-12-01
- **T24.0g a T24.0p (só docs):** ADRs 0021 a 0026 reclassificados em DECIDIDO / SUPOSIÇÃO / EM ABERTO; ADR-0007, 0021, 0022, 0023, 0024, 0025 atualizados; **ADR-0027** (estilo e modos de conversa); **ADR-0028** (cena de gênero); morte por abandono separada do ciclo natural dos ovos (ADR-0022 e 0023).
- **T24.1 e T24.1.1:** `domain/config.ts` (configuração única, validação estrita, proteção contra `__proto__`/`constructor`). Os validadores seguem triplicados (pendência do ADR-0024: tabela única de campos e `DIAS_CAMPANHA` vindo da config).
- **T24.3:** `domain/colonia.ts` com ovos (`Ovo`), postura com `morteDaMae`, incubação, regra de observação (evento só com jogador presente, um por vez, atraso aleatório) e `avancarColonia` (empate: postura, depois eclosão, depois absorção). 12 mutantes do agente mortos. O revisor achou **3 sobreviventes** (atraso aleatório, eclosão uma ninhada por vez, ordem de empate): vão para a T24.3.1.
- **T25 (complexidade ciclomática, feito pelo Claude do chat a pedido do dono):** `web/tools/complexidade.cjs` (contador próprio, rodar `node tools/complexidade.cjs` dentro de `web/`; não conta `?.` nem valores padrão). Baseline: 245 funções, máximo 52. `lerSimNao` (CC 22→6, `domain/campos.ts`) e o handler do servidor dev (CC 52→4, `dev/server.ts`) foram refatorados com **oráculo de caracterização** (cópia congelada do código antigo + comparação por propriedade/exaustivo) e mutação manual. **Máximo restante: `handleTurn` com CC 22; o dono vai decidir depois se refatora.** O andaime `web/tests/_oraculo/server-antigo.ts` (cópia congelada do servidor antigo) pode ser removido quando o dono quiser.
- **T26 (famosos, ADR-0029):** `web/tools/gerar-famosos.cjs` (SPARQL na Wikidata, cache ignorado pelo git), `web/tools/lib/filtro-famosos.cjs`, `web/src/data/famosos.json` (366 datas, 1098 pessoas), `web/src/data/famosos-bloqueados.json` (vazio), `docs/roteiro/famosos-revisao.md`, `areaDominante` em `domain/famosos.ts`, `MINIMO_AREA` em `config.ts`, falas de área (PROPOSTAS) em `brain/scenes/falas-famosos.ts` e integração em `chat/complementos.ts`. **Revisão do Claude em 2026-12-03: REPROVADO nos dados** (ver 13.6).

### 13.3 Decisões novas do dono (DECIDIDO, 2026-12-01 e 2026-12-02)
- **Estilo das falas (ADR-0027):** ácido, sarcástico, filosófico e informativo, ligado ao tema de cada dia de jogo. Conversa livre (o Dogman responde ao que o jogador falar) mais conversa puxada pelo Dogman (perguntas de sim/não, números e datas, trabalho). Comenta álbuns e atores recentes a partir de um **contexto limitado de coisas principais**; fora dele diz "isso eu não escuto" e promete opinar depois (a promessa é um fato guardado pelo motor).
- **Palavras desconhecidas sem regra no roteiro:** respostas curtas de provocação (direção: "Allooooooo", "o que você quer", "vindo, vossa majestade", "Espero que seja importante", "O que você realmente quer", "Você é mesmo um chato", "Simm?"). O dono enviará **depois** as palavras específicas com respostas específicas ("Depois estabeleço palavras novas de roteiro"). Quando chegarem: montar tabela de palavras (resposta única ou grupo; depende de tom/raiva?) e só depois pedir ao Antigravity.
- **Cena de gênero (ADR-0028), a partir do Dia 2:** pergunta macho/fêmea/não binário; "outro", "não sei" e "prefiro não dizer" **não** são válidos; o Dogman insiste, repete uma vez "como se o jogador fosse burro", desiste e volta a tentar de 3 em 3 minutos (jogador dentro do jogo); frustração proposital ("talvez mais tarde", "um outro momento", "deixe de ser apressado" para "oi"/"fale comigo"); após 3 tentativas a pergunta passa ao dia seguinte, **sem evolução**, e o Tailson explica que a criatura é misteriosa e evolui conforme as respostas; o jogo julga o jogador por ser homem de propósito. **Registrado (T24.0n):** a cena abre o Dia 2 de jogo **ANTES** do cadastro (ADR-0016); a primeira fala no Dia 2 é literalmente `"É meio difícil entender o que está do outro lado da tela, você por acaso é macho, fêmea ou não binário? Lembrando que isso já era para estar estabelecido."`; quando a pergunta passa ao dia seguinte, o Dogman diz coisas como `"saia daqui"`, `"vamos falar amanhã"` e `"deixe para um outro momento"`.
- **O jogo só aguenta a repetição:** o jogador é que precisa estar interessado; o jogo não deve prender a atenção dele nem reagir ao tédio. **Registrado (T24.0n) no ADR-0027.**
- **Morte:** negligência (ex.: uma semana sem atenção) leva a um estado novo, **bicho morto no chão, sem cerimônia**; o jogador pode **recomeçar o save desde o começo, se quiser**. O ciclo natural (a mãe põe ovos e morre, os ovos racham) é **outra situação**. Registrado nos ADRs 0022 e 0023 (T24.0p).
- **Famosos (ADR-0029):** no máximo **3** por data, **todas** as datas, fonte Wikipedia (via Wikidata), e comentário de brincadeira quando vários famosos da data são da mesma área, sugerindo que o jogador siga naquela área. **Nada de ditadores: só figuras famosas não controversas.** O dono disse também que não importa se o Dogman falar de alguém que o jogador detesta.
- **Visual em 3D (2026-12-03):** o visual do jogo será em **three.js**, com animações, "para ficar mais fiel ao jogo", "tudo feito por IA". Registrado no ADR-0030 (proposto); só esta frase é decisão do dono, o resto do ADR é suposição.
- Já registradas na seção 12: Dogman provisório, 5 iniciais, gestante pode ser sucessora, incubação de 5 min, mãe morre na postura à vista do jogador, consentimento 100% obrigatório.

### 13.4 Suposições novas (aguardam OK do dono; valores configuráveis)
- ADR-0029: `MINIMO_AREA = 2` (2 de 3 na mesma área); comentário de área só quando a data é a do próprio jogador, uma vez por data/sessão; 366 datas incluindo 29/02; ano de nascimento entre 1600 e 2000; `EXCLUIR_AREAS = ["politica"]`; `CANDIDATOS_POR_DATA = 15`; critérios automáticos do filtro de controvérsia.
- ADR-0028 (interpretações a confirmar): "3 tentativas" = 3 rodadas de pergunta + repetição; "próximo dia" = próximo Dia N de jogo ou dia real; se a pergunta repete sem fim; se o Tailson avisa uma vez ou sempre; se a raiva decai; se "oi"/"fale comigo" reiniciam a contagem de 3 min.
- As da seção 12 continuam valendo como suposição (interlocutor fora da reprodução, números de gestação/necessidades, evolução por maturidade, etc.).

- **Spike de render (2026-12-03):** o código em `ag/spike-render` é **descartável por ora** (palavras do dono: "Deixe o protótipo como descartável por ora"). Revisado pelo Claude Code: aprovado com ressalvas (o absorvido reaparece depois da animação; falta animação ociosa; 3 sobreviventes de mutação, 1 equivalente). A T0h.2 ficou sem enviar. Nada disso entrou na `main`.
- **ADR-0030 (suposições S1 a S7, aguardam OK):** camada `web/src/render/` sem importação reversa; porta `Renderizador` com adaptadores three.js, 2D de reserva e nulo; "feito por IA" = geometria procedural em código; animações novas (ocioso, fala, reação, sinais de necessidade) pedem OK; three.js direto, `import()` tardio; fidelidade = sensação, não visual; testes por função pura, sem pixels.

### 13.5 Fila de tarefas e status
| Tarefa | O que é | Status |
|---|---|---|
| **T26.5** | Correção dos dados de famosos (filtro vazando, datas duplicadas, ocupação/área, acentos) | Especificação em `docs/tarefas/t26-5-correcoes-famosos.md`. **Ainda não enviada ao Antigravity.** |
| Modelagem do Dogman (T0i, T0i.1) | Branch `ag/modelagem-dogman` (472 testes; revisada pelo Claude Code com mutantes e no navegador) | **Encerrada por decisão do dono ("Parar aqui"), protótipo descartável.** Defeitos e sobreviventes listados nas Pendências do ADR-0030; T0i.2 não escrita |
| Spike de render (T0h, T0h.1) | Branch `ag/spike-render`; ADR-0030 e `docs/tarefas/fatia-0h-spike-render.md` na branch `claude/seaman2030-orientation-5049fd` | **Descartável por ora (decisão do dono).** T0h.2 (absorvido que volta, ocioso, 2 sobreviventes) não enviada; nada na `main` |
| Auditoria SOLID/GRASP | Leitura de `web/src/` (só relatório, sem alterar código) com achados priorizados; refatorar só com oráculo de caracterização e mutação | **DECIDIDO (dono, 2026-12-03): fazer DEPOIS do Next.js.** Não pedir refatoração genérica "para SOLID" ao Antigravity |
| T24.0n | Docs: falas "saia daqui / vamos falar amanhã / deixe para um outro momento" e ordem/abertura no ADR-0028; decisão "só aguenta a repetição" no ADR-0027 | **Concluída (2026-12-03, branch `ag/t24-0n`):** registrado nos ADRs 0027 e 0028 |
| T24.3.1 | Testes de `colonia.ts` que matem 3 mutantes: atraso aleatório da presença, eclosão uma ninhada por vez, ordem de empate postura > eclosão > absorção | Prompt dado; **sem relatório** |
| Estado final de morte | Trocar `reiniciarPorExtincao` (hoje cria um ovo novo quando 0 vivos e 0 ovos, o que **contradiz** a decisão de abandono) por estado "morto" final com reinício só a pedido do jogador | **Não enviar até o dono pedir** |
| `handleTurn` (CC 22) | Refatorar com oráculo de caracterização | Decisão do dono ("depois eu decido") |
| T24.2 | `evolucao.ts` (maturidade) | Depois que o dono confirmar as suposições de evolução; `config.ts` ainda traz o bloco antigo por idade |
| T24.4 / T24.5 | `vida.ts` com morte só com presença e `gracaMorteMs`; rotas `/debug/*` com `DEBUG_JOGO` | Futuro |
| Limpezas | Tabela única de validadores em `config.ts`; colapsar `protegerInterlocutor` (obsoleto) e `interlocutorParticipaDaReproducao` quando o dono confirmar; remover `tests/_oraculo/server-antigo.ts` | Pendente (decisão do dono) |

### 13.6 Revisão do T26 (Claude, 2026-12-03): reprovado nos dados
Código e testes: `tsc` limpo, 436 testes passando; as 20 datas curadas originais ficaram idênticas ao commit `f2ad8c2`; mutantes plantados em `areaDominante` morreram (um sobreviveu e é equivalente: guarda redundante de "outros" em `complementos.ts`). Problemas:
1. **O filtro vazou:** Heinrich Himmler (10-07) e Osama bin Laden (03-10) estão na tabela. Himmler tem a ocupação Q134499738 ("Holocaust perpetrator"), que não estava no mapa fechado de QIDs, e nenhum dos dois tem condenação (P1399). Os 9 QIDs do mapa **não foram conferidos** pelo revisor (sem acesso à Wikidata); a T26.5 manda imprimir os rótulos ao vivo.
2. O teste "dados x bloqueados" **passa vazio** (a lista do dono é `[]`).
3. **46 pessoas aparecem em duas datas** (ex.: Che Guevara 05-14 e 06-14; Woody Allen 11-30 e 12-01): a consulta aceita datas alternativas de nascimento.
4. **A ocupação é a primeira que a Wikidata devolve, sem critério** (Dalí "guionista", Nadal "modelo", Stephen King "realizador"). Isso distorce a área: `cinema-tv` tem 363 de 1098 entradas e `culinaria` tem 1; o comentário de área dispara em 195 de 366 datas (53%) com `MINIMO_AREA = 2`.
5. Acentos perdidos ("Moliere", "Francois") de forma inconsistente e ocupações em inglês ("Holocaust perpetrator", "women letter writer").
6. Das 5 curadas de política, **Getúlio Vargas (ditador do Estado Novo) e Chirac (condenado em 2011)** não foram reconhecidos pelo filtro; só saem por `area-excluida`.
7. Só um relatório chegou (o da alteração do filtro); os das etapas T26.1 a T26.4 e a tabela de mutação de `areaDominante` não vieram.
**Candidatos a bloqueio na minha leitura de "controverso" (decisão do dono, nada bloqueado ainda além de Himmler e bin Laden na T26.5):** Michael Jackson, Woody Allen, Mel Gibson, Johnny Depp, Heidegger, Ezra Pound, Charles Lindbergh, Henry Ford, Richard Wagner, William Shockley, Che Guevara. Nenhum script pega isso de forma confiável; o relatório com os 1098 nomes é para o dono revisar.
**Decisões que o dono ainda precisa tomar:** bloquear mais algum nome; trocar as 5 curadas de política; `MINIMO_AREA` (2 ou 3).

### 13.7 Em aberto consolidado (não decidir sem o dono)
- Falas e **árvore de falas por dia**; palavras específicas do roteiro (a chegar); tabela de famosos (revisão humana).
- Provedor de LLM (decidir antes de testar conversa livre) e **como a chave de API fica fora do repositório público** (ver 14.4); texto de consentimento (deve citar a pergunta de gênero obrigatória e o envio do texto ao provedor); contexto das "coisas principais" (quem cura, tamanho, atualização); regra editorial para humor sobre pessoas reais; teto de mensagens por dia; se o limite de 10 palavras/120 caracteres vale na conversa livre.
- Morte/abandono: a descrição do bicho morto deve dizer a causa (sede/fome) ou ficar calada? O que um save novo mantém (consentimento, apelido)? O Tailson comenta a morte? Como o jogador pede para recomeçar?
- ADR-0028: interpretações listadas em 13.4 e "texto exato das falas"; **pressuposto da frase de abertura** ("isso já era para estar estabelecido" pressupõe uma resposta anterior; no primeiro acesso do Dia 2 ninguém respondeu nada: o que o jogo considera "estabelecido" e quando?).
- **Render 3D (ADR-0030):** plataforma-alvo e orçamento de desempenho; estilo visual; design do rosto humano; sincronia da boca com a voz; acessibilidade (reduzir movimento, alternativa 2D); se o laboratório do Dia 1 também vai em 3D; licença e procedência de ativos gerados; divisão do trabalho entre Claude Code e Antigravity; teste de fumaça sem GPU. Spike planejado em `docs/tarefas/fatia-0h-spike-render.md` (depende de aprovação).
- Evolução: suposições da seção 12 (faixas 7 e 14, só o interlocutor amadurece, "1 dia").

## 14. Ambiente local: como o Claude Code trabalha neste repositório

### 14.1 Antes de qualquer ação
- Ler `CLAUDE.md`, este arquivo inteiro e o ADR da área em que for mexer. Em dúvida entre decisão do dono e suposição, tratar como **suposição** e perguntar só se a resposta mudar o que será feito.
- Não escrever código além do plano aprovado (`docs/fatia-0-plano.md`) sem aprovação do dono.

### 14.2 Comandos (rodar dentro de `web/`)
- `npm install && npm test` (Vitest, 436 testes) e `npm run typecheck`.
- `node tools/complexidade.cjs` (tabela de complexidade ciclomática; nenhuma função nova deve passar de CC 8).
- `npm run dev` (servidor local descartável em `http://127.0.0.1:3030`, ADR-0017).
- `node tools/gerar-famosos.cjs` (precisa de rede para a Wikidata; usa cache em `tools/.cache-famosos/`, ignorado pelo git).
- `npx tsx ../scripts/estudo-original.ts validar` (anti-cópia das fichas do jogo original).

### 14.3 Git e revisão
- **Nunca `git push` sem o dono dizer "push".** O repositório é público: antes de qualquer push, varrer segredos, `.env`, `.bat` e dados pessoais.
- Commits com a identidade dos commits existentes (`git log`), mensagem no estilo `Txx.y: o que mudou`, e a linha `Co-Authored-By` do agente que escreveu. Um commit por etapa.
- **Mutação manual é obrigatória** para todo teste de proteção: plantar a violação, rodar e mostrar o teste falhando, restaurar e conferir o `md5` contra `git show HEAD:arquivo`. Fazer isso numa cópia (ex.: `git worktree add ../rev HEAD`) para não sujar a árvore principal. Já houve teste que passava com a violação plantada. Relatar o mutante sobrevivente e dizer se é equivalente.
- **Teste que passa vazio não vale:** conferir que cada teste de dados tem entrada real (ex.: lista de bloqueio não vazia).
- Para refatorar: oráculo de caracterização (cópia congelada do código antigo, comparação por propriedade com `fast-check` de semente fixa e, se o espaço for pequeno, exaustivo), depois mutação manual.
- `fast-check`: usar bloco com chaves no predicado (`(x) => { expect(...) }`).
- Rodar de verdade e mostrar a saída; não afirmar que passa sem rodar.

### 14.4 Segredos e dados (repositório público)
- **Nenhuma chave de API, token ou `.env` entra no Git.** Antes da primeira integração com LLM: criar `.env.local` ignorado pelo `.gitignore`, ler a chave só de variável de ambiente no servidor, e acrescentar uma checagem automática de segredos no CI (ex.: `gitleaks`; escolha em aberto). O `Brain` só recebe o envelope `{apelido, mensagem, fatos}` (ADR-0007 e 0013); nada de e-mail, link ou nome do Google.
- Personagem original (cão vira-lata com rosto humano); não usar imagens, falas ou nomes do Seaman original.

### 14.5 Formato das respostas ao dono
- Português do Brasil, crítica direta sem elogio genérico, **explicar antes de avançar** com "ganhamos / pagamos", separar DECIDIDO / SUPOSIÇÃO / EM ABERTO, não encher de perguntas, e terminar respostas técnicas complexas com uma pergunta provocativa ou desafio de implementação. Nunca analogias ou sugestões de modelagem/renderização 3D arquitetônica.
- Ele ainda não "bateu o martelo" em vários números: manter tudo configurável.
