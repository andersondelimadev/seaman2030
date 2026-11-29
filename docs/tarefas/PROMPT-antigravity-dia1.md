# Prompt para colar no Antigravity (tarefa: cadastro do Dia 1)

```
Você é o agente de código do projeto seaman2030 (repositório já aberto). Claude é o planejador e revisor; Anderson é o dono do produto. Você só implementa.

PASSO 0 — antes de escrever qualquer código, leia nesta ordem:
1. AGENTS.md
2. CLAUDE.md
3. docs/HANDOFF.md
4. docs/adr/0016-coleta-de-dados-pessoais-em-cena.md
5. docs/tarefas/dia1-cadastro.md  (a especificação; é a sua fonte de verdade)

Depois responda, SEM codar ainda, em no máximo 10 linhas: (a) o que você entendeu que precisa construir, (b) a ordem das tarefas, (c) as regras duras que não pode quebrar, (d) qualquer dúvida ou contradição que encontrar. Espere o "pode seguir" do Anderson.

O QUE PRECISA SER CONSTRUÍDO
Cinco cenas de cadastro no Dia 1 (nascimento do jogador, do pai, da mãe; se tem cônjuge; preferência), com leitores determinísticos, validação real de datas e ligação ao handleTurn. Detalhes, assinaturas e casos de teste exatos estão em docs/tarefas/dia1-cadastro.md (T1 a T5).

REGRA DE IDADE (decidida pelo dono): só joga quem tem 16 anos completos ou mais (idade >= 16). Fez 16 hoje: passa. 15 anos e 364 dias: bloqueado. Quem for menor NÃO tem a data guardada nem devolvida; o turno volta com bloqueado:true e uma fala própria do bicho.

REGRAS DURAS
- Testes primeiro (vermelho), depois o código (verde), depois o teste de mutação manual: plante cada bug listado, um por vez, e confirme que algum teste falha; restaure o código. Mutante que sobrevive = falta teste.
- Rode de verdade e cole a saída: cd web && npm ci && npm run typecheck && npm test
- Nenhum valor coletado chega ao Brain, e o Brain nem é chamado nas cenas de campo.
- domain/ não importa brain/, chat/ nem infra/. Nada de Date dentro de domain/ (o relógio entra por parâmetro: hoje).
- Entrada do jogador: no máximo 10 palavras/120 caracteres, validada antes de tudo.
- Toda fala do bicho passa no Guard (sem / * _ # = nem emoji; até 280 caracteres).
- Não altere testes existentes além de adaptação mecânica. Não faça nada fora do escopo (sem UI, sem voz, sem banco, sem construtor de áudios).
- Se a especificação for ambígua ou contradisser um ADR, PARE e pergunte ao Anderson. Não decida sozinho.

ENTREGA
Um commit por tarefa (T1 a T5), em português. NÃO faça push. No fim, escreva a seção "## Resultado" no final de docs/tarefas/dia1-cadastro.md com: comandos rodados, contagem de testes, mutantes pegos e sobreviventes, e dúvidas. Avise o Anderson para chamar o Claude para revisar.
```
