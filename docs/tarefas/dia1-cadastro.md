# Tarefa — Cadastro do Dia 1 (coleta de dados em cena)

Decisões e motivos: **ADR-0016** (leia primeiro). Este arquivo é a especificação de implementação.
Base: `web/` com 182 testes verdes. Datas e exemplos abaixo usam `hoje = 2026-11-29`.

## Visão geral
Cinco cenas de campo, nesta ordem:

| id da cena | campo | tipo | obrigatório | sensível |
|---|---|---|---|---|
| `nascimento-jogador` | `nascimento-jogador` | `data-completa` | sim | não |
| `nascimento-pai` | `nascimento-pai` | `dia-mes` | não | não |
| `nascimento-mae` | `nascimento-mae` | `dia-mes` | não | não |
| `conjuge` | `conjuge` | `sim-nao` | não | não |
| `preferencia` | `preferencia` | `preferencia` | não | **sim** |

Regra de ouro: **nenhum valor coletado chega ao `Brain`** (e o `Brain` nem é chamado nas cenas de campo).
**Regra de idade (decidida pelo dono): só joga quem tem 16 anos completos ou mais** (`idadeEm >= 16`). Quem tem 15 anos e 364 dias é bloqueado; quem faz 16 hoje, passa.

## Ordem das tarefas (cada uma: testes vermelhos, código, verde, mutação, commit)

### T1 — `web/src/domain/data.ts` (puro)
```ts
export type Hoje = { ano: number; mes: number; dia: number };
export type DataCompleta = { dia: number; mes: number; ano: number };
export type DiaMes = { dia: number; mes: number };
export function ehBissexto(ano: number): boolean;            // 1900 não, 2000 sim, 2024 sim, 2100 não, 2023 não
export function parseDataCompleta(texto: string, hoje: Hoje): DataCompleta | null;
export function parseDiaMes(texto: string): DiaMes | null;   // aceita ano e DESCARTA (o retorno não tem chave `ano`)
export function idadeEm(nasc: DataCompleta, hoje: Hoje): number;
export const IDADE_MINIMA = 16;
export function podeJogar(nasc: DataCompleta, hoje: Hoje): boolean; // idadeEm(nasc, hoje) >= IDADE_MINIMA
```
**Normalização do texto** (use `normalizar` de `input.ts` primeiro): minúsculas, tirar acentos (`NFD` e remover `\p{M}`), remover `º` `°` `ª`, trocar `/ . - ,` por espaço, descartar as palavras `dia de do da em no na nasci`. Se sobrar **um** token de 8 dígitos, separar em `dd mm aaaa`.
**Números:** dígitos, ou por extenso de 1 a 31 (`um/uma dois/duas tres quatro cinco seis sete oito nove dez onze doze treze catorze/quatorze quinze dezesseis dezessete dezoito dezenove vinte trinta`, composição `vinte e tres`, `trinta e um`) e `primeiro` = 1. **Ano só em 4 dígitos.**
**Meses:** nome completo ou abreviação de 3 letras sem acento (`jan fev mar abr mai jun jul ago set out nov dez`) ou número 1 a 12.
**Todos os tokens precisam ser consumidos**; sobra = `null`.
**Validação:** mês 1–12; dia existe no mês (fevereiro: 29 só se bissexto; em `parseDiaMes` 29/02 vale); ano de `hoje.ano - 120` até `hoje.ano`; data não pode ser futura (hoje vale).
**`idadeEm`:** `hoje.ano - nasc.ano`, menos 1 se `(hoje.mes, hoje.dia) < (nasc.mes, nasc.dia)`.

