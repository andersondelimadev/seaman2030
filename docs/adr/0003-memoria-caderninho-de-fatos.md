# ADR-0003 — Memória: caderninho de fatos estruturados

- **Status:** Aceito (2026-11-28)
- **Decidido por:** dono do produto

## Contexto
A LLM esquece tudo a cada chamada. A "memória" do bicho precisa ser um dado nosso, que possamos ler, auditar e apagar.

## Decisão
Caderninho de **fatos estruturados** por jogador: `{tipo, tópico, valor, dia, origem}`.
- Só se grava fato que tenha **evidência na mensagem do jogador**.
- A cada turno entram no prompt poucos fatos relevantes, mais uma janela curta das últimas mensagens.
- **Tópicos são dados, não código.** As conversas filosóficas serão definidas ao longo do projeto; o esquema aceita um campo `tópico` livre, e adicionar um tópico novo não exige mudar o motor.

## Alternativas descartadas
- Só histórico de mensagens (esquece o Dia 1 de jogo no Dia 9 de jogo).
- Busca por similaridade com embeddings (exagero para uma campanha de 21 dias de jogo).

## Consequências
- Precisa de uma guarda contra fatos inventados pela LLM.
- Precisa de teste: o fato gravado tem origem numa fala real do jogador.

## Pendências
- Lista de tópicos filosóficos: o dono define de forma incremental, a partir da Fatia 2.
