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