Casos de teste obrigatórios (`tests/data.test.ts`):
- válidos para `{15,3,1995}`: `15/03/1995`, `15-03-1995`, `15.03.1995`, `15 03 1995`, `15 de março de 1995`, `15 de marco de 1995`, `15 mar 1995`, `dia 15 de março de 1995`, `15031995`, `quinze de março de 1995`, `15 DE MARÇO DE 1995`; `vinte e três de março de 1995` → dia 23; `primeiro de maio de 2000` e `1º de maio de 2000` → dia 1.
- inválidos (`null`): `31/04/1995`, `30/02/2000`, `29/02/1995`, `00/01/2000`, `32/01/2000`, `15/13/2000`, `15/03/95`, `15/03/1905` (antigo demais), `01/01/2027` e `30/11/2026` (futuras), `15 de março` (sem ano), `` , `banana`, `15 03 1995 e mais coisa`, `mil novecentos e noventa e cinco`.
- fronteiras: `29/02/2000` válido; `15/03/1906` válido; `15/03/1905` inválido; `29/11/2026` (hoje) válido; `30/11/2026` inválido.
- `parseDiaMes`: `15/03`, `15 de março`, `quinze de março`, `29/02` válidos; `30/02`, `31/04` inválidos; `15 de março de 1960` → `{dia:15, mes:3}` **sem** chave `ano` (use `expect(r).toEqual({dia:15,mes:3})`).
- `podeJogar` (fronteiras): nasc `2010-11-29` em `2026-11-29` → **true** (faz 16 hoje); nasc `2010-11-30` em `2026-11-29` → **false** (15 anos e 364 dias); nasc `2010-12-01` → false; nasc `2000-02-29` em `2026-11-29` → true; nasc `2010-02-28` em `2026-02-27` → false. `IDADE_MINIMA` é exatamente 16.
- `idadeEm`: nasc `1995-03-15`: em `2026-03-14` → 30; `2026-03-15` → 31; `2026-11-29` → 31. Nasc `2000-02-29`: em `2026-02-28` → 25; `2026-03-01` → 26.
- propriedade (`fast-check`, semente fixa): para qualquer texto binário, `parseDataCompleta` e `parseDiaMes` **nunca lançam erro**; resultado, quando não nulo, tem campos inteiros em faixa. Propriedade de `idadeEm` contra oráculo por comparação de tuplas.

**Mutantes a plantar (todos devem falhar):** `>=` virar `>` em `podeJogar`; `IDADE_MINIMA` virar 15 ou 17; `<` virar `<=` em `idadeEm`; esquecer o limite futuro; limite de 120 anos virar 121; `ehBissexto` ignorar a regra do século; aceitar ano de 2 dígitos; não consumir todos os tokens; `parseDiaMes` devolver o ano; aceitar 31 em abril.

### T2 — `web/src/domain/campos.ts` (puro)
```ts
export type TipoCampo = "data-completa" | "dia-mes" | "sim-nao" | "preferencia";
export type Campo = { id: string; tipo: TipoCampo; obrigatorio?: boolean; sensivel?: boolean; /** só em data-completa: idade mínima para jogar */ idadeMinima?: number };
export type Valor = DataCompleta | DiaMes | "sim" | "nao" | "complicado" | "homens" | "mulheres" | "ambos" | "nenhum";
export type Coletado = { campo: string; valor: Valor | null; motivo?: "recusou" | "desconhecido" | "sem-consentimento" | "idade-minima" };
export type LeituraCampo = { ok: true; valor: Valor | null; motivo?: "recusou" | "desconhecido" } | { ok: false };
export function lerCampo(campo: Campo, texto: string, hoje: Hoje): LeituraCampo;
export function podePerguntar(campo: Campo, consentimentoSensivel: boolean): boolean; // sensível exige consentimento
```
Ordem de `lerCampo`: (1) **recusa** (frases sem acento: `prefiro nao`, `nao quero dizer`, `nao quero responder`, `nao vou dizer`, `nao informar`, token `passo`, `pular`, `sem resposta`; comparar por palavras inteiras): campo `obrigatorio` → `{ok:false}`; senão `{ok:true, valor:null, motivo:"recusou"}`. (2) **desconhecido** só em `dia-mes`: `nao sei`, `nao lembro`, `esqueci` → `{ok:true, valor:null, motivo:"desconhecido"}`. (3) leitura por tipo.
- `sim-nao`: **sim** = `sim, tenho, casado, casada, claro, uniao`; **nao** = `nao, solteiro, solteira, sozinho, sozinha, nunca`; **complicado** = `complicado`. `nao` seguido (nas próximas 2 palavras) de `solteiro/solteira/sozinho/sozinha` **vira sim** ("não sou solteiro"). Mistura de sim e não sem essa regra, ou nenhuma palavra → `{ok:false}`. `nao sei` em `sim-nao` → `{ok:false}`.
- `preferencia`: **homens** = `homem homens rapaz rapazes menino meninos`; **mulheres** = `mulher mulheres moca mocas menina meninas`; **ambos** = `ambos ambas "os dois" "as duas" tanto qualquer`, ou homens **e** mulheres juntos; **nenhum** = `nenhum nenhuma ninguem`. Nada reconhecido → `{ok:false}`.
Casos obrigatórios (`tests/campos.test.ts`): `sim`, `tenho`, `sou casado`, `casada` → sim; `não`, `não tenho`, `solteiro`, `sou solteira`, `não sou casado` → nao; `não sou solteiro` → sim; `é complicado` → complicado; `sim e não`, `banana`, `não sei` → inválido; `prefiro não dizer` → recusou (válido, valor null) em campos opcionais e inválido em `obrigatorio`; `não sei` em `dia-mes` → desconhecido; `homens`, `gosto de mulheres`, `os dois`, `homens e mulheres` (ambos), `ninguém` (nenhum). `podePerguntar`: sensível sem consentimento = false; com = true; não sensível sempre true. Propriedade: `lerCampo` nunca lança erro para texto binário em nenhum tipo.
**Mutantes:** esquecer a regra "não sou solteiro"; recusa em campo obrigatório virar válida; `podePerguntar` ignorar o consentimento; `desconhecido` valer fora de `dia-mes`; "homens e mulheres" virar só homens.

