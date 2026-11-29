# ADR-0010 — Formato de cena do roteiro (abertura, leitura, reação, gancho)

Status: **Aceito** (aprovado pelo revisor em 2026-11-28)

## Contexto
O roteiro precisa de conversas com variedade: o bicho concorda, discorda, pergunta coisas pessoais (profissão, opinião) e às vezes surpreende. Sem uma estrutura, isso vira texto solto, difícil de testar e de manter. O protótipo antigo ramificava só por palavras-chave frágeis (ex.: "descansado" lido como negativo, negação invertida).

## Decisão
O roteiro é feito de **cenas**, escritas como dados (não como código). Cada cena tem quatro partes:

1. **Abertura:** a pergunta ou fala que puxa o tema.
2. **Leitura:** o motor classifica a resposta do jogador em um tipo: `concorda`, `discorda`, `pergunta`, `vago`, `ofensivo`. Se não houver certeza, o tipo é `vago`.
3. **Reação:** um grupo de falas por tipo de leitura. Os tipos de reação são: `concordar`, `discordar`, `perguntar`, `opinar`, `desviar`, `imprevisivel`.
4. **Gancho:** o fato a guardar no caderninho (ADR-0003) e, opcionalmente, um retorno em outro dia.

### Regras de escolha da fala ("imprevisível" sem caos)
- O **motor** sorteia, com pesos, entre as falas permitidas. A LLM nunca decide o que é permitido.
- Nunca repete a última fala usada na mesma cena.
- O humor do dia e os fatos já guardados mudam os pesos e podem bloquear falas (o bicho não discorda de algo com que acabou de concordar).
- Falas `imprevisivel` (interrupção, retorno a uma resposta antiga) têm teto de frequência por dia.
- A semente do sorteio fica registrada por turno, para os testes reproduzirem a conversa.

### Limite de entrada
Cada cena herda o limite do ADR-0009 (10 palavras por mensagem). `maxWords` pode ser ajustado por passo.

### Enquanto não houver LLM (ScriptedBrain)
A leitura só ramifica onde é confiável: sim/não e palavras-chave claras. Todo o resto vira `vago` e recebe uma reação neutra ("Hm. Continue."). A ramificação mais fina entra com a `LlmBrain`, sempre validada pelo Guard.

## Consequências
- Roteiro testável: dado um tipo de leitura e uma semente, a fala escolhida é previsível.
- Autores (inclusive você) escrevem falas em arquivos de dados, sem mexer no motor.
- O caderninho de fatos ganha uma fonte clara: o gancho de cada cena.
- A qualidade da leitura (classificação) vira o ponto de maior risco; precisa de testes próprios.

## Pendências
- Definir os pesos iniciais e o teto de `imprevisivel` por dia (ajuste por teste de simulação dos 21 dias).
- Definir a lista de tipos de leitura que o `ScriptedBrain` consegue ler com confiança.
- Escolher o formato de arquivo das cenas (JSON ou YAML) na Fatia 1.

## Adendo (2026-11-29)
- Nova leitura **`incerto`** ("não sei", "talvez"): válida para o jogador, mas o bicho pode se irritar.
- **Direção do jogo (a implementar, ADR-0014):** o bicho precisa de resposta **apropriada** para avançar; senão **repete a fala com mais raiva**, como o original. Isso pede estado de humor/raiva por turno, decidido pelo motor.
- **Árvore de roteiros:** mapear respostas possíveis e finais, para simular e testar caminhos.
