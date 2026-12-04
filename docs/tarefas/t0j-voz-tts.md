# T0j — Voz do personagem: TTS mais natural (ESPECIFICAÇÃO, sem código)

- **Status:** rascunho para o dono (2026-12-04). **Não enviada ao Antigravity.** Nenhum código antes do OK do dono, porque não está em `docs/fatia-0-plano.md`.
- **Origem:** o dono achou a voz "muito ruim" e quer uma voz mais natural para o personagem. Não existe skill ou plugin que resolva isso: é decisão de engenharia e de conteúdo (ADR-0012).

## 0. DECIDIDO / SUPOSIÇÃO / EM ABERTO
**DECIDIDO (dono; ADR-0012 e 2026-12-04):**
- Voz é o modo principal; voz e texto passam pelo mesmo caminho de validação.
- TTS sintético agora; **falas pré-gravadas na voz do próprio dono depois**, com **id estável por fala**; a fala do bicho passa pelo `Guard`.
- O consentimento cobre a voz (ADR-0012 item 6).
- (2026-12-04) "A voz está muito ruim"; quer uma **voz mais natural** para o personagem.
- (2026-12-04) Quando a voz gravada e a voz sintética coexistirem, o dono quer **esconder a diferença**: o jogador não deve notar que são duas vozes. **Consequência:** a premissa do ADR-0012 (falas roteirizadas na voz do dono e falas da LLM em TTS sintético diferente) **não serve mais**. Duas saídas, ainda NÃO escolhidas (EM ABERTO): **(X)** uma única voz sintética para tudo, com as falas roteirizadas pré-geradas por ela, sem a voz do dono; **(Y)** a voz do dono **clonada** e usada também nas falas da LLM em tempo de jogo. A Fase 3 e a Fase 2 dependem dessa escolha; o ADR-0012 precisa ser atualizado no ADR-0031.
- (2026-12-04) **Navegador-alvo: Chrome** (desktop, Windows). Na Fase 1 a lista de preferência começa por `google portugues do brasil` e `maria`; as vozes "Natural" são do Edge e o Chrome normalmente não as lista (SUPOSIÇÃO a conferir na página de depuração que mostra as vozes). A voz "Google" do Chrome é de rede (o texto vai ao Google; ver seção 6) e é conhecida por cortar falas longas; a Fase 1 deve testar uma fala longa. Edge/Firefox ficam fora do critério de pronto.
- (2026-12-04) **O dono aceita que o texto falado passe pelos servidores do Google** (voz "Google português do Brasil" do Chrome). Consequência: `preferirVozLocal` padrão = **falso**; o texto de consentimento (ADR-0007, ADR-0012 item 6) passa a dizer que a fala do bicho pode ser processada pelo Google. Risco que continua: a fala pode conter apelido ou data do jogador; o apelido e a mensagem já seguem as regras de envio do `Brain`, e a fala do bicho passa pelo `Guard` antes de ser falada.
- (2026-12-04) **Escolhida a saída (X):** uma única voz sintética para tudo (falas roteirizadas pré-geradas por ela e falas da LLM na mesma voz). Sem a voz do dono e sem clonagem por ora; (Y) fica como possibilidade futura, pois as falas têm id estável e a voz fica atrás de uma porta. O ADR-0012 (premissa da voz do dono) será atualizado no ADR-0031.

**SUPOSIÇÃO (aguarda OK):** a estratégia em fases da seção 2; a função pura da seção 3; o kit de audição às cegas da seção 4; a preferência por vozes locais ser configurável (seção 6).

**EM ABERTO:** provedor e termos de uso de qualquer TTS externo; clonagem de voz (consentimento, termos); **timbre do personagem** (grave, cansado, deadpan?); sincronia da boca com a voz (ADR-0030).

## 1. Diagnóstico (fato do código)
`web/src/dev/index.html`, linhas 76 a 80, só faz `new SpeechSynthesisUtterance(texto)` com `lang = "pt-BR"`. Não escolhe voz, velocidade nem tom: o jogador ouve **a voz padrão do sistema**, que é o pior caso. O servidor dev não distingue o tom (`normal` e `passivo-agressivo`, ADR-0015) na fala.

