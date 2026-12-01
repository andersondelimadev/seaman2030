# ADR-0025 — Regra de observação (eventos só com presença)

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

## Contexto
Se absorções, partos ou mortes por necessidade ocorrerem enquanto o jogador está fora (ou dispararem todos juntos em lote ao voltar), o jogador perde o drama e recebe surpresas fora da tela. É preciso garantir que o jogador testemunhe os eventos que mudam a colônia.

## Decisão
1. **Eventos que mudam a população só são aplicados com o jogador presente:**
   - Aplica-se a **absorção**, **postura de ovos com morte da mãe**, **eclosão dos ovos** e **morte por necessidade**.
   - A definição de **presença** é a mesma do ADR-0023 (atividade recente na janela configurada).
2. **Pendentes na ausência, disparo um por vez após atraso curto:**
   - Na ausência, o evento fica **pendente** (estado implícito: o relógio em tempo real já passou do instante previsto no ADR-0022 ou ADR-0023).
   - Ao o jogador voltar e ficar presente, os eventos pendentes disparam **um por vez**, **nunca em rajada**, cada um depois de um **atraso aleatório curto de presença** (`atrasoEventoMinMs` a `atrasoEventoMaxMs`, inicial **`1 a 5 min` de presença**, **ajustável**, sorteado com `Rng` injetado).
   - **Ordem dos eventos pendentes ao voltar (SUPOSIÇÃO):** ordenados em **ordem cronológica pelo instante de vencimento**; em caso de **empate**, aplica-se **morte antes de postura antes de eclosão antes de absorção** (`morte > postura > eclosão > absorção`, **padrão inicial, ajustável, suposição do revisor**).
   - Para morte por necessidade, aplica-se também a graça de reação prevista no ADR-0023 (`gracaMorteMs`).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Eventos testemunhados (drama sem surpresa fora da tela) | A colônia não evolui (mortes, partos) enquanto o jogador estiver ausente |
| Nenhuma lógica de catch-up em lote | Estado de evento pendente e atraso curto de presença para persistir e testar |

## Consequências
- Os módulos puros (`domain/colonia.ts`, `domain/vida.ts`) continuam determinísticos e recebem o relógio em tempo real e presença por parâmetro.
- A camada de aplicação/integração aplica um evento pendente por vez após o atraso de presença sorteado.
- Os parâmetros `atrasoEventoMinMs` e `atrasoEventoMaxMs` entram na configuração central (ADR-0024).

## Pendências
- Definir o que o Dogman diz quando cada evento acontece (falas passando pelo `Guard`).
- **Animação resolvida no ADR-0026** (animações apenas para absorção e parto; animação de morte a definir no ADR-0026); falta definir se há **som** ao fundo durante os eventos.

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - Eventos de reprodução, parto e semelhantes acontecem **quando o jogador está assistindo**;
  - (2026-12-01) **Postura com morte da mãe testemunhada:** *"Se a mãe morre botando ovos, o jogador tem que ver isso"* (postura e eclosão entram nos eventos aplicados só com presença).
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Disparo um por vez após atraso aleatório curto de presença (`1 a 5 min`);
  - Ordem dos eventos pendentes ao voltar (cronológica; empate: `morte > postura > eclosão > absorção`).
- **EM ABERTO:**
  - Falas do Dogman quando cada evento acontece;
  - Som ao fundo durante os eventos e animação de morte (por ora só descrição, ADR-0021/0026).
