# T0i — Modelagem procedural do Dogman (ESPECIFICAÇÃO, sem código)

- **Status:** **aprovada pelo dono em 2026-12-03 ("Aprovar e enviar")**; envio ao Antigravity feito pelo dono. A aprovação cobre esta especificação como ponto de partida; as SUPOSIÇÕES das seções 3 a 9 seguem como suposição até o dono ver o resultado. O ADR-0030 continua "Proposto".
- **Natureza:** o resultado é **protótipo descartável por ora** (decisão do dono, 2026-12-03; ADR-0030). Serve para ver se geometria procedural alcança um Dogman bom o bastante.
- **Branch sugerida (SUPOSIÇÃO):** `ag/modelagem-dogman`, a partir de `ag/spike-render` (`a4ae25a`), que já tem `src/render/`, o dev server e o `esbuild`. Um agente por vez.

## 0. DECIDIDO / SUPOSIÇÃO / EM ABERTO
**DECIDIDO (dono):**
- Visual em three.js, com animações, "para ficar mais fiel ao jogo", "tudo feito por IA" (2026-12-03).
- Personagem **original**: vira-lata **caramelo** de rosto humano que vai emergindo por estágio (ADR-0008). Estágios: `ovo`, `larval`, `juvenil`, `quase-adulto`.
- "No estilo de Seaman" = **criatura de rosto humano com tom cômico e perturbador**, nunca cópia do design (ADR-0008).
- Os Dogman têm **antena**, representada de forma só sugerida (ADR-0022). Quantidade inicial: 5.
- Morto = pose estática, sem cerimônia (ADR-0023). Evolução sem animação (ADR-0026).
- 2026-12-03, ao pedir esta modelagem: "uma modelagem no estilo de Seaman" para o Dogman.

**SUPOSIÇÃO (aguarda OK):** tudo o que está nas seções 3 a 9 (medidas, formas, cores, orçamento, estrutura de arquivos, antena no topo da cabeça, variação por semente, expressões).

**EM ABERTO:** plataforma e orçamento de desempenho reais; se o rosto passa no teste de "não perturbador demais / não parece pessoa real" (o dono avalia olhando); onde fica a antena; nome definitivo da criatura.

## 1. O que "estilo de Seaman" significa aqui (e o que é proibido)
Queremos a **sensação**: um bicho de corpo de animal e **rosto humano deadpan**, entediado, úmido, levemente grotesco e engraçado ao mesmo tempo. O efeito vem do **contraste** (corpo fofo de cão, rosto humano sério) e do **olhar pesado**, não de copiar formas.

Proibido (repositório público, "Seaman" é marca registrada):
- Não reproduzir a silhueta, as proporções, os estágios, as cores nem o rosto do Seaman original. Não consultar nem usar imagens dele como referência de modelagem.
- Não basear o rosto em **nenhuma pessoa real** (nem foto, nem celebridade, nem o dono). O rosto é uma **composição genérica e estilizada**, com traços exagerados de desenho animado, para que ninguém se reconheça nele.
- Nenhum nome ou fala do original.

A referência visual é **só a arte original do projeto**: `web/public/stages/ovo`, `larval`, `juvenil` e `quase-adulto` (SVG e PNG). O 3D é o **mesmo personagem** dessas imagens, em volume.

## 2. Referência (o que as 4 imagens mostram; o 3D deve manter)
- **ovo:** ovo creme (`#F6E9D2`) com pintinhas bege, **rachado**: pelo buraco irregular escuro aparece **um olho humano entediado** com sobrancelha grossa marrom.
- **larval (filhote):** cabeça redonda caramelo com **focinho de cão** (nariz preto, boca em "w"), **olhos e sobrancelhas já humanos**, pálpebras pesadas, orelhas caídas marrom-médio, corpo pequeno, barriga creme, rabo curvo.
- **juvenil:** **nariz humano** comprido e **boca humana** (lábios rosados) aparecendo no lugar do focinho; pele do rosto mais clara que o pelo; sobrancelhas franzidas.
- **quase-adulto:** **máscara de rosto humano completa** (oval, bege, testa, olhos, nariz humano, boca de lábios finos curvada para baixo, pintinhas de barba), cercada de pelo caramelo; orelhas grandes e caídas; **coleira vermelha com plaqueta amarela**.
- Cores do SVG: pelo `#D9A066`, orelha `#B87333`, barriga `#F2D2A9`, pele do rosto `#EBC39D`, coleira `#C0392B`, plaqueta `#F4D03F`, contorno `#2B1D14`, íris `#4B2E14`.

