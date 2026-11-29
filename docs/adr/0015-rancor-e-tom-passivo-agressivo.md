# ADR-0015 — Rancor guardado e tom passivo-agressivo (e a árvore de roteiros)

- **Status:** Aceito (2026-11-29)
- **Decidido por:** dono do produto ("a raiva fica guardada no histórico, mas dá ao personagem respostas mais passivo-agressivas; isso também entra na árvore de roteiros")

## Contexto
No ADR-0014 a **raiva** (0 a 3) zera quando o jogador acerta. O dono quer que o bicho **guarde rancor**: o histórico de más respostas muda o *jeito* de falar, não só a irritação do momento. Ele não sabia se isso seria "casos de switch" ou "contadores".

## Decisão
1. **Dois contadores, papéis diferentes** (ambos no servidor):
   - `raiva` (0 a 3): irritação *do momento*; sobe a cada resposta ruim seguida e zera ao acertar (ADR-0014).
   - `rancor` (0 a 9, `MAX_RANCOR`): memória; sobe 1 a **cada** resposta inapropriada e **não zera ao acertar**.
2. **O contador vira tom por uma tabela, não por `switch`:** `tomDoBicho(rancor)` devolve `"normal"` (rancor 0 a 2) ou `"passivo-agressivo"` (3 ou mais). O limiar é uma constante (`LIMIAR_PASSIVO = 3`).
3. **A cena carrega o tom como dado:** cada fala pode ter `tom` (padrão `"normal"`). O motor escolhe só as falas do tom atual; se a cena não tem fala daquele tom para aquela leitura, **cai nas normais**. As repetições têm lista própria `repetePassivo`, com a mesma forma de `repete`.
4. O `Brain` recebe `rancor` (um número, nada pessoal) junto do envelope, para a `LlmBrain` futura poder usar como instrução de tom.
5. **Árvore de roteiros (primeira versão):** `mapearCena(cena)` enumera, para cada tom e cada leitura, o que acontece (avança com estas falas, ou repete no nível 1, 2 ou 3 com estas frases). `lacunas(cena)` lista buracos (ex.: leitura apropriada sem reação, nível de raiva sem frase). `renderizarArvore(cena)` gera texto para revisão. A árvore e o motor usam **as mesmas funções de seleção**, então não podem divergir; há teste que confere isso.

## Alternativas descartadas
- **`switch`/`if` por tom dentro do motor:** cada tom novo mexe no código e os testes se multiplicam. Com a tabela, um tom novo é uma entrada de dado.
- **Um contador só (a raiva persistir):** mistura "irritado agora" com "ressentido há dias"; o bicho nunca se acalmaria de verdade ou nunca perdoaria.
- **Rancor decidido pela LLM:** a LLM só fala (ADR-0002).

## Concessões
| Ganhamos | Pagamos |
|---|---|
| Tom novo = dado novo na cena; o motor não muda | Autor precisa escrever mais falas (um conjunto por tom) |
| Dois contadores simples e testáveis (propriedade: rancor nunca desce, nunca passa de 9) | Um estado a mais para persistir e migrar |
| A árvore usa o mesmo código do motor: não diverge | A árvore cresce rápido: tons × leituras × níveis |
| Fallback para o tom normal: cena antiga continua funcionando | Um tom sem falas fica silenciosamente "normal" (por isso `lacunas`) |

## Consequências
- Rancor sem perdão: depois de errar bastante, o bicho fica passivo-agressivo para sempre. **Isso é intencional por ora**, mas cansa; a evolução natural é um perdão (ver Pendências).
- `humor` agora é `{ raiva, rancor }`; o servidor que guardar só `raiva` deve migrar (ausente = 0).

## Pendências
- **Perdão:** rancor desce 1 ao fim de cada dia/cena concluída. Depende do modelo de dias (Fatia 1).
- Mais tons (ex.: "frio", "magoado") e limiares por cena.
- **No teto (raiva 3, rancor 9) o jogador trava, por decisão do dono (2026-11-29):** o roteiro futuro terá partes para quem força o sistema. Pendente: uma **saída para o jogador de boa-fé** que o leitor leu errado (ex.: o bicho diz o que espera, ou aceita uma palavra-chave de saída), senão o travamento é definitivo.
- Persistir `humor.rancor` no banco (passo 2).
- Árvore de **várias cenas** (dias): conectar as cenas e achar finais; esta versão é por cena.
