# ADR-0012 — Voz: o jogador fala, o bicho fala

- **Status:** Aceito com pendências (2026-11-29)
- **Decidido por:** dono do produto

## Contexto
O jogo é pensado **para a fala**; digitar é a alternativa. Como no Seaman original, o jogador conversa por voz e o bicho responde falando. O dono quer que o bicho fale com **uma voz específica dele (a voz do próprio Anderson)**, a partir de falas pré-definidas no roteiro. Isso muda requisitos que antes eram de texto: contagem de palavras, nome do jogador, links/e-mails e privacidade.

## Decisão
1. **Entrada por voz (STT) no navegador, "aperte para falar"** (push-to-talk). O texto reconhecido entra no **mesmo caminho do texto digitado**: `validateInput` → `buildLlmPayload` → `Brain`. Nada de caminho especial para voz, para que as proteções valham nos dois.
2. **Saída por voz (TTS), em duas fases:**
   - *Agora:* voz sintética do navegador, só para validar o ritmo do jogo.
   - *Depois:* falas **pré-gravadas** (voz do dono) para as falas do roteiro. Falas geradas pela LLM continuam em TTS sintético até haver decisão sobre clonagem de voz (ver Pendências).
3. **Guard compatível com voz** (já implementado, ver ADR-0013): a fala do bicho não pode ter link, e-mail, emoji, markdown nem símbolos; precisa "funcionar num TTS".
4. **Contagem de palavras por voz (opção A agora, B depois):**
   - *A (feita):* o texto reconhecido passa pela mesma regra de 10 palavras/120 caracteres.
   - *B (a testar):* contagem tolerante para voz: ignorar hesitações ("é...", "hum", "tipo") e usar também **duração do áudio**. Só entra depois de medir com falas reais; senão afrouxamos a regra sem evidência.
5. **Nome do jogador:** o jogador pode dizer ou digitar o próprio nome; ele **não é apagado** (só e-mails e links, inclusive falados: "fulano arroba site ponto com"). Entender "isto é um nome" e "esta palavra contém o nome" será feito **por contexto do diálogo** (o bicho pergunta o nome; a resposta vem dessa pergunta), **confirmação falada** ("Seu nome é Ana?") e, depois, semelhança fonética. Não vamos tentar adivinhar nomes só por texto.
6. **Consentimento cobre a voz:** o reconhecimento de voz do navegador pode enviar o áudio ao fornecedor do navegador. O texto de consentimento (ADR-0007) deve dizer isso. Não guardamos áudio.

## Alternativas descartadas
- **Voz sempre ligada (microfone aberto):** pior privacidade, mais ruído e custo.
- **STT/TTS pagos de saída:** custo e dados a mais antes de validar o jogo.
- **Clonar a voz agora:** depende de provedor, termos e consentimento da voz; fica para depois.

## Concessões
| Ganhamos | Pagamos |
|---|---|
| Voz entra no mesmo caminho do texto: um só conjunto de proteções e testes | STT do navegador varia entre navegadores (Chrome bom; outros piores) |
| Push-to-talk: controle claro do que é enviado | Menos "mágico" que microfone sempre aberto |
| Falas pré-gravadas: voz própria e custo zero por turno | Cada fala nova do roteiro precisa ser gravada |
| TTS sintético agora: validar sem gravar nada | Soa artificial; as falas da LLM não terão a voz do dono |
| Nome por contexto e confirmação: não depende de lista de nomes | Mais um turno de conversa no começo |

## Consequências
- Nenhum teste de texto muda; ganhamos testes de que voz e texto passam pelo mesmo caminho.
- O áudio vira um **dado novo** no mapa de privacidade (ADR-0007, adendo).
- Falas do roteiro precisam ter um **id estável**, para casar fala e arquivo de áudio.

## Pendências
- Medir a opção B (hesitações e duração) com falas reais antes de implementar.
- Decidir clonagem de voz para falas da LLM (provedor, termos, consentimento).
- Escolher formato e pasta dos áudios; definir fallback quando o áudio faltar (cai para TTS).
- Idade mínima e consentimento: incluir voz no texto.