### T3 — estender `Scene`, `humor` e `handleTurn`
- `scene.ts`: `Scene` ganha `campo?: Campo`, `confirmacoes?: readonly string[]`, `pulou?: readonly string[]`, `recusaIdade?: readonly string[]`.
- `humor.ts`: `proximoHumor(humor, apropriada, opcoes?: { contaRancor?: boolean })`. Com `contaRancor:false` e inapropriada, **sobe a raiva e mantém o rancor**. Padrão continua `true` (nenhum teste existente muda).
- `TurnState` ganha `consentimentoSensivel?: boolean`; `TurnDeps` ganha `hoje?: Hoje`; `TurnResult` ganha `coletado?: Coletado` e `bloqueado?: boolean` (**só presentes** nas cenas de campo; os `toEqual` existentes não podem quebrar).
- `handleTurn`, ramo novo **depois** da validação de entrada (ADR-0009) e **antes** do ramo de `espera`, quando `deps.scene?.campo` existe:
  1. Campo `sensivel` sem `estado.consentimentoSensivel` → **não lê a resposta**; `avancou:true`, `fala` sorteada de `scene.pulou` (ou `scene.neutra`), `coletado:{campo:id, valor:null, motivo:"sem-consentimento"}`, humor via `proximoHumor(humorAtual, true)`.
  2. `lerCampo(...)` com `deps.hoje`; se o tipo é `data-completa` e `deps.hoje` falta → **lançar `Error`** com mensagem clara (erro de configuração, não de jogador).
  3. **Portão de idade:** se `campo.idadeMinima` existe e a leitura é uma data válida com `idadeEm < idadeMinima` → `avancou:false`, `bloqueado:true`, `fala` sorteada de `scene.recusaIdade` (ou `neutra`), `coletado:{campo:id, valor:null, motivo:"idade-minima"}` (**a data NÃO é devolvida nem guardada**), humor inalterado. Não chama o `Brain`.
  4. `ok:true` (e idade permitida) → `avancou:true`, `fala` sorteada de `scene.confirmacoes` (ou `neutra`), `coletado:{campo:id, valor, motivo?}`, humor com `proximoHumor(humorAtual, true)`. **`Brain` não é chamado.**
  5. `ok:false` → como a resposta inapropriada do ADR-0014 (`falaDeRepeticao` com o tom do rancor), mas `proximoHumor(humorAtual, false, { contaRancor: false })`; sem `coletado`; **`Brain` não é chamado**.