## 3. Escala e parâmetros (SUPOSIÇÃO)
- Unidade: **altura do Dogman `quase-adulto` sentado = 1,0**. Origem do modelo: centro da base (entre as patas), eixo Y para cima, frente em +Z.
- Um único gerador `gerarDogman({ estagio, humor, semente })` devolve **dados puros** (vértices, índices, cores, nomes dos pivôs). Estágio e humor entram como **parâmetros contínuos**, não como modelos separados:
  - `humanizacao` por estágio (configurável): `ovo` 0, `larval` 0,35, `juvenil` 0,7, `quase-adulto` 1,0. Ela mistura o **focinho de cão** (0) com a **máscara de rosto humano** (1).
  - `escala` por estágio: `ovo` 0,55; `larval` 0,6; `juvenil` 0,8; `quase-adulto` 1,0.
- Todos os números ficam em uma **configuração validada** (ADR-0024), nunca soltos no código.

## 4. Corpo (SUPOSIÇÃO)
Forma de cão sentado, "boneco": compacto, cabeça grande.
- **Tronco:** elipsoide largo (largura 0,62, altura 0,55, profundidade 0,5) assentado no chão, base achatada. Feito com esfera deformada ou `LatheGeometry` de perfil suave.
- **Barriga/peito:** manchão creme (`#F2D2A9`) na frente do tronco, como região de cor por vértice (sem textura).
- **Pernas da frente:** dois cilindros curtos e grossos (cápsulas) do peito ao chão, com **patas** em elipsoide achatado.
- **Patas de trás:** duas elipsoides grandes de cada lado do tronco (cão sentado), só visíveis em parte.
- **Rabo:** tubo (`TubeGeometry` sobre curva) que sai da base atrás, sobe e **faz uma curva em gancho**, com ponta mais fina. Pivô próprio.
- **Coleira:** anel (`TorusGeometry` achatado) vermelho `#C0392B` no pescoço, com **plaqueta** circular amarela `#F4D03F` na frente. Aparece a partir do `larval`? **No `quase-adulto` sempre; nos outros, decisão do dono (EM ABERTO).**

## 5. Cabeça e orelhas (SUPOSIÇÃO)
- **Cabeça:** esfera ligeiramente achatada em cima e embaixo (largura 0,66, altura 0,6, profundidade 0,58), pelo caramelo. Fica sobre o tronco com leve inclinação para a frente.
- **Orelhas:** duas folhas caídas (formas de gota achatadas, `ExtrudeGeometry` de uma curva com pouca espessura) ligadas nas laterais e no alto da cabeça, marrom-médio `#B87333`. Cada uma com pivô para balançar. Orelhas **grandes** (altura ~0,45), caídas para fora.
- **Antena (SUPOSIÇÃO; local EM ABERTO):** haste curta, fina e flexível (`TubeGeometry`) saindo do **topo da cabeça entre as orelhas**, com ponta em bulbo pequeno, com pivô para oscilar. Representação **apenas sugerida e não anatômica**: parece uma antena, nada além disso. Não modelar nenhuma forma de órgão.

