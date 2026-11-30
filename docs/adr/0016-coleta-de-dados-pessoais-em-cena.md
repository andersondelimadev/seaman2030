# ADR-0016 — Coleta de dados pessoais em cena (cadastro do Dia 1 de jogo)

- **Status:** Aceito com pendências (2026-11-29)
- **Decidido por:** dono do produto (pediu coletar: nascimento do jogador, nascimento do pai, nascimento da mãe, se tem cônjuge, se prefere homens ou mulheres). Os padrões de privacidade abaixo são **escolhas minhas, reversíveis**.

## Contexto
O bicho vai perguntar dados simples sobre o jogador, como o original. Até aqui as cenas julgavam uma *opinião* (`espera` = leituras apropriadas). Aqui é diferente: é preciso **entender um dado** (data, sim/não, preferência) e **guardá-lo**. Parte é pessoal e sensível: datas de terceiros (pais) e orientação (dado sensível pela LGPD; isto não é parecer jurídico).

## Decisão
1. **Cena de campo:** a cena pode ter `campo` (`data-completa`, `dia-mes`, `sim-nao`, `preferencia`). A resposta é entendida por **leitor determinístico** (sem LLM). Entendeu: o passo avança, o valor sai em `coletado` e o `Brain` **não é chamado**. Não entendeu: o bicho repete a pergunta com uma dica do formato, a raiva sobe, **o rancor não** (falha de leitura, principalmente por voz, não é má vontade).
2. **Minimização:** do pai e da mãe guardamos só **dia e mês**; se o jogador disser o ano, o leitor o descarta. Do jogador, a data **completa**, porque dá a idade (portão de idade do ADR-0007).
3. **Os valores nunca vão para a LLM.** Ficam na ficha no servidor, fora do envelope `{apelido, mensagem, fatos}`. Transformar um dado em fato para o bicho citar (ex.: "faz aniversário em março") exige decisão própria depois.
4. **Orientação é campo sensível:** só é perguntado com **consentimento específico**; sem ele a cena é pulada e a resposta nem é lida. As opções são `homens`, `mulheres`, `ambos`, `nenhum` e **recusar vale**. Duas opções só excluiriam gente, e o jogo não precisa dessa exclusão.
5. **Recusa:** nos campos não obrigatórios, "prefiro não dizer" é resposta válida (valor vazio, motivo `recusou`). Nos pais, "não sei" também (`desconhecido`). Na data do jogador, **recusar não vale** (precisa para a idade).
6. **Voz:** o leitor aceita dígitos e meses por nome ("15 de março de 1995", "15/03/1995"), dia por extenso ("vinte e três", "primeiro") e rejeita ano por extenso. A dica de repetição ensina o formato.
7. **Portão de idade: 16 anos completos** (ADR-0007). Se a idade calculada for menor que 16, a data **não é guardada**, o bicho recusa com fala própria e o turno volta marcado `bloqueado`: quem chama deve encerrar o jogo.
8. Datas são validadas de verdade: dia que existe no mês, ano bissexto (29/02), não futura, no máximo 120 anos atrás. O relógio entra por parâmetro (`hoje`), nunca por `Date` dentro do domínio.

## Alternativas descartadas
- **LLM interpreta as respostas:** custo, não determinismo e os dados sairiam para terceiro.
- **Pedir o ano dos pais:** dado a mais sem uso.
- **Pergunta binária (homens ou mulheres):** exclui e não ajuda o jogo.
- **Rancor por data mal lida:** punir o jogador pelo erro do reconhecimento de voz.

## Concessões
| Ganhamos | Pagamos |
|---|---|
| Parser determinístico, testável e sem custo de LLM | Cobre só formatos previstos; ano por extenso falha, o jogador repete |
| Minimização: dia e mês dos pais, sem ano | Não dá para calcular a idade dos pais |
| Campo sensível só com consentimento; sem ele nem é lido | Mais um consentimento para pedir e guardar |
| Falha de leitura não gera rancor | O bicho "perdoa" o que talvez fosse má vontade real |
| Dica do formato na repetição: saída para o jogador de boa-fé | Menos "ranzinza" nessas cenas |
| Portão de 16 anos pela data dita, sem guardar a data do menor | Quem mente a data passa; é declaração, não verificação |

## Consequências
- Nasce uma **ficha** do jogador (dados coletados), separada do envelope e do caderninho de fatos (ADR-0003).
- A ficha é dado pessoal de **terceiros** (pais): precisa entrar na exclusão de conta do ADR-0007.
- A árvore de roteiros ainda não cobre cenas de campo.

## Pendências
- **Portão de idade** é autodeclarado: um menor pode mentir a data. Avaliar, no futuro, outra camada (ex.: consentimento do responsável) se o produto crescer.
- Texto do **consentimento específico** (orientação) e do consentimento geral citando a ficha; validar com pessoa qualificada.
- Persistência da ficha: RLS, e se precisa de criptografia em repouso (passo 2).
- Cônjuge: hoje `sim`, `nao`, `complicado`; avaliar "união estável"/"namorando".
- Medir, com falas reais, como o reconhecimento de voz escreve datas (dígitos ou extenso).
- Como o bicho usa esses dados (aniversário, pais) sem enviá-los à LLM.
- Árvore de roteiros para cenas de campo.
