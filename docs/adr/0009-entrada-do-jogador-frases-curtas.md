# ADR-0009 — Entrada do jogador: frases curtas (máximo 10 palavras, limite rígido)

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
O objetivo é que o jogador fale em frases e palavras curtas, com **no máximo 10 palavras**. É o mesmo espírito do Seaman original, que reagia a fala curta.

## Decisão
- Limite **rígido** de **10 palavras por mensagem** (separadas por espaço), validado **no servidor**. A interface mostra um contador.
- Teto de segurança de **120 caracteres**, para impedir 10 "palavras" gigantes.
- Mensagem acima do limite **não chega ao Brain**: o jogo responde com uma fala roteirizada curta de recusa (ex.: "Curto. Tenta de novo.") e **não avança o passo**.
- O limite é um **atributo de dado do passo do roteiro** (`maxWords`, padrão 10). Um passo específico pode permitir mais sem mexer no motor.
- As respostas do bicho também são curtas (1 ou 2 frases).

## Alternativas descartadas
- Sem limite.
- Limite só por caracteres (não comunica a regra ao jogador).
- Limite suave, só com aviso.

## Consequências
- Menos tokens por turno e menos dados pessoais por mensagem.
- Classificação por palavra-chave e extração de fatos ficam mais simples.
- **Risco:** perguntas pesadas (como o Evento de Virada) podem pedir resposta mais longa. Por isso a exceção por passo.
- O corte aparece como personagem ("Curto."), não como erro de formulário.

## Pendências
Nenhuma.