## 6. Rosto humano (a parte que decide se funciona)
O rosto é uma **malha própria**, a "máscara", presa à frente da cabeça, separada do pelo. Ela é uma **grade** (plano subdividido, por exemplo 24 x 32 vértices) **curvada** para acompanhar a cabeça e **deformada por funções** (deslocamento por vértice) para formar:
- **Oval do rosto:** mais alto que largo (largura 0,34, altura 0,46), bordas **suaves** que somem no pelo (cor mistura de `#EBC39D` com o pelo, sem linha dura exceto no contorno cartoon).
- **Testa e arcos das sobrancelhas:** testa ligeiramente saliente.
- **Sobrancelhas:** duas faixas grossas marrom `#6B3F1D` (extrusão de curva), **inclinadas para dentro** (expressão de tédio/irritação), cada uma com pivô.
- **Olhos:** dois olhos **humanos**: globo branco, **íris** `#4B2E14`, pupila preta, brilho pequeno. **Pálpebras superiores pesadas** cobrindo ~35% da íris (marca do personagem: olhar entediado). Piscar por pálpebra que desce (pivô).
- **Nariz humano:** longo e estreito, ponte reta, base com duas narinas pequenas, `#E0AD83`. Mais longo que o de um cão.
- **Boca:** lábios finos `#C25B5B`, comissuras **curvadas para baixo** (mau humor). **Mandíbula** com pivô para abrir (fala). Sem dentes visíveis por ora (decisão posterior).
- **Detalhes de pele:** poros/pintinhas escuros pequenos ao redor do queixo (pontos de cor por vértice), vincos suaves ao lado do nariz (deslocamento leve). Nada de pele realista.
- **Humanização por estágio:** misturar a máscara com o focinho de cão conforme `humanizacao` (seção 3). No `larval` os **olhos e sobrancelhas já são humanos** e o **focinho ainda é de cão** (nariz preto e boca em "w"); no `juvenil` nariz e boca humanos aparecem; no `quase-adulto` a máscara é total.

### Regras para o rosto não virar pesadelo nem retrato
- Proporções de **desenho animado** (cabeça grande, olhos grandes, traços simples). **Nada de fotorrealismo.**
- Contorno escuro **visível** (ver seção 8) e cores chapadas: reduz o efeito "pessoa real".
- Simetria quase total, com **uma pequena assimetria** (uma sobrancelha 5% mais alta) para dar personalidade, sempre derivada da semente.
- Teste do dono: se o rosto lembrar uma pessoa real específica, **reprova**.

## 7. Variação entre os 5 Dogman (SUPOSIÇÃO)
Os 5 iniciais não podem parecer clones. A `semente` (gerada por `Rng` injetado, nunca `Math.random`) varia, dentro de faixas pequenas e configuráveis:
- tom do pelo (±6% de luminosidade), tamanho e ângulo das orelhas (±10%), largura do rosto (±5%), altura das sobrancelhas, curvatura do rabo, **uma mancha** de cor mais escura em um lado.
- Mesma semente ⇒ **mesma geometria** (determinístico, testável).

## 8. Material e estilo de desenho (SUPOSIÇÃO)
Para combinar com a arte 2D original (contorno grosso, cores chapadas):
- `MeshToonMaterial` com **gradiente de 3 degraus gerado em código** (sem arquivo de textura).
- **Contorno** pelo método do casco invertido: cópia da malha com faces voltadas para dentro, escalada +1,5% e cor `#2B1D14`. Espessura configurável.
- Cores por vértice para manchas (barriga, mancha de pelo, pintinhas). **Sem textura baixada, sem imagem.**
- Fallback: `MeshStandardMaterial` se o toon der problema.

## 9. Estados, expressões e pivôs (SUPOSIÇÃO)
Os pivôs (grupos nomeados) permitem animar depois sem refazer o modelo: `raiz`, `corpo`, `cabeca`, `orelhaEsq`, `orelhaDir`, `rabo`, `antena`, `sobrancelhaEsq`, `sobrancelhaDir`, `palpebraEsq`, `palpebraDir`, `mandibula`.

Expressões (`HumorVisual` do render: `neutro`, `curioso`, `irritado`, `cansado`) como **conjuntos de ângulos e deslocamentos nos pivôs**, calculados por função pura:
- `neutro`: sobrancelhas levemente inclinadas, pálpebras a 35%.
- `curioso`: sobrancelha esquerda alta, orelhas para cima ~10°, pálpebras a 15%.
- `irritado`: sobrancelhas muito inclinadas para dentro, pálpebras a 45%, boca mais curvada para baixo.
- `cansado`: pálpebras a 60%, orelhas mais caídas, cabeça inclinada.
- `fala` (para depois): mandíbula abre de 0 a 1.

