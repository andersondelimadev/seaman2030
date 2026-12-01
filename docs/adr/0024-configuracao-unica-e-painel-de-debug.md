# ADR-0024 — Configuração única e painel de debug (dev)

- **Status:** Proposto, com decisões do dono e suposições (2026-12-01)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO** na seção abaixo; os demais são suposições do revisor aguardando OK ou pontos em aberto.

## Contexto
Os números provisórios do jogo (aprovados pelo dono como valores iniciais em tempo real e em `Dia N de jogo`) hoje ficam espalhados em `CONFIG_VIDA_INICIAL` (`web/src/domain/vida.ts`) e `CONFIG_COLONIA_INICIAL` (`web/src/domain/colonia.ts`), sem validação de entrada. O dono quer **ver** os parâmetros do Dogman e **mudá-los** depois por uma função de debug, além de testar ciclos de horas e dias em tempo real sem esperar o relógio real correr.

## Decisão (proposta, o dono revisa)
1. **Configuração única e pura em `web/src/domain/config.ts`:**
   - Tipo único `ConfigJogo = { vida: ConfigVida; colonia: ConfigColonia }` e constante `CONFIG_JOGO_INICIAL`.
   - `validarConfig(base, parcial)` / `aplicarConfig(base, parcial)`: valida de forma pura **a configuração já mesclada** (aplica o parcial sobre a base antes de validar, para que regras entre campos como `filhotesMin <= filhotesMax` valham também para atualizações parciais) e **devolve erros por campo (nunca lança exceção)**, sem mutar `base`:
     - **tipos estritos:** rejeita texto, `null`, `NaN`, infinito (`Infinity`/`-Infinity`), negativos e **chaves desconhecidas**;
     - limites de necessidades `> 0`;
     - limiares de aviso estritamente decrescentes dentro de `[0, 1]`;
     - `filhotesMin >= 1` e `filhotesMin <= filhotesMax`;
     - `atrasoEventoMinMs > 0`, `atrasoEventoMaxMs > 0` e `atrasoEventoMinMs <= atrasoEventoMaxMs` (ADR-0025);
     - `gracaMorteMs > 0` (ADR-0023);
     - `gestacaoMs`, `incubacaoMs` (inicial `5 min` reais, ADR-0022), `carenciaMs`, `janelaPresencaMs`, `intervaloMedioAbsorcaoMs` e `elegibilidadeFilhoteMs` `> 0`;
     - `perdeOvosSeMaeMorrerAntes` booleano (ADR-0022);
     - **evolução (ADR-0026):** **faixas de maturidade** (`juvenil`, `quaseAdulto`: inteiras `>= 1` e estritamente crescentes, com estágios válidos; `tabelaDiaEstagio`, `fatoresPorDia`, `faixasIdadeEfetivaMs` e `modoEvolucao` descartados) e `maturidadeInicialSucessor = 0` (inteira `>= 0`; a maturidade herdada é guardada à parte no estado do sucessor).
2. **Rotas de debug apenas em `dev/` (ADR-0017), atrás de flag explícita:**
   - Só existem com flag explícita de ambiente (ex.: `DEBUG_JOGO=1`), **nunca em produção**. Sem a flag, todas as rotas de debug respondem `404`.
   - **Proteção de origem local:** as rotas de debug **recusam `Origin` ou `Host` que não sejam o do próprio servidor dev** (proteção contra página externa aberta no navegador fazendo `POST` em `127.0.0.1`).
   - `GET /debug/estado`: devolve a configuração efetiva da sessão e o estado do Dogman da sessão (necessidades, nível de aviso atual, tempo restante até o limite letal, quem é o interlocutor, gestantes e instante previsto do fim da gestação).
   - `POST /debug/config`: recebe configuração parcial validada via `validarConfig` + `aplicarConfig`, valendo **apenas para a sessão do servidor dev**.
   - `POST /debug/relogio`: recebe `{ avancarMs }` para **adiantar o relógio injetado** da sessão dev e testar horas e dias em tempo real em segundos.
   - **Privacidade:** as rotas de debug **nunca expõem ficha, fatos pessoais nem e-mail**.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Testar ciclos longos em tempo real (horas/dias) em segundos | Uma rota que altera regras em tempo de execução (restrita a dev, atrás de flag e validada) |
| Ajustar números provisórios sem recompilar nem editar código | Mais um módulo puro (`domain/config.ts`) e rotas dev para manter |
| Validação centralizada impede configurações inválidas (limite zero, limiares fora de ordem) | Risco de a flag de debug ir para produção por engano (mitigado por teste automático garantindo `404` sem a flag) |

## Consequências
- Novo módulo puro `web/src/domain/config.ts` (sem `Date`, sem `Math.random`, sem importar `brain/`, `chat/` ou `infra/`).
- Servidor dev (`web/src/dev/server.ts`) passa a suportar configuração e relógio avançável por sessão apenas quando `DEBUG_JOGO=1`.
- Testes obrigatórios de propriedade (`fast-check`) para `validarConfig` e `aplicarConfig`, teste de `404` sem a flag e testes com relógio injetável.

## Pendências
- Unificar `domain/config.ts` em uma **tabela de campos única** (tipo, padrão e validação) para acrescentar um parâmetro novo em um só lugar, e fazer `DIAS_CAMPANHA` vir da própria configuração.
- Definir **onde guardar a configuração definitiva** (banco de dados) quando sair do servidor dev.
- Definir **como o Anderson altera a configuração em produção** (painel administrativo, variáveis ou tabela protegida).

## Decisões do dono / Suposições / Em aberto
- **DECIDIDO (Decidido por: Anderson):**
  - Os números iniciais são provisórios e ele quer ajustá-los depois por uma função de debug que mostre os parâmetros do Dogman.
- **SUPOSIÇÃO (revisor; aguarda OK do dono):**
  - Estrutura de `domain/config.ts` (`ConfigJogo`, `validarConfig`, `aplicarConfig` validando configuração mesclada com tipos estritos);
  - Rotas `/debug/estado`, `/debug/config`, `/debug/relogio`, proteção de `Origin`/`Host` e a flag `DEBUG_JOGO`.
- **EM ABERTO:**
  - Onde guardar a configuração definitiva (banco) e como alterar em produção;
  - Tabela de campos única e `DIAS_CAMPANHA` vindo da configuração.
