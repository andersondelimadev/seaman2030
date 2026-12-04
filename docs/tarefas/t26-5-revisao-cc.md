# T26.5 — Revisão do Claude Code (2026-12-04), branch `ag/t26-5` (cc4e79e)

**Veredito: NÃO aprovada para a main.** Testes verdes (441), mas a tabela tem dados errados e pessoas que o dono provavelmente não quer, e os testes não pegam nenhum dos dois.

## O que passou
`npm test` 441 verdes; 366 datas, 1098 pessoas, 0 nomes repetidos, 1 a 3 por data. Mutantes meus mortos: Himmler e bin Laden de volta na tabela (substituindo outro nome, para não morrer só pela contagem); ocupação vazia; remover Himmler da lista do dono.

## Mutantes que SOBREVIVERAM (md5 conferido)
1. `area` inválida (`"inexistente"`) passa: nenhum teste valida o domínio de `area`.
2. Ocupação errada passa (inevitável em teste automático; só revisão humana pega).
3. Hitler ou Stalin colocados na tabela passam: só Himmler e bin Laden estão na lista do dono, e o filtro offline não protege a tabela já gerada. Falta teste da tabela final contra palavras-chave/QIDs.

## Pessoas para o dono decidir (tabela atual)
- **Alto risco:** Andrew Tate (12-01), Mao Tsé-Tung (12-26), Muammar al-Gaddafi (06-07), Ruhollah Khomeini (05-17), Robert Mugabe (02-21), Aleksandr Lukashenko (08-30), Gurbanguly Berdimuhamedow (06-29), Qassem Soleimani (03-11), Leni Riefenstahl (08-22), Mia Khalifa (02-10, "youtuber").
- **Colaboração/antissemitismo/fascismo:** Louis-Ferdinand Céline (05-27), Knut Hamsun (08-04), Ezra Pound (10-30), Ernst Jünger (03-29), Erwin Rommel (11-15).
- **Polêmicas ou vivos políticos:** Woody Allen, Mel Gibson, Steven Seagal, JD Vance, Kamala Harris, Joe Biden, Trudeau, Modi, Melania Trump, Hassan Rohani, Ahmet Davutoğlu, Mahathir.

## Dados errados (amostra; a ocupação é o que o bicho vai falar)
Dalí=ator; Nadal=modelo; Michael Schumacher=piloto de mota; Luis Suárez (1987)=historiador; Madre Teresa=músico; Franz Beckenbauer=músico; Ronaldinho=escritor; Fernando Alonso=ator; Steve Jobs=produtor cinematográfico; Papa Francisco, João Paulo I=escritor; Leão XIV=matemático; Pedro I do Brasil=poeta; Catherine Princesa de Gales=empresário; Samuel Huntington=polaco; Dian Fossey=escritor; Jennie e Zendaya=cantor; Rihanna, Taylor Swift, Ariana Grande=ator; Fangio=empreendedor; Che Guevara e Allende=médico. Ocupação genérica domina: `escritor` 376 (34%) e `ator` 294 (27%).
**Acentos:** o relatório diz "acentos preservados", mas há `musico`, `politico`, `fisico`, `empresario`, `filosofo`, `matematico`, `dancarino`, `cientista da computacao`, além de `astrónomo` (pt-PT).

## Recomendação
Não fundir. Corrigir: (a) bloquear a lista acima conforme decisão do dono; (b) teste que valide o domínio de `area` e a tabela final contra o filtro; (c) ocupação: usar curadoria ou desistir de ocupação por Wikidata e derivar só `area` mais curadoria manual; (d) normalizar acentos.

## DECIDIDO (dono, 2026-12-04)
Bloquear os **10 de risco alto**: Andrew Tate, Mao Tsé-Tung, Muammar al-Gaddafi, Ruhollah Khomeini, Robert Mugabe, Aleksandr Lukashenko, Gurbanguly Berdimuhamedow, Qassem Soleimani, Leni Riefenstahl, Mia Khalifa. - **Ocupação (dono, 2026-12-04): "só a `area`".** O campo `ocupacao` sai da tabela e do tipo; o bicho passa a falar só a área (por exemplo "do cinema"). Isso muda as 6 falas de `web/src/brain/scenes/falas-famosos.ts` (que hoje usam `${p.ocupacao}`) e o ADR-0029. Ganhamos: some a fonte do erro (Dalí=ator etc.) e a curadoria; pagamos: a fala fica menos específica ("Dalí, do desenho/artes" em vez de "pintor") e `outros` precisa de uma expressão neutra.

**EM ABERTO:** colaboração com nazismo/fascismo (Céline, Hamsun, Pound, Jünger, Rommel); polêmicos e políticos vivos; qualidade da própria `area` (ex.: `outros` 149, escritor derivado errado vira `literatura` para quem não é); acentos deixam de importar (sem ocupação).