**Pose `morto`:** tronco **deitado de lado**, olhos fechados (pálpebras a 100%), língua não, orelhas soltas, rabo mole. **Sem animação.** **`ovo`:** ovo creme com rachadura e **o olho humano** aparecendo (seção 2).

## 10. Arquitetura (DECIDIDO pelas regras do projeto; detalhes SUPOSIÇÃO)
- A **geometria é dado puro**, sem importar `three`: `web/src/render/modelo/dogman.ts` (gerador), `rosto.ts` (máscara), `expressoes.ts` (pivôs por humor), `config-modelo.ts` (parâmetros validados), `semente.ts` (variação). Só `adaptador-three.ts` converte esses dados em `BufferGeometry`.
- **Por que:** os testes rodam sem GPU, e a regra "só `adaptador-three.ts` importa `three`" continua valendo.
- `render/` nunca importa `domain/`, `brain/`, `chat/` ou `dev/`; ninguém importa `render/` além do `dev/` (ADR-0030 S1).
- Função nova com CC > 8 não entra; dividir em funções pequenas.

## 11. Testes planejados (escrever primeiro; fast-check com semente fixa e predicado com chaves)
1. **Sem NaN/Infinity:** para qualquer estágio, humor e semente, todo vértice é finito.
2. **Índices válidos:** todo índice de triângulo existe em `vertices`; nenhum triângulo degenerado (área zero).
3. **Determinismo:** mesma entrada ⇒ mesma saída; sementes diferentes ⇒ saídas diferentes.
4. **Orçamento:** número de triângulos ≤ `maxTriangulos` da configuração (suposição inicial: 20.000 por Dogman); nunca estoura em nenhum estágio.
5. **Simetria:** com variação zero, a geometria da cabeça é simétrica em X (tolerância pequena); com variação, a assimetria fica dentro do limite configurado.
6. **Caixa envolvente:** a altura do `quase-adulto` fica em 1,0 ± tolerância e cada estágio respeita sua escala; nenhum vértice abaixo do chão (y < 0) exceto a pose `morto`.
7. **Humanização monotônica:** `ovo < larval < juvenil < quase-adulto`; `humanizacao` fora de [0, 1] é recusada na validação.
8. **Expressões:** cada humor produz conjuntos de ângulos dentro dos limites; `irritado` tem sobrancelhas **mais** inclinadas que `neutro` (comparação de valor), `cansado` tem pálpebras **mais** fechadas que `neutro`.
9. **Fronteira:** `render/modelo/*` não importa `three`; a pasta existe e não está vazia (o teste não passa vazio).
10. **Configuração:** valor ≤ 0, NaN, Infinity e faixa invertida são recusados.
- Nada de teste de pixels.

## 12. Mutantes a plantar (mutação manual: plantar, ver o teste falhar, restaurar, `md5` contra `git show HEAD:arquivo`, em cópia `git worktree add ../rev HEAD`)
- Trocar `<=` por `<` no limite de triângulos; remover a validação de `humanizacao`; inverter o sinal de X numa metade da cabeça (quebra a simetria); usar `Math.random` na variação; trocar a ordem de estágios; escala do `quase-adulto` diferente de 1; `irritado` com a inclinação do `neutro`; remover o `maxTriangulos`; deixar um índice fora do intervalo; `import "three"` plantado em `dogman.ts`.
- Relatar sobreviventes e se são equivalentes. O revisor (Claude Code) planta mutantes próprios depois.

## 13. Critério de pronto, em termos do que o dono vê
No dev server (`http://127.0.0.1:3030/?render=3d&estagio=quase-adulto&humor=irritado&semente=3`):
- Vê o Dogman em volume, **girando** (arrastar com o mouse gira a câmera; implementar sem importar de `three/examples`), com o rosto humano deadpan, coleira e antena.
- Troca `estagio` entre os 4 e vê o rosto **emergir** (ovo → olho; larval → focinho de cão com olhos humanos; juvenil → nariz e boca humanos; quase-adulto → máscara completa).
- Troca `humor` entre os 4 e vê a expressão mudar.
- Troca `semente` e vê **indivíduos diferentes**.
- `?render=2d` continua mostrando as imagens atuais; `npm test` e `npm run typecheck` verdes; saída real colada em `## Resultado`.
- **Pergunta ao dono:** o rosto é engraçado e perturbador na medida certa, ou perturbador demais? Parece alguém real? (Se sim, reprova.)

