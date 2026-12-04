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
