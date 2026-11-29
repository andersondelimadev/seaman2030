# ADR-0013 — Correções da revisão de código do miolo

- **Status:** Aceito (2026-11-29)
- **Decidido por:** dono do produto (itens 1 a 10 da revisão)

## Contexto
A revisão do miolo (`web/src`) achou furos de privacidade, de limite e de robustez. O dono decidiu cada item. Os testes foram escritos **antes** do código (vermelho), depois o código (verde, 123 testes) e por fim **33 bugs plantados**, todos pegos pelos testes.

## Decisão (por item)
| # | Problema | Decisão aplicada |
|---|---|---|
| 1 | Nome do Google/e-mail em regex falhava com nomes parciais | O servidor **não carrega** nome do Google nem e-mail no caminho do chat. O jogador pode dizer o próprio nome; só e-mails e links (escritos e falados) são removidos |
| 2 | Timeout não cancelava a chamada à LLM | `FallbackBrain` usa `AbortController`; no timeout a chamada é **cancelada**. Temporário, enquanto o jogador diz coisas aleatórias |
| 3 | Caracteres invisíveis burlavam o limite de palavras | `normalizar`: NFKC, invisíveis/controle viram **espaço**, espaços colapsados, antes de contar |
| 4 | Cliente poderia mandar `ultimaFala` | `handleTurn` só aceita `apelido` e `mensagem` do cliente; `ultimaFala` e `fatos` vêm do **servidor** (B). Passo 2: guardar no banco (A) |
| 5 | `Brain` via a ficha do jogador | O `Brain` só recebe o **envelope** `{apelido, mensagem, fatos}`; teste-armadilha (B+C) |
| 6 | Fala da LLM sem validação | `Guard` (`validarFala`): sem link, e-mail, símbolos de voz; máx. 280 caracteres. Falha cai no roteiro |
| 7 | Nome por texto | Ver ADR-0012 |
| 8 | "Não sei" lido como discordância | Nova leitura `incerto`, com falas próprias (o bicho pode se irritar) |
| 9 | Sem trava de dependências nem CI | `package-lock.json` e `.github/workflows/ci.yml` (`npm ci`, typecheck, testes) |
| 10 | Regra de dependência frágil | Tabela de regras: `domain` ↛ brain/chat/infra; `brain` ↛ chat/infra/profile; `chat` ↛ infra |

## Concessões
| Ganhamos | Pagamos |
|---|---|
| Não apagar o nome: o jogo reconhece e usa o nome do jogador | O nome vai à LLM quando o jogador o diz (consentido; está no texto) |
| Cancelar a LLM no timeout: sem custo escondido | Mais código e mais casos de teste na reserva |
| Normalização com NFKC: limite não se burla | Textos esquisitos (compatibilidade Unicode) mudam de forma; aceitável |
| Guard pró-voz: nada que o TTS leria mal | Falas legítimas com símbolos (ex.: "=" ou "/") são recusadas |
| Fatos com e-mail/link são descartados inteiros | Perde-se um fato útil em vez de enviá-lo cortado e confuso |
| Lockfile + CI: build reproduzível | CI precisa manter-se mantido |

## Consequências
- Qualquer proteção nova nasce com teste que **falha quando a proteção é quebrada** (mutação manual). Lista dos 33 mutantes no `docs/HANDOFF.md`.
- A leitura `incerto` abre caminho para o bicho **repetir mais irritado** e a **árvore de roteiros** (ADR-0010, adendo; futuro ADR-0014).

## Pendências
- Persistir `ultimaFala` e `fatos` no banco (passo 2).
- Escalada de raiva e avanço só com resposta apropriada (ADR-0010, adendo): implementar com ADR-0014.
