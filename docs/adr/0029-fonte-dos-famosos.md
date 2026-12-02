# ADR-0029 — Fonte dos famosos (366 datas) e comentário por área

- **Status:** Proposto (2026-12-02)
- **Autoria:** Decidido por: Anderson apenas nos itens em **DECIDIDO**; os demais pontos são **SUPOSIÇÃO** ou **EM ABERTO**.

## Contexto
O jogo comenta aniversariantes famosos com base na data de nascimento informada (ADR-0018), mas a tabela `web/src/data/famosos.json` cobria apenas 20 de 366 datas. O dono definiu a fonte, o limite por data e o comentário por área dominante.

## Decisão
1. **Regras de negócio (DECIDIDO pelo dono, 2026-12-01):**
   - **Máximo `3` famosos por data**, cobrindo **todas as datas**.
   - **Fonte:** Wikipedia.
   - **Comentário de área:** quando vários famosos da data são da mesma área, o Dogman faz um comentário de brincadeira sugerindo que o jogador talvez devesse seguir naquela área.
2. **Coleta offline via Wikidata (CC0):**
   - O script offline `web/tools/gerar-famosos.cjs` consulta o endpoint SPARQL da **Wikidata** (dados estruturados da Wikipedia sob licença **CC0**), uma vez na geração.
   - O jogo **não** consulta rede em tempo de execução (`domain/` permanece puro e determinístico).
   - As `20` datas já curadas pelo dono em `web/src/data/famosos.json` têm `nome`, `ano` e `ocupacao` preservados intactos; o script apenas acrescenta `area` (e `brasil`, se faltar) e registra eventuais divergências no relatório `docs/roteiro/famosos-revisao.md`.
3. **Mapa fixo de áreas (por QID de ocupação `P106`):**
   - As áreas válidas são: `"musica"`, `"cinema-tv"`, `"desenho-artes"`, `"culinaria"`, `"esporte"`, `"ciencia"`, `"literatura"`, `"politica"`, `"outros"`.
   - Ocupações mapeadas (exemplos principais de QIDs no gerador):
     - `"musica"`: músico (`Q639669`), cantor (`Q177220`), compositor (`Q36834`), compositor de canções (`Q753110`), pianista (`Q486748`), guitarrista (`Q855091`), maestro (`Q158852`), rapper (`Q2252262`), DJ (`Q130857`).
     - `"cinema-tv"`: ator (`Q33999`), ator de cinema (`Q10800557`), ator de televisão (`Q10798782`), cineasta/diretor de cinema (`Q2526255`), roteirista (`Q28389`), produtor de cinema (`Q3282637`), apresentador de televisão (`Q947873`).
     - `"desenho-artes"`: pintor (`Q1028181`), escultor (`Q1281618`), ilustrador (`Q644687`), cartunista/quadrinista (`Q1114448`), arquiteto (`Q42973`), designer (`Q5322166`), fotógrafo (`Q33231`), artista visual (`Q3391743`).
     - `"culinaria"`: chef de cozinha (`Q3499072`), cozinheiro (`Q156839`), confeiteiro (`Q16062369`).
     - `"esporte"`: futebolista (`Q937857`), basquetebolista (`Q3665646`), tenista (`Q10833314`), piloto de automobilismo (`Q10841764`), atleta (`Q2066131`), nadador (`Q10843402`), boxeador (`Q11338576`), treinador (`Q41583`).
     - `"ciencia"`: físico (`Q169470`), químico (`Q593644`), biólogo (`Q864503`), matemático (`Q170790`), astrônomo (`Q11063`), cientista da computação (`Q82594`), médico (`Q39631`), inventor (`Q205375`), engenheiro (`Q81096`), psicólogo (`Q212980`), filósofo (`Q4964182`).
     - `"literatura"`: escritor (`Q36180`), romancista (`Q6625963`), poeta (`Q49757`), jornalista (`Q1930187`), dramaturgo (`Q214917`), historiador (`Q201788`).
     - `"politica"`: político (`Q82955`), estadista (`Q372436`), diplomata (`Q193391`), jurista/advogado (`Q40348`), ativista (`Q15253558`).
   - Qualquer ocupação fora do mapa recebe `"outros"`, que **não** conta para o comentário de área.
4. **Suposições registradas (valores em constantes configuráveis, nunca espalhadas):**
   - **SUPOSIÇÃO:** `366` chaves `"MM-DD"`, incluindo `"02-29"`.
   - **SUPOSIÇÃO:** `"vários"` = ao menos `2` pessoas da data na mesma área (`MINIMO_AREA = 2` em `web/src/domain/config.ts`).
   - **SUPOSIÇÃO:** comentário de área dispara apenas quando o dono da data é o jogador (`"voce"`), usando a lista completa da data (`tabela[chave]`), e uma vez por data/sessão.
   - **SUPOSIÇÃO:** ano de nascimento entre `1600` e `2000`.
   - **SUPOSIÇÃO (EM ABERTO):** nenhum filtro de controvérsia aplicado automaticamente.

## Concessões

| Ganhamos | Pagamos |
|---|---|
| `366` datas populadas sem digitação manual | Dados da Wikidata podem estar errados ou incompletos (a conferir pelo dono no relatório) |
| Licença CC0 da Wikidata sem exigência de atribuição | Dependência de um serviço externo apenas no script de geração offline |
| Comentário de área determinístico e puro (`areaDominante`) | Viés de notoriedade: ordenação por número de sitelinks favorece anglófonos |
| Lista completa da data usada na área dominante | Nenhum filtro automático de controvérsia |

## Consequências
- `web/tools/gerar-famosos.cjs` gera `web/src/data/famosos.json` (com cache bruto em `web/tools/.cache-famosos/`, ignorado no Git) e `docs/roteiro/famosos-revisao.md`.
- `web/src/domain/famosos.ts` ganha `Area`, `Pessoa.area` e `areaDominante(lista, minimo)`.
- `web/src/domain/config.ts` define `MINIMO_AREA = 2`.
- `web/src/brain/scenes/falas-famosos.ts` ganha falas propostas por área e tom (validadas pelo `Guard`), integradas em `web/src/chat/complementos.ts`.

## Pendências (EM ABERTO)
- **Filtro de controvérsia:** decidir se pessoas polêmicas devem ser filtradas na curadoria.
- **Revisão humana:** conferência pelo dono de `docs/roteiro/famosos-revisao.md` e aprovação das falas propostas em `falas-famosos.ts`.