## Prompt para o Antigravity (T26.5.1; enviar só com o OK do dono)
```text
Você é o Antigravity no repositório seaman2030. Dono: Anderson. Idioma: português do Brasil. Leia AGENTS.md, CLAUDE.md, docs/HANDOFF.md (13 e 14), docs/adr/0029, docs/tarefas/t26-5-correcoes-famosos.md e docs/tarefas/t26-5-revisao-cc.md INTEIRO (está na branch claude/seaman2030-orientation-5049fd; traga com git checkout claude/seaman2030-orientation-5049fd -- docs/tarefas/t26-5-revisao-cc.md).

TAREFA: T26.5.1. BRANCH `ag/t26-5-1` a partir de `ag/t26-5`. Sem git push. Um commit por etapa, "T26.5.1.x: ...", com Co-Authored-By.

A) Testes primeiro (vermelhos): (1) o domínio de `area` em famosos.json é validado (valor fora do conjunto permitido falha); (2) a tabela FINAL famosos.json é conferida contra famosos-bloqueados.json e contra as palavras-chave do filtro, por nome e por QID quando houver; (3) os 10 nomes do dono não aparecem na tabela.
B) Bloqueio: adicione os 10 do dono em famosos-bloqueados.json com QID CONFERIDO AO VIVO na Wikidata (não adivinhe QID; se um nome for ambíguo, PARE e pergunte), motivo "Bloqueio explicito do dono (T26.5.1)".
C) Regere famosos.json e famosos-revisao.md. Cada data continua com 1 a 3 pessoas; as datas que perderem gente repõem pelo mesmo critério. NÃO mexa nas 20 datas curadas além do necessário e liste o que mudou.
D) Mutação manual em cópia (git worktree add ../rev HEAD), md5 conferido: Hitler e Stalin trocados por outro nome (devem morrer agora), cada um dos 10 do dono de volta, area inválida, remover um QID da lista.
E) Saída REAL de npm test, npm run typecheck e node tools/complexidade.cjs; sobreviventes e se são equivalentes.

F) Ocupação sai (decisão do dono: "só a area"): remova `ocupacao` de web/src/domain/famosos.ts, de famosos.json (inclusive as 20 curadas: ficam nome, ano e area) e dos scripts. Crie uma tabela configurável area -> expressão (ex.: cinema-tv -> "do cinema ou da TV", musica -> "da música"; `outros` -> expressão neutra como "figura conhecida"), validada (ADR-0024; nenhuma área sem expressão, teste de cobertura). Reescreva as 6 falas de falas-famosos.ts para usar a expressão em vez de `${p.ocupacao}`; testes de Guard e de integração continuam verdes e o teste-armadilha do Brain (nunca recebe nome nem data) continua. Mutante: expressão vazia ou área sem expressão deve falhar. Atualize o ADR-0029 (Referências/Decisões) e o relatório.

NÃO FAÇA: mexer nas outras listas de risco (decisão do dono em aberto); código além disto. Se algo contradisser um ADR ou ficar ambíguo, PARE e pergunte.
```

## Resultado T26.5.1

### Commits (`ag/t26-5-1`, base `ag/t26-5` `cc4e79e`)
- `0c7ddaa` — `T26.5.1.0: traz revisao t26-5-revisao-cc.md da branch claude/seaman2030-orientation-5049fd`
- `f77e28b` — `T26.5.1.A: testes vermelhos para dominio de area, tabela final contra filtro e 10 bloqueados`
- `28ed29a` — `T26.5.1.B: bloqueia os 10 nomes do dono com QIDs conferidos ao vivo e valida tabela final`
- `0d6a79e` — `T26.5.1.C: regera famosos.json e famosos-revisao.md sem os 10 bloqueados`
- `841f1c8` — `T26.5.1.F: remove ocupacao, adota expressoes por area validadas e atualiza ADR-0029`

### QIDs conferidos ao vivo na Wikidata (`query.wikidata.org/sparql`, 2026-12-04) para os 10 bloqueados
- `Q18637166` (`Andrew Tate`), `Q5816` (`Mao Tsé-Tung`), `Q19878` (`Muammar al-Gaddafi`), `Q38823` (`Ruhollah Khomeini`), `Q10707` (`Robert Mugabe`), `Q2866` (`Aleksandr Lukashenko`), `Q57530` (`Gurbanguly Berdimuhammedow`), `Q892014` (`Qassem Soleimani`), `Q55415` (`Leni Riefenstahl`), `Q18735049` (`Mia Khalifa`).

