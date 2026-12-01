# ADR-0007 — Privacidade, consentimento e contexto enviado à LLM

- **Status:** Aceito com pendência (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
O jogo conversa sobre trabalho, saúde e família: dados sensíveis. Parte deles sai para uma API de terceiros.

## Decisão
1. **Consentimento obrigatório antes de jogar (confirmado pelo dono em 2026-12-01: o jogador precisa consentir 100% antes de jogar).** Sem consentir, não há jogo. Guardamos a *versão* do texto aceito e a data. A rota do chat recusa quem não consentiu (checagem no servidor, não só na tela).
2. **Dois níveis de contexto enviado à LLM**, escolhidos por configuração:
   - **Nível A (padrão):** apelido, mensagem atual e 3 a 5 fatos relevantes.
   - **Nível B (opcional, desligado por padrão):** histórico completo.
3. Nunca enviar e-mail nem nome da conta Google.
4. Logs sem dados pessoais.
5. O jogador pode apagar a própria conta e os dados.
6. O texto de consentimento deixa claro que o bicho **não é terapia nem aconselhamento**.
7. Idade mínima: **16 anos completos** (decidido pelo dono em 2026-11-29; ver adendo). Antes era "a definir".

## Alternativas descartadas
- Modelo local (qualidade e hospedagem inviáveis para testers no MVP).

## Consequências
- Dois níveis exigem teste do que realmente sai no payload para a LLM.
- A tela de consentimento entra na Fatia 0.

## Pendências
- **Redigir o texto do consentimento** (pendência principal confirmada em 2026-12-01; rascunho na Fatia 0, a ser validado por pessoa qualificada; isto não é aconselhamento jurídico).
- Confirmar que "A e B ao mesmo tempo" significa dois níveis configuráveis, não os dois ligados ao mesmo tempo.
- Verificar retenção e uso de dados do plano gratuito do provedor escolhido.

## Adendo (2026-11-29)
- O jogador pode dizer o próprio nome; ele não é removido. **E-mails e links nunca saem**, inclusive falados ("arroba", "ponto com"). Fato com e-mail/link é descartado.
- O `Brain` recebe só o envelope `{apelido, mensagem, fatos}` (ver ADR-0013).
- **Voz:** o STT do navegador pode enviar áudio ao fornecedor do navegador; o texto de consentimento deve dizer isso. Não guardamos áudio (ADR-0012).
- **Ficha (ADR-0016):** datas de nascimento (jogador, pai, mãe), cônjuge e orientação ficam no servidor, **fora do envelope**; orientação só com consentimento específico. A ficha entra na exclusão de conta. Pais: só dia e mês.
- **Idade mínima 16 (2026-11-29):** só joga quem tem 16 anos completos ou mais, pela data de nascimento que o jogador diz no Dia 1 de jogo (ADR-0016; no ADR-0021 o cadastro passa para o Dia 2 de jogo). Quem for menor **não tem a data guardada** e o jogo é bloqueado. Concessão: é declaração do próprio jogador, fácil de burlar; serve de portão razoável, não de verificação.