## 14. O que NÃO entra
Boca sincronizada com a voz; animações (ocioso, absorção, parto); laboratório; Next.js; texturas, imagens, modelos importados (glTF/OBJ/FBX), ativos gerados por IA; qualquer referência ao Seaman original; ligação com `colonia.ts`/`vida.ts`/`handleTurn`/`Brain`; otimização além do orçamento; celular; push.

## 15. Riscos
- **Rosto procedural pode sair feio.** O risco principal; por isso a especificação é detalhada e há critério de olho do dono. Se não passar, o plano B é rosto em **textura desenhada em código** (canvas) sobre a máscara.
- **Efeito "pessoa real".** Mitigado pelas regras da seção 6.
- **Orçamento de desempenho** (5 Dogman com contorno duplicam as malhas): verificar quadros por segundo no navegador e reportar.
- **Excesso de escopo:** vira "o jogo". Limite duro na seção 14.

## Prompt para o Antigravity (enviar só depois da aprovação do dono)
```text
Você é o Antigravity no repositório seaman2030 (D:\UNIFOR\Clones Github\seaman2030). Dono: Anderson. Idioma: português do Brasil. Leia AGENTS.md, CLAUDE.md, docs/HANDOFF.md (seções 13 e 14), docs/adr/0008, 0020, 0026, 0030 e docs/tarefas/t0i-modelagem-dogman.md INTEIRO. Olhe também web/public/stages/*.png (a arte original do personagem, que o 3D deve seguir).

TAREFA: T0i, modelagem procedural do Dogman. Protótipo DESCARTÁVEL por ora.
BRANCH: `ag/modelagem-dogman` a partir de `ag/spike-render` (a4ae25a). Sem git push. Um commit por etapa, mensagem "T0i.x: ...", com Co-Authored-By.

REGRAS DURAS
- O personagem é ORIGINAL (cão vira-lata caramelo com rosto humano). É PROIBIDO usar imagens, formas, proporções, nome ou falas do Seaman original, ou basear o rosto em qualquer pessoa real. Rosto = composição genérica de desenho animado.
- A geometria é DADO PURO em web/src/render/modelo/ (sem importar "three"); só web/src/render/adaptador-three.ts converte para three. Nada de modelo importado, textura baixada ou ativo gerado.
- Todos os números em configuração validada (ADR-0024), nada solto no código. Aleatoriedade só por Rng injetado (semente), nunca Math.random nem Date.
- Nenhuma função nova com CC > 8 (`cd web && node tools/complexidade.cjs`). Nada de teste de pixels. fast-check com semente fixa e predicado com chaves.

ETAPAS
A) Testes primeiro (vermelhos): os 10 testes da seção 11 do documento.
B) Código mínimo para passar: gerador, máscara do rosto, expressões, configuração, semente (seção 10).
C) Integração: adaptador-three converte os dados em BufferGeometry com material toon + contorno por casco invertido (seção 8); dev server aceita ?estagio= &humor= &semente= e rotação por arrastar (sem importar de three/examples). ?render=2d continua igual.
D) Mutação manual dos mutantes da seção 12 em cópia (`git worktree add ../rev HEAD`), md5 conferido contra `git show HEAD:arquivo`. Relate sobreviventes e se são equivalentes.
E) Preencha "## Resultado" do documento com saída REAL colada de `npm test`, `npm run typecheck` e `node tools/complexidade.cjs`, a tabela de mutantes e o que o dono deve ver no navegador (seção 13). Se puder, descreva o que você vê em cada estágio, e diga honestamente onde o rosto ficou feio.

Se algo contradisser um ADR ou ficar ambíguo, PARE e pergunte; não decida sozinho. Não escreva nada fora desta tarefa.
```

## Resultado
(preencher na entrega)