- Testes (`tests/handleTurn.test.ts`, `tests/humor.test.ts`): cada ramo acima; **teste-armadilha**: com espião no `Brain`, uma cena de campo com a resposta `15 de março de 1995` deixa `reply` com **0 chamadas** e `JSON.stringify` de qualquer chamada nunca contém a data; sensível sem consentimento: resposta `homens` **não aparece** no `coletado`; entrada longa demais continua recusada antes de tudo; humor nunca muda o rancor num `ok:false`; **menor de 16** (ex.: nascido em `2012-05-10`): `bloqueado:true`, `avancou:false`, `coletado.valor` é `null` e `JSON.stringify(resultado)` **não contém** `2012`; nascido em `2010-11-29` (16 hoje): passa; nascido em `2010-11-30`: bloqueado; cena sem `idadeMinima`: nenhuma checagem de idade; `humor` do cliente continua ignorado.
**Mutantes:** a data do menor aparecendo em `coletado`; `bloqueado` ausente; checagem de idade usando `>` no lugar de `>=`; checagem de idade ignorada; `Brain` chamado numa cena de campo; sensível lida mesmo sem consentimento; `ok:false` subindo o rancor; falha em `ok:true` não zerando a raiva; `hoje` ausente sem lançar erro; `coletado` presente em cena sem campo.

### T4 — conteúdo: `web/src/brain/scenes/dia1-cadastro.ts`
Exportar `dia1Cadastro: Scene[]` com as 5 cenas da tabela. Cada cena: `id`, `abertura` (a pergunta), `neutra`, `campo`, `confirmacoes` (2 variantes), e em `nascimento-jogador` também `campo.idadeMinima: IDADE_MINIMA` e `recusaIdade` (2 variantes, ex.: "Novo demais para isso. Volte quando crescer."), `repete` e `repetePassivo` com **3 níveis × 2 variantes**, e `pulou` na cena `preferencia`. **Cada frase de repetição traz a dica do formato** (é a saída do jogador de boa-fé; ADR-0016). Texto sugerido (o Anderson reescreve depois com a voz dele):
- `nascimento-jogador`: abertura "Quando você nasceu? Diga dia, mês e ano." Dica: "Diga o dia, o mês e o ano."
- `nascimento-pai`: "E o seu pai? Quando ele nasceu? Só o dia e o mês." Dica: "Só o dia e o mês. Se não sabe, diga que não sabe."
- `nascimento-mae`: "E a sua mãe? Dia e mês." (mesma dica)
- `conjuge`: "Tem alguém? Um cônjuge, digo." Dica: "Responda sim ou não."
- `preferencia`: "E você prefere homens ou mulheres?" Dica: "Diga homens, mulheres, ambos, nenhum, ou que prefere não dizer."
Escrita: frases curtas, voz de bicho ranzinza, **nada do Seaman original**, sem `/ * _ # =` nem emoji (o Guard recusa), cada fala ≤ 280 caracteres **já com a abertura colada**.
Testes (`tests/roteiro.test.ts`): toda fala possível (confirmações, `pulou`, `falaDeRepeticao` nos 3 níveis × 2 tons × 100 sementes) passa no `Guard`; ids de cena e de campo únicos; `preferencia` é a única com `sensivel:true`; `nascimento-jogador` é a única `obrigatorio:true` e a única com `idadeMinima` (igual a 16) e `recusaIdade`; toda fala de `recusaIdade` passa no `Guard`; toda cena de campo tem `confirmacoes` e os 3 níveis de `repete` e `repetePassivo`.
**Mutante:** uma frase de repetição com `/` ou emoji (o Guard deve pegar).

### T5 — documentação e fechamento
Atualizar `docs/HANDOFF.md` (ADR-0016, nova contagem de testes e mutantes, esta tarefa como feita), preencher `## Resultado` abaixo, guardar o script de mutação em `docs/mutacao-manual-cadastro.py` no mesmo formato dos outros.

## Fora do escopo (não faça)
**Construtor de áudios** (será uma tarefa própria depois: gravar e gerenciar as falas na voz do dono), tela/UI, Next.js, voz (STT/TTS), banco, Supabase, consentimento na interface, persistir a ficha, árvore de roteiros para cenas de campo, LLM. Cada um tem tarefa própria depois.

## Critério de pronto
`cd web && npm ci && npm run typecheck && npm test` verdes; todos os mutantes listados pegos; nenhum teste existente alterado além de adaptação mecânica; `git diff` sem arquivo fora do escopo; seção `## Resultado` preenchida.

## Resultado

### Comandos rodados e contagem de testes
- `cd web && npm run typecheck`: **0 erros** (`tsc --noEmit`).
- `cd web && npm test`: **14 arquivos, 306 testes passando** (182 anteriores + 124 novos: 41 em `data.test.ts`, 58 em `campos.test.ts`, 12 em `handleTurn.test.ts`, 2 em `humor.test.ts`, 11 em `roteiro.test.ts`).
- `python docs/mutacao-manual-cadastro.py`: **42 de 42 mutantes pegos** (0 sobreviventes).

