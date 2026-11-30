# ADR-0020 — Fronteiras dos módulos

- **Status:** Aceito (2026-11-29)
- **Decidido por:** Anderson (dono do produto)

## Contexto
Com o crescimento do miolo (cadastro, famosos, signos, servidor dev descartável), é preciso manter explícita a direção das dependências e os papéis de cada pasta em `web/src/` para evitar acoplamento acidental.

## Decisão
Mapa de módulos e regra de dependência (**dependências só para baixo; `domain/` não importa nada acima**):

1. **`domain/` (puro):** regras de negócio, parsers, validações (`input.ts`, `data.ts`, `campos.ts`, `humor.ts`, `scene.ts`, `guard.ts`, `payload.ts`, `signos.ts`, `famosos.ts`, `arvore.ts`). Sem `Date`, sem rede, sem disco, sem importar `brain/`, `chat/`, `dev/` ou `infra/`.
2. **`brain/` (falas e roteiro como dado):** cenas (`dia1-cadastro.ts`, `exemplo-trabalho.ts`), modelos tipados (`falas-famosos.ts`, `falas-signos.ts`), `ScriptedBrain` e `FallbackBrain`. Importa apenas `domain/`; não importa `chat/`, `dev/`, `infra/` nem ficha de jogador.
3. **`chat/` (orquestração):** `handleTurn.ts` e `complementos.ts`. Coordena validação, leitura de campo, complementos determinísticos e envelope seguro para o `Brain`. Importa `domain/` e `brain/`; nunca importa `infra/` nem `dev/`.
4. **`dev/` (composição, descartável):** `server.ts` e `index.html`. Raiz de composição temporária que injeta relógio (`new Date()`), `rng`, `tabelaFamosos` (`data/famosos.json`) e mantém estado em memória. Será substituído pelo Next.js na Fatia 0 (passo 2).

As regras de fronteira entre `domain/`, `brain/`, `chat/` e `infra/` são verificadas automaticamente em `web/tests/architecture.test.ts`.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Domínio 100% testável sem mocks de rede, relógio ou banco | Mais parâmetros explícitos (`hoje`, `rng`, `tabelaFamosos`) |
| Troca limpa do `dev/` pelo Next.js sem tocar em `domain/` ou `chat/` | Pequena camada de cola na raiz de composição |

## Consequências
- Qualquer import de `domain/` para camadas acima quebra `architecture.test.ts`.
- Novos dados estáticos (como `famosos.json`) entram por injeção a partir da raiz de composição.

## Pendências
- Estender `architecture.test.ts` para cobrir `infra/` e rotas Next.js quando a Fatia 0 (passo 2) começar.
- A camada `infra/` (adaptadores como Supabase) ainda não existe na regra de módulos nem em `web/tests/architecture.test.ts`; a porta `Repositorio` fica em `domain/` e `infra/` a implementa, dependendo apenas para baixo.
