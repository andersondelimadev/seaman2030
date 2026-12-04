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
   - **Sem ditadores / figuras não controversas (DECIDIDO pelo dono):** nada de ditadores; apenas figuras famosas não controversas.
2. **Coleta offline via Wikidata (CC0) e filtro de controvérsia:**
   - O script offline `web/tools/gerar-famosos.cjs` consulta o endpoint SPARQL da **Wikidata** (dados estruturados da Wikipedia sob licença **CC0**), uma vez na geração.
   - O jogo **não** consulta rede em tempo de execução (`domain/` permanece puro e determinístico).
   - **Candidatos e corte (`CANDIDATOS_POR_DATA = 15`, SUPOSIÇÃO):** o script busca até **`15` candidatos** mais notórios por data (ordenados por sitelinks decrescente, desempate por QID crescente) e aplica o filtro (`web/tools/lib/filtro-famosos.cjs`) **antes** de cortar em `3`. Se sobrarem menos de `3`, a data fica menor (nunca preenche com rejeitados).
   - **Critérios automáticos do filtro (`avaliarFamoso`, SUPOSIÇÃO):** rejeita quando:
     - **(a)** possui qualquer valor em `convicted of` (`P1399`) ou em `charge` / acusação formal (`P1595`);
     - **(b)** pertence a partido político (`P102`) ou organização (`P463`) nazista, fascista ou terrorista (`Q7320` Nazi Party, `Q139596` National Fascist Party, `Q2376126` Republican Fascist Party, `Q106547186` Revolutionary Fascist Party, `Q601211` Fasci Italiani di Combattimento, `Q631205` German Workers' Party, `Q164866` National Socialist Freedom Movement, `Q44687` Schutzstaffel, `Q43250` Gestapo, `Q150793` Sturmabteilung, `Q153559` SD-Hauptamt, `Q1330482` Grand Council of Fascism, `Q34490` Al-Qaeda — nota: `Q7167` na Wikidata é `colonialism`, não Partido Nazista — ou rótulo contendo `nazi` / `fascis` / `al-qaeda`);
     - **(c)** alguma ocupação (`P106`) ou cargo (`P39`) está no mapa fixo de QIDs bloqueados confirmados ao vivo na Wikidata em 2026-12-04 (`Q183318` Dictator/ditador, `Q973658` Caudillo/caudilho, `Q12414919` terrorist/terrorista, `Q21512362` jihadist/Jihadista, `Q2159907` criminal/criminoso, `Q484188` serial killer/assassino em série, `Q11075015` war criminal/criminoso de guerra, `Q134499738` Holocaust perpetrator, `Q162312` Reichsführer-SS, `Q56543065` General Emir of Al-Qaeda — corrigindo os 6 QIDs errados anteriores: `Q1049365` NGC 2491, `Q154549` carpenter, `Q207978` consul, `Q2354032` Straulino, `Q18074503` installation artist e `Q10715740` família), **ou** qualquer rótulo EN/PT de `P106`/`P39` (minúsculas, sem acento) contém uma das palavras-chave de **`PALAVRAS_BLOQUEADAS_CARGO_OCUPACAO`** (`perpetrator`, `terroris`, `war criminal`, `criminoso de guerra`, `dictator`, `ditador`, `genocid`, `nazi`, `fascis`, `collaborator`, `colaboracion`, `serial killer`, `assassino em serie`, `murderer`);
     - **(d)** a área está em **`EXCLUIR_AREAS = ["politica"]`** (SUPOSIÇÃO configurável);
     - **(e)** o `QID` ou o `nome` está em `web/src/data/famosos-bloqueados.json` (lista mantida pelo dono; **vence qualquer outra regra**).
   - As `20` datas já curadas pelo dono em `web/src/data/famosos.json` têm `nome`, `ano` e `ocupacao` preservados intactos; o script passa cada entrada curada pelo filtro e lista no relatório `docs/roteiro/famosos-revisao.md` as que seriam rejeitadas (com motivo) para o dono decidir.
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
   - **SUPOSIÇÃO:** `EXCLUIR_AREAS = ["politica"]` e `CANDIDATOS_POR_DATA = 15` (constantes configuráveis).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| `366` datas populadas sem digitação manual | Dados da Wikidata podem estar errados ou incompletos (a conferir pelo dono no relatório) |
| Licença CC0 da Wikidata sem exigência de atribuição | Dependência de um serviço externo apenas no script de geração offline |
| Comentário de área determinístico e puro (`areaDominante`) | Viés de notoriedade: ordenação por número de sitelinks favorece anglófonos |
| Bloqueio automático de ditadores, condenados (`P1399`) e área política antes do corte em 3 | Filtro é heurístico (não garante ausência total de controvérsia); algumas datas podem ficar com menos de 3 nomes e o dono precisa manter `famosos-bloqueados.json` |

## Consequências
- `web/tools/gerar-famosos.cjs` e `web/tools/lib/filtro-famosos.cjs` geram `web/src/data/famosos.json` (com cache bruto em `web/tools/.cache-famosos/`, ignorado no Git) e `docs/roteiro/famosos-revisao.md` (incluindo tabela de excluídos).
- `web/src/data/famosos-bloqueados.json` guarda bloqueios explícitos do dono.
- `web/src/domain/famosos.ts` ganha `Area`, `Pessoa.area` e `areaDominante(lista, minimo)`.
- `web/src/domain/config.ts` define `MINIMO_AREA = 2`.
- `web/src/brain/scenes/falas-famosos.ts` ganha falas propostas por área e tom (validadas pelo `Guard`), integradas em `web/src/chat/complementos.ts`.

## Pendências (EM ABERTO)
- **Filtro heurístico:** o filtro automático não garante ausência de controvérsia; **a revisão do dono em `docs/roteiro/famosos-revisao.md` continua obrigatória**, inclusive sobre as entradas curadas que caem na área `"politica"`.
- **Aprovação de falas:** aprovação das falas propostas em `falas-famosos.ts`.

## Atualização T26.5.1 (DECIDIDO por Anderson, 2026-12-04)
- **Bloqueios explícitos do dono (`famosos-bloqueados.json`):** além de `Heinrich Himmler` (`Q43067`) e `Osama bin Laden` (`Q1317`), bloqueados os 10 nomes de alto risco com QIDs conferidos ao vivo (`Andrew Tate` `Q18637166`, `Mao Tsé-Tung` `Q5816`, `Muammar al-Gaddafi` `Q19878`, `Ruhollah Khomeini` `Q38823`, `Robert Mugabe` `Q10707`, `Aleksandr Lukashenko` `Q2866`, `Gurbanguly Berdimuhammedow` `Q57530`, `Qassem Soleimani` `Q892014`, `Leni Riefenstahl` `Q55415`, `Mia Khalifa` `Q18735049`).
- **Remoção do campo `ocupacao` ("só a `area`"):** o campo `ocupacao` foi removido de `Pessoa` (`web/src/domain/famosos.ts`), de `web/src/data/famosos.json` (inclusive das 20 curadas, mantendo `nome`, `ano`, `area` e `brasil?`) e das falas em `web/src/brain/scenes/falas-famosos.ts`. As 6 falas de famosos passam a usar a tabela configurável e validada `EXPRESSOES_AREA` (ADR-0024), com `"outros"` mapeado para expressão neutra (`"figura conhecida"`).
- **Nota sobre ADR-0018:** o ADR-0018 citava `{ocupacao}` nos modelos de fala; passa a valer `area` / `EXPRESSOES_AREA` conforme esta decisão do dono em 2026-12-04.