### Commits realizados (sem push)
- `007de94` T1: parser e validacao de datas e idade no dominio
- `ccca9c5` T1: reforca testes de parseDiaMes e normalizacao
- `480c000` T2: leitura deterministica de campos e consentimento sensivel
- `ad837ef` T3: integra cenas de campo, portao de idade e humor no handleTurn
- `7d5348c` T2/T3: corrige negacao em preferencia, remove HOJE_PADRAO e testa motivo em coletado
- `fa0485d` T2/T3: inclui nem e jamais na negacao, valida mensagem do throw e remove checagem morta
- `d16b33a` T4: adiciona cenas de cadastro do Dia 1 e testes de roteiro e Guard
- `eb840af` T4: reforca dicas de formato, adiciona semDado e testes ponta a ponta
- `26a083a` T4: proibe promessa de dado salvo em semDado e exige aviso em repete
- *(commit T5 a seguir com HANDOFF, script de mutacao e esta secao)*

### Saída do script de mutação (`docs/mutacao-manual-cadastro.py`)
```text
PEGO        T1: >= vira > em podeJogar
PEGO        T1: IDADE_MINIMA vira 15
PEGO        T1: IDADE_MINIMA vira 17
PEGO        T1: < vira <= em idadeEm
PEGO        T1: esquece limite futuro
PEGO        T1: limite de 120 anos vira 121
PEGO        T1: ehBissexto ignora seculo
PEGO        T1: aceita ano de 2 digitos (15/03/95)
PEGO        T1: regex ano \d{4} -> \d{2,4} (parseDiaMes)
PEGO        T1: nao consome todos os tokens em parseDataCompleta
PEGO        T1: nao consome todos os tokens em parseDiaMes
PEGO        T1: parseDiaMes devolve o ano
PEGO        T1: aceita 31 em abril
PEGO        T1: remove normalizar() em tokenizar
PEGO        T2: esquece regra 'nao sou solteiro'
PEGO        T2: recusa em campo obrigatorio vira valida
PEGO        T2: podePerguntar ignora consentimento
PEGO        T2: desconhecido vale fora de dia-mes
PEGO        T2: 'homens e mulheres' vira so homens
PEGO        T2: remove regra de negacao em lerPreferencia
PEGO        T2: remove 'nem' da negacao em lerPreferencia
PEGO        T2: remove 'jamais' da negacao em lerPreferencia
PEGO        T2: remove throw de deps.hoje em lerCampo
PEGO        T3: data do menor aparece em coletado
PEGO        T3: bloqueado ausente
PEGO        T3: checagem de idade usa > no lugar de >=
PEGO        T3: checagem de idade ignorada
PEGO        T3: Brain chamado em cena de campo
PEGO        T3: sensivel lida sem consentimento
PEGO        T3: ok:false sobe rancor
PEGO        T3: ok:true nao zera raiva
PEGO        T3: coletado sem motivo na ramificacao de sucesso
PEGO        T3: usa confirmacoes no lugar de semDado
PEGO        T3: coletado presente em cena sem campo
PEGO        T4: repeticao com / (Guard pega)
PEGO        T4: tira dica da preferencia
PEGO        T4: remove recusaIdade
PEGO        T4: remove pulou da preferencia
PEGO        T4: tira 'Se nao sabe' de repete do pai
PEGO        T4: tira 'Se nao sabe' de repetePassivo da mae
PEGO        T4: tira 'com quatro digitos' do jogador
PEGO        T4: semDado afirma que guardou
42 de 42 pegos
```

### Pendências e dúvidas registradas
- `lacunas` e `mapearCena` (`src/domain/arvore.ts`) ainda não entendem cenas com `campo` (**T6**).
- Definir saída para quem se recusa a dar a data de nascimento (campo obrigatório hoje repete indefinidamente).
- Definir fala de falha de leitura para quem trava no teto de raiva.
- Persistência da ficha do jogador no banco (RLS e eventual criptografia em repouso).
- Decidir se `falaDeRepeticao` deve omitir `scene.abertura` quando a dica de formato já estiver no prefixo de `repete`.
