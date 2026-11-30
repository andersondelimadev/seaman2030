# Fatia 0 — Esqueleto andante (PLANO, sem código)

Status: **aguardando aprovação do revisor**. Nenhum código será escrito antes disso.

## Objetivo
Uma pessoa entra com Google, aceita o consentimento, escolhe um apelido, vê a imagem do estágio inicial e conversa com o bicho em frases curtas (até 10 palavras, limite rígido). **Sem provedor de LLM por ora**: as respostas vêm do roteiro do Dia 1 de jogo (`ScriptedBrain`). A interface `Brain` já existe e é exercitada com um provedor de LLM falso nos testes.

## Critério de sucesso (VOCÊ ESCREVE, em termos de como o jogador se sente)
Exemplo para você editar:
> "Em 5 minutos de conversa, eu sinto que estou falando com um personagem rabugento e curioso, não com um formulário."

Seu critério: `[ESCREVA AQUI]`

Atenção: sem LLM, este critério avalia **o roteiro do Dia 1 de jogo**. O tom da LLM continua sem teste.

## Decisões já fechadas que valem para esta fatia
- Web em `web/` neste repositório (ADR-0001).
- Entrada rígida de 10 palavras / 120 caracteres (ADR-0009).
- Teto técnico aprovado (ADR-0006): 200 turnos por dia, resposta da LLM de cerca de 300 tokens, 15 s de tempo máximo. Só entra em código quando houver `LlmBrain` real.
- Personagem original: cão vira-lata caramelo com rosto humano (ADR-0008). Imagens dos 4 estágios já criadas em `web/public/stages/` (SVG e PNG).

## Dentro da Fatia 0
1. Projeto Next.js (TypeScript estrito) em `web/`, com lint e CI (typecheck, lint, testes).
2. Login Google via Supabase Auth (ADR-0004).
3. Tela de consentimento obrigatória, com versão e data gravadas (ADR-0007).
4. Tela de apelido (separado do nome Google).
5. Tela de chat com a imagem do estágio inicial (`ovo`).
6. Rota de servidor do chat, que chama o `Brain`. Hoje responde pelo `ScriptedBrain`. O `LlmBrain` existe só como interface, com um provedor falso nos testes. Quando houver chave, ela fica só no servidor.
7. Roteiro do Dia 1 de jogo como dado, mais falas de reserva para falha, timeout ou 429 simulados.
8. Limite de entrada de 10 palavras, validado no servidor, com contador na tela (ADR-0009).
9. Tabela `profiles` com RLS (ADR-0005).
10. Regra de dependência já ativa: `domain/` não pode importar `infra/`.

## Fora da Fatia 0 (de propósito)
LLM real, prompt de persona em uso, caderninho de fatos, os 22 dias de jogo completos, limites de custo em código, deploy público, push, pagamento.

## Plano em fatias (atualizado com ADR-0021 a 0023)
1. **Fatia 0a — Conversa do Dia 2 de jogo com um Dogman fixo:** miolo puro (`domain/`, `brain/`, `chat/`), cadastro do Dia 2 de jogo, signos, famosos e protótipo local descartável (ADR-0016 a 0020) — **em curso / miolo pronto**.
2. **Fatia 0b — Módulo de vida:** 4 necessidades (luz, gramado, água, comida), 3 níveis de aviso + crítico, tick de 1 minuto, prioridade de tom e morte justa após `N` avisos presenciais (ADR-0023).
3. **Fatia 0c — Colônia e reprodução:** múltiplos Dogman, no máximo 1 interlocutor, reprodução a partir do Dia 3 de jogo (inicial, ajustável) com duas mortes por ciclo, gestação de 24 h reais, sucessão e extinção (ADR-0022).
4. **Fatia 0d — Laboratório e Dia 1 de jogo:** máquina de estados pura da criação (gramado/umidade discretos, ovo, salamandra, nascimento dos Dogman, ADR-0021).
5. **Fatia 0e — Tailson assistente e mistério:** menu inicial (boas-vindas/agradecimento), dicas por tabela conforme o estado e tabela de pistas de mistério por dia (ADR-0021).
6. **Fatia 0f — Persistência e autenticação:** Next.js, login Google, consentimento com versão/data, porta `Repositorio` com versão otimista, bloqueio de menor só por sinal e adaptador Supabase com RLS (ADR-0004, ADR-0005, ADR-0023).
7. **Fatia 0g — Configuração única e painel de debug (ADR-0024):** `domain/config.ts` (`ConfigJogo`, `validarConfig`, `aplicarConfig`) e rotas dev (`GET /debug/estado`, `POST /debug/config`, `POST /debug/relogio`) atrás de flag explícita. Critério de pronto: `validarConfig` e `aplicarConfig` testados por propriedade (`fast-check`); rotas de debug desligadas sem flag (respondem `404`); relógio injetável nos testes.

## Estrutura prevista
```
web/
  src/domain/     motor puro, sem rede nem banco (quase vazio na Fatia 0)
  src/brain/      interface Brain, ScriptedBrain, LlmBrain (só interface)
  src/infra/      clientes Supabase e (futuro) LLM
  src/app/        rotas e telas do Next.js
  public/stages/  ovo, larval, juvenil, quase-adulto (SVG e PNG)
  tests/
docs/adr/         os ADRs
```

## Testes obrigatórios (com saída real colada no PR)
1. **RLS:** o jogador A não lê o perfil do jogador B.
2. **Consentimento:** sem consentimento aceito, a rota do chat responde 403.
3. **Privacidade do payload:** com a LLM simulada, o que sai não contém e-mail nem nome Google.
4. **Reserva:** se o provedor simulado responde 429 ou estoura o tempo, o jogador recebe uma fala roteirizada.
5. **Dependência:** `domain/` não importa `infra/`.
6. **Entrada curta:** uma mensagem com mais de 10 palavras é recusada **antes** de chegar ao `Brain`, e o passo não avança.

## Riscos (meus, antes de você perguntar)
- **A hipótese central do projeto fica sem teste:** tom da LLM e memória só podem ser validados quando houver provedor.
- **Setup do OAuth do Google** costuma tomar mais tempo que o esperado.
- **Termos de dados do plano gratuito** (quando houver provedor) podem permitir uso das conversas pelo provedor.
- **Escopo:** login, consentimento e chat juntos já é muito para uma "fatia 0". Se estourar, corto apelido e consentimento para a Fatia 0b.
- **Limite de 10 palavras** em perguntas pesadas pode soar seco. Mitigação: `maxWords` por passo.
- **Arte do MVP** foi feita em SVG simples. Serve para validar a interface; vale trocar por ilustração profissional antes de divulgar.
- **Nome do projeto:** "Seaman" é marca registrada. Definir um nome de trabalho antes de qualquer divulgação.
- **Git no clone:** commit, pull e merge deixam arquivos `.lock` na pasta `.git` enquanto a exclusão de arquivos não for liberada para a sessão.

## Perguntas de compreensão (você precisa responder em voz alta)
1. Por que o e-mail não vai para a LLM, e como o teste 3 prova isso?
2. O que a RLS impede que a tela de consentimento sozinha não impediria?
3. Por que a mensagem com mais de 10 palavras é recusada antes do `Brain`, e o que isso economiza?

## Pendências que bloqueiam o início
1. Escrever o critério de sucesso acima.
2. Aprovar este plano.