## 2. Estratégia em fases (SUPOSIÇÃO)
| Fase | O que é | Ganhamos | Pagamos |
|---|---|---|---|
| **1** | Escolher a melhor voz **instalada** no navegador e ajustar velocidade e tom por tom do personagem | Sem custo, sem dependência nova, sem novo fluxo de dados além do que já existe | Depende do navegador do jogador; o resultado varia |
| **2** | **Audição às cegas** do mesmo texto em 3 fontes de voz (navegador, Piper local, um TTS de nuvem com a conta do próprio dono) | Decisão com o ouvido do dono, não pelo blog do fornecedor | Exige tempo de escuta; arquivos de teste ficam fora do Git |
| **3** (depende de X ou Y) | Pré-gerar as falas roteirizadas com a voz escolhida, em arquivos com id estável, trocáveis depois pela voz do dono; a voz do navegador fica para as falas da LLM | Sem envio em tempo de jogo, sem custo por turno, troca sem mexer em código | Cada fala nova precisa ser gerada ou gravada; **fora desta tarefa** |

## 3. Fase 1 em detalhe (SUPOSIÇÃO)
- **Função pura** `escolherVoz(vozes, config)`: recebe a lista de vozes (`nome`, `lang`, `local`) e devolve a voz escolhida ou `null`. Ordem: (1) idioma `pt-BR` exato; (2) nome que contenha um termo da lista de preferência (configurável, sem acento, minúsculas: por exemplo `natural`, `francisca`, `antonio`, `google português do brasil`); (3) a primeira `pt-BR`; (4) `null`. Nunca escolhe voz de outro idioma.
- **Tom por personagem:** tabela configurável de `rate` e `pitch` para `normal` e `passivo-agressivo`, validada (faixas: `rate` em [0,5; 2], `pitch` em [0; 2]; NaN, Infinity e fora de faixa são recusados). Valores iniciais são **provisórios**; o dono ajusta depois de ouvir.
- **Integração no servidor dev:** a lista de vozes chega assíncrona (`voiceschanged`); a página mostra qual voz foi escolhida (para depuração) e usa o tom da resposta (`tom` já vem do servidor).
- **Onde mora o código (SUPOSIÇÃO, decidir):** um módulo ES simples `web/src/dev/voz.js` servido pelo dev server como arquivo estático e testado direto pelo Vitest, **sem dependência nova**. Alternativa: `esbuild` como devDependency para compilar TS em memória (o spike mostrou que funciona, mas ele só existe em branches descartáveis). No Next.js o módulo vira TypeScript.

## 4. Fase 2: kit de audição às cegas (SUPOSIÇÃO)
Mesmas 5 falas para todas as fontes. **Texto original, nada de dados pessoais reais.**
1. `"É meio difícil entender o que está do outro lado da tela, você por acaso é macho, fêmea ou não binário? Lembrando que isso já era para estar estabelecido."` (decidida pelo dono, literal; ouvir também com tom `passivo-agressivo`)
2. `"Então você nasceu em 14 de maio de 1987. Trinta e nove anos de teimosia. Parabéns."`
3. `"Allooooooo? O que você quer?"` (direção dada pelo dono no ADR-0027)
4. `"Você trabalha para pagar o aluguel de um lugar onde só dorme para poder trabalhar. Eu sou um cachorro com rosto de gente, e a sua rotina ainda me parece a mais estranha da sala."`
5. `"Custou R$ 1.250,00, parcelado em 3 vezes, e você pagou às 18h30 de uma terça-feira."` (números, moeda e hora)

Procedimento: as fontes são embaralhadas e rotuladas A, B, C; o dono dá nota de 1 a 5 para **naturalidade** e para **adequação ao personagem**, sem saber qual é qual; só depois se revela. O resultado vira o **ADR-0031 (Voz do personagem)** com concessões, e é o que decide a Fase 3. Os arquivos de áudio de teste **não entram no Git** (repositório público; licença do áudio gerado ainda não conferida).

## 5. Testes planejados (Fase 1; escrever primeiro; fast-check com semente fixa e predicado com chaves)
1. `escolherVoz` com lista vazia devolve `null`.
2. Nunca devolve voz de outro idioma, mesmo com nome preferido.
3. Propriedade: o resultado, quando existe, está sempre na lista de entrada e é `pt-BR`.
4. Prioridade: voz com termo preferido vence uma `pt-BR` comum; entre duas preferidas, a de maior prioridade na lista; empate pela ordem de entrada (determinístico).
5. Comparação sem acento e sem diferença de maiúsculas (`"Antônio"` casa com `antonio`).
6. Fronteira: `rate` 0,5 e 2 passam; 0,49 e 2,01 são recusados; idem `pitch` 0 e 2.
7. O tom `passivo-agressivo` produz parâmetros diferentes do `normal` (comparação de valor).
8. A configuração vem de um objeto validado (ADR-0024); nada de número solto na página.
- Nada de teste que dependa de áudio de verdade; a escuta é do dono.

