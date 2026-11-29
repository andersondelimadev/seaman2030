# ADR-0011 — Fatia 0, passo 1: miolo puro e testável antes de login e banco

Status: **Aceito** (plano da Fatia 0 aprovado pelo revisor em 2026-11-28, "por ora")

## Contexto
A Fatia 0 inclui login Google, consentimento, RLS e chat. Login e banco dependem de contas externas (Google Cloud, Supabase) que só o dono do projeto pode criar. O miolo do jogo (limite de entrada, leitura da resposta, escolha de fala, `Brain` com reserva, privacidade do payload) não depende de nada externo.

## Decisão
Construir primeiro o **miolo puro** em `web/src/` (`domain/`, `brain/`, `chat/`), em TypeScript estrito, com testes automáticos. Login, consentimento e RLS entram no passo 2, quando as contas existirem.

Pacotes instalados agora: só TypeScript e Vitest. **Next.js, React e Supabase ainda não** (ver concessões).

## Concessões (o que ganhamos e o que pagamos)
| Escolha | Ganhamos | Pagamos |
|---|---|---|
| Miolo antes da interface | Testa as regras mais importantes sem rede nem conta; erros aparecem cedo e baratos | Ainda não há nada para "ver" no navegador |
| Só instalar o que se usa (YAGNI) | `package.json` mínimo, instalação rápida, nada não verificado | O passo 2 precisa adicionar Next/React/Supabase e configurar |
| Sorteio com semente | Conversas reproduzíveis em teste | Um parâmetro a mais para passar adiante |
| Leitura da resposta por palavras inteiras | Corrige o bug do protótipo ("descansado" lido como negativo) | Entende pouco: o resto vira `vago` até haver LLM |
| `FallbackBrain` como decorador | A LLM pode falhar sem quebrar o jogo; trocar o provedor não muda o motor | Uma camada a mais para entender |

## Testes (rodados: 44 testes, mais de 17 mil casos gerados)
Cobrem os testes 3 a 6 do plano: privacidade do payload, reserva em 429/timeout, `domain/` sem importar `infra/` e mensagem com mais de 10 palavras recusada antes do `Brain`. Também cobrem a leitura da resposta e o sorteio.
Os testes 1 (RLS) e 2 (403 sem consentimento) ficam para o passo 2, pois precisam do Supabase.

### Bateria extra (pedida pelo revisor antes das concessões)
- **Testes de propriedade** (`fast-check`, semente fixa, 1000 casos cada): o computador gera entradas aleatórias e confere regras que sempre valem (ex.: "uma mensagem passa se e só se tem até 10 palavras e 120 caracteres").
- **Simulação de 1000 turnos** de conversa pelo `handleTurn` + `ScriptedBrain`.
- **Teste de peso do sorteio:** 20 mil sorteios, proporção 3:1 dá cerca de 75%.
- **Teste de mutação manual:** 11 bugs plantados um a um; os testes precisam falhar em cada um. Resultado final: **11 de 11 pegos**.

### O que a bateria achou
1. **Bug real de privacidade:** o payload deixava passar o e-mail e o nome do Google quando o próprio jogador os digitava na mensagem. Corrigido: `buildLlmPayload` troca por `[removido]` (sem diferenciar maiúsculas) na mensagem e no apelido, e descarta fatos que vazem.
2. **Teste furado nosso:** o teste de dependência (`domain/` sem `infra/`) passava mesmo com uma violação plantada (a regex só via `import x from "y"`). Corrigido para cobrir `import "y"`, `import("y")` e `require("y")`.
3. **Fronteira sem teste:** o limite de caracteres no valor exato (120 passa, 121 não) sobreviveu à mutação. Foram adicionados testes de fronteira.
4. **Erro de autoria:** escrever `(s) => expect(...)` sem chaves faz o `fast-check` acusar falha em tudo. Usar sempre bloco com chaves.

Regra daqui em diante: todo teste de proteção só vale depois de ser validado quebrando a proteção.

### Limites conhecidos (honestidade)
- A leitura por palavras entende pouco: "não me importo" lê como `discorda`. É esperado sem LLM.
- A mutação foi manual (11 casos), não uma ferramenta automática. Um passo futuro é usar Stryker.
- Os testes usam LLM falsa; o comportamento de uma LLM real continua sem teste.

## Pendências
- Passo 2: Next.js, login Google, consentimento, apelido, tabela `profiles`, RLS, testes 1 e 2. Exige que o Anderson crie o projeto Supabase e o OAuth do Google.
- Teto de falas `imprevisivel` por dia ainda não implementado (ADR-0010).
- O critério de sucesso da Fatia 0 segue sem texto do Anderson.
