# ADR-0008 — Personagem original: cão de rosto humano, imagens estáticas por estágio

- **Status:** Aceito (2026-11-28). Substitui a versão anterior deste ADR (PNGs provisórios do Seaman original).
- **Decidido por:** dono do produto

## Contexto
O MVP precisa mostrar o bicho. O dono pediu "um cão com rosto de humano no estilo de Seaman". "Seaman" é marca registrada, e o design do personagem original é protegido. O repositório `seaman2030` é **público**.

## Decisão
- Personagem **original**: um **vira-lata caramelo** cujo rosto humano vai emergindo a cada estágio.
- "No estilo de Seaman" é interpretado como **criatura de rosto humano com tom cômico e perturbador**, e **não** como cópia do design do Seaman. A arte não deve imitar as formas, as silhuetas nem os estágios do original.
- **Quatro imagens estáticas**, uma por chave de estágio: `ovo`, `larval` (filhote), `juvenil`, `quase-adulto`. O código usa a **chave**, nunca um caminho fixo. A evolução por idade de cada Dogman (e a mudança fora da tela sem animação) está definida no **ADR-0026**.
- Arte do MVP em SVG, com exportação em PNG. É **substituível** por ilustração profissional sem mexer no código.
- Antes de qualquer divulgação: dar ao projeto um **nome de trabalho próprio** (sem "Seaman").

## Alternativas descartadas
- PNGs do Seaman original (material protegido; repositório público).
- Imagens geradas por IA sob demanda (estilo inconsistente, custo extra).
- 3D (fora do MVP).

## Consequências
- Os assets podem ficar no repositório público.
- Variantes de humor por eixo (4 estágios × 3 humores) ficam para a Fatia 3.

## Pendências
- Revisão visual pelo dono.
- Nome de trabalho do projeto.

## Referências
- ADR-0030 (2026-12-03): o dono decidiu que o visual passa a ser 3D com three.js. A alternativa "3D (fora do MVP)" listada acima como descartada deixa de valer para o **visual**; o personagem, a interpretação de "estilo de Seaman" (tom cômico e perturbador, nunca cópia) e as chaves de estágio continuam como aqui. A modelagem 3D do Dogman está especificada em `docs/tarefas/t0i-modelagem-dogman.md`.