### Mudanças nas datas após bloquear os 10 nomes (`0` datas curadas alteradas nos nomes; apenas removido o campo `ocupacao` das 20 curadas na Etapa F)
- `02-10`: saiu `Mia Khalifa` → entrou `Walter Houser Brattain`
- `02-21`: saiu `Robert Mugabe` → entrou `Alan Rickman`
- `03-11`: saiu `Qassem Soleimani` → entrou `Nicolaas Bloembergen`
- `05-17`: saiu `Ruhollah Khomeini` → entrou `Henri Barbusse`
- `06-07`: saiu `Muammar al-Gaddafi` → entrou `Prince`
- `06-29`: saiu `Gurbanguly Berdimuhammedow` → entrou `Oriana Fallaci`
- `08-22`: saiu `Leni Riefenstahl` → entrou `Jules Michelet`
- `08-30`: saiu `Aleksandr Lukashenko` → entrou `Cameron Diaz`
- `12-01`: saiu `Andrew Tate` → entrou `Salvatore Schillaci`
- `12-26`: saiu `Mao Tsé-Tung` → entrou `Jared Leto`
- **Totais finais (`docs/roteiro/famosos-revisao.md`):** `366` datas, `1098` pessoas, `0` datas com `< 3` pessoas, `1067` excluídos; áreas dominantes: `204` (`MINIMO_AREA = 2`) e `28` (`MINIMO_AREA = 3`).

### Saídas reais (`cd web/`)
- `npm run typecheck` (`tsc --noEmit`): exit 0 (sem erros).
- `npm test` (`vitest run`):
  ```text
  Test Files  23 passed (23)
       Tests  445 passed (445)
  ```
- `node tools/complexidade.cjs` (topo 15; nenhuma função nova acima de CC 8):
  ```text
  funcoes 324 media 2.59 max 22
  {"1-5":290,"6-10":23,"11-15":7,"16-20":3,"21+":1}
   22 src\chat\handleTurn.ts handleTurn L49
   19 src\domain\config.ts validarEvolucao L289
   17 src\domain\campos.ts lerPreferencia L131
   17 src\domain\scene.ts valorCompativel L50
   15 src\domain\colonia.ts avancarColonia L372
   15 src\domain\config.ts validarColonia L208
   14 src\domain\config.ts validarVida L148
   14 src\domain\data.ts lerDia L101
   13 src\domain\arvore.ts mapearCena L20
   12 src\domain\arvore.ts lacunas L67
   11 src\domain\signos.ts relacaoEntre L80
    9 src\domain\arvore.ts lacunasCampo L49
    9 src\domain\config.ts mesclarSemMutar L389
    9 src\domain\data.ts parseDataCompleta L149
    9 src\domain\vida.ts entregarAviso L85
  ```

### Mutação manual (`git worktree add ../rev HEAD`, restaurado e MD5 conferido contra `git show HEAD:<arquivo>`)
| # | Arquivo | Mutante | Resultado | Teste que pegou | MD5 igual ao HEAD |
|---|---------|---------|-----------|-----------------|-------------------|
| 1 | `web/src/data/famosos.json` | `Hitler` trocado por outro nome em `01-01` | MORTO | `(A1) dominio de area em famosos.json e validado` | sim |
| 2 | `web/src/data/famosos.json` | `Stalin` trocado por outro nome em `01-01` | MORTO | `(A1) dominio de area em famosos.json e validado` | sim |
| 3–12 | `web/src/data/famosos.json` | cada um dos 10 do dono de volta em `01-01` (10 mutantes individuais) | MORTO (10/10) | `dados reais: lista de bloqueados...`; `(A1) dominio de area...` | sim |
| 13 | `web/src/data/famosos.json` | `area` inválida (`"inexistente"`) | MORTO | `tem exatamente 366 chaves...`; `(A1) dominio de area...` | sim |
| 14 | `web/src/data/famosos-bloqueados.json` | remover um QID da lista | MORTO | `(A2) tabela final e conferida contra famosos-bloqueados.json...` | sim |
| 15 | `web/src/domain/famosos.ts` | expressão vazia em `EXPRESSOES_AREA` (`musica: ""`) | MORTO | `toda combinacao de modelo x tom...`; `integracao de famosos no handleTurn` | sim |
| 16 | `web/src/domain/famosos.ts` | área faltando em `EXPRESSOES_AREA` (remover `outros`) | MORTO | `toda combinacao de modelo x tom...`; `integracao de famosos no handleTurn` | sim |

- **Sobreviventes:** 0 (16/16 mortos).
- **O que NÃO foi feito:** não houve alterações nas listas abertas de risco (colaboradores/políticos vivos) nem em `MINIMO_AREA` (continua `2`); sem `git push`.