## 6. Privacidade e licença (DECIDIDO pelas regras do projeto; detalhes SUPOSIÇÃO)
- **Fase 1 não cria fluxo novo** além do que o navegador já faz, mas atenção: vozes "online" (por exemplo as "Natural" do Edge, as "Google" do Chrome) mandam o texto ao fornecedor do navegador. A fala do Dogman pode conter apelido ou data que o jogador disse. O texto de consentimento (ADR-0007, ADR-0012 item 6, hoje só cita o microfone) deve cobrir a **saída** de voz também.
- Chave de configuração `preferirVozLocal` (padrão **falso**, decidido pelo dono em 2026-12-04): vozes locais são mais privadas e geralmente piores.
- **Licença do áudio gerado:** antes de guardar qualquer arquivo gerado por TTS no repositório público, conferir os termos do fornecedor (uso comercial, redistribuição, crédito). Clonar voz só com consentimento da pessoa, por escrito.

## 7. Critério de pronto da Fase 1, em termos do que o dono vê
- No servidor dev, a mesma fala soa **melhor que hoje** no navegador dele, e a página mostra o nome da voz escolhida.
- A fala em `passivo-agressivo` soa diferente da `normal` (velocidade e tom).
- `npm test` e `npm run typecheck` verdes, saída real colada; mutantes plantados e mortos; nenhuma função nova com CC > 8.
- O dono responde: melhorou o bastante para seguir sem a Fase 2, ou quer ouvir as 3 fontes?

## 8. Mutantes planejados (mutação manual: plantar, ver falhar, restaurar, `md5` contra `git show HEAD:arquivo`, em cópia)
Aceitar voz de outro idioma; ignorar a lista de preferência; inverter a ordem de prioridade; remover a normalização de acento; aceitar `rate` fora da faixa; remover a validação de `NaN`; usar o mesmo `rate` para os dois tons; devolver a primeira voz da lista sem filtro. Relatar sobreviventes e se são equivalentes.

## 9. O que NÃO entra
Clonagem de voz; gravação da voz do dono; TTS de nuvem em produção; qualquer chave de API; pré-geração de falas (Fase 3); sincronia da boca com a voz; reconhecimento de voz (STT); Next.js; qualquer arquivo de áudio no Git; push.

## 10. Prompt para o Antigravity (Fase 1; enviar só depois do OK do dono)
```text
Você é o Antigravity no repositório seaman2030. Dono: Anderson. Idioma: português do Brasil. Leia AGENTS.md, CLAUDE.md, docs/HANDOFF.md (seções 13 e 14), docs/adr/0012, 0015 e 0017 e docs/tarefas/t0j-voz-tts.md INTEIRO.

TAREFA: T0j Fase 1 (somente a seleção de voz e o tom no servidor dev). BRANCH `ag/t0j-voz` a partir de `main`. Sem git push. Um commit por etapa, "T0j.x: ...", com Co-Authored-By.

A) Testes primeiro (vermelhos): os 8 testes da seção 5, em web/tests/.
B) Código mínimo: módulo ES web/src/dev/voz.js (sem dependência nova), configuração validada, função pura escolherVoz.
C) Integração: web/src/dev/index.html usa o módulo (servido como arquivo estático pelo dev server, com lista de arquivos permitidos; teste de rota que bloqueie ../ e %2e%2e), escolhe a voz depois do evento voiceschanged, mostra o nome da voz escolhida e aplica rate/pitch pelo tom que o servidor já devolve.
D) Mutação manual dos mutantes da seção 8 em cópia (git worktree add ../rev HEAD), md5 conferido. Relate sobreviventes e se são equivalentes.
E) Resultado com saída REAL de npm test, npm run typecheck e node tools/complexidade.cjs, e o que o dono deve ouvir.

REGRAS: nada de chave de API, arquivo de áudio nem fluxo novo de dados; não escreva além da Fase 1; todos os números em configuração validada (ADR-0024); sem função nova com CC > 8; fast-check com semente fixa e predicado com chaves. Se algo contradisser um ADR ou ficar ambíguo, PARE e pergunte.
```
