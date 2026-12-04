# Fatia 0h — Spike de renderização 3D (PLANO, sem código)

- **Status:** rascunho; código do spike **descartável por ora** (decisão do dono, 2026-12-03; ver ADR-0030). Revisão do Claude Code: aprovado com ressalvas (o absorvido reaparece depois da animação; falta o ocioso). A T0h.2 de correção **não foi enviada**. **Depende da aprovação do ADR-0030 e deste plano pelo dono.** Nenhum código antes disso. Não faz parte do `docs/fatia-0-plano.md` aprovado; entra só com OK explícito.
- **Branch sugerida (suposição):** `cc/spike-render` (Claude Code) ou `ag/spike-render` (Antigravity). Um agente só, um arquivo por vez. Quem envia a tarefa a cada agente é o dono.

## Objetivo mínimo (SUPOSIÇÃO; o dono ajusta)
Provar, no servidor dev local (`http://127.0.0.1:3030`, ADR-0017), que a arquitetura do ADR-0030 funciona de ponta a ponta com o mínimo de arte:
1. Um **Dogman provisório** em geometria procedural (primitivas de three.js, sem arquivo de modelo, sem textura baixada), em pose **ociosa** animada (respiração/balanço leve).
2. Uma **animação de procriação (absorção)** disparada por um **evento simulado** (botão ou rota de debug no servidor dev; nenhuma ligação com `colonia.ts` real).
3. A fronteira arquitetural sob teste: o render só lê uma `VistaDoBicho` e nenhum módulo de `domain/`, `brain/` ou `chat/` importa `render/`.

## Critério de pronto, em termos do que o dono vê
- Abre `http://127.0.0.1:3030`, vê um bicho 3D parado respirando, sem erro no console.
- Clica no botão "simular absorção" e vê **dois** bichos: um se aproxima do outro, a animação de absorção roda do início ao fim, o absorvido some e o absorvedor fica. Duração e sequência claras o bastante para ele dizer "isso é a procriação" ou "isso está errado".
- Clica de novo durante a animação: **nada duplica nem trava** (o evento é enfileirado ou ignorado; ver teste 3).
- Abre com o adaptador **2D de reserva** (parâmetro de URL ou flag) e vê a imagem `ovo`/`larval` estática no lugar, sem three.js carregado.
- `npm test` e `npm run typecheck` verdes, saída mostrada. `node tools/complexidade.cjs`: nenhuma função nova com CC > 8.
- O dono responde por escrito: o rosto/forma é aceitável como ponto de partida? (O spike **não** resolve o rosto humano; só mostra o que geometria procedural alcança.)

## Estrutura prevista (SUPOSIÇÃO)
```
web/src/render/
  vista.ts        VistaDoBicho e funcao pura estado -> vista (sem three.js)
  clipes.ts       funcao pura evento -> sequencia de clipes (duracao, partes), relogio injetado
  porta.ts        interface Renderizador
  adaptador-null.ts
  adaptador-2d.ts
  adaptador-three.ts   unico arquivo que importa "three"; carregado por import() dinamico
web/src/dev/      botao e rota de evento simulado (descartavel, junto do servidor dev)
```
Só `adaptador-three.ts` importa `three`. Só `dev/` importa `render/`.

## Testes planejados (escrever primeiro)
1. **Fronteira (arquitetura):** `domain`, `brain` e `chat` não importam `render`; e só `adaptador-three.ts` importa `three`. Pasta `render/` existe (não passa vazio).
2. **`estado -> vista`** (propriedade, `fast-check`, semente fixa, predicado com chaves): sempre devolve vista válida; mesmo estado, mesma vista; `morto` gera pose estática e nenhum clipe; estágio exibido nunca regride (ADR-0026) se a vista receber `estagioMaximo`.
3. **`evento -> clipes`** com relógio falso: absorção produz a sequência esperada com durações somando o total configurado; **fronteiras:** instante exatamente no fim do último clipe termina, um milissegundo antes ainda roda; segundo evento durante a animação é enfileirado e não sobrepõe (um por vez, em linha com o ADR-0025); duração zero ou negativa é recusada na validação da configuração.
4. **Duração e sequência configuráveis** (ADR-0024): valores vêm de configuração, não de constante fixa; validação estrita no mesmo padrão de `config.ts`.
5. **Adaptador nulo:** registra as chamadas recebidas; serve de espião para os testes 3 e 6.
6. **Troca de adaptador:** com o adaptador 2D e com o nulo, o mesmo fluxo de eventos termina sem exceção e sem importar `three` (verificado por teste de importação, não por pixels).
7. **Fumaça do adaptador three.js:** só se der para rodar sem GPU (ver riscos); se não der, fica manual e registrado como "não testado automaticamente".
- Nada de teste de pixels.

## Mutantes planejados (mutação manual obrigatória; plantar, ver falhar, restaurar, md5 contra `git show HEAD:arquivo`, em cópia `git worktree add ../rev HEAD`)
- `clipes.ts`: trocar `<` por `<=` no fim do clipe; somar durações com um clipe a menos; sobrepor eventos (remover a fila); remover a recusa de duração ≤ 0; trocar a ordem dos clipes.
- `vista.ts`: `morto` gerando clipe; estágio regredindo; vista dependendo de `Math.random` ou `Date`.
- Arquitetura: plantar `import ... from "../render/..."` em um arquivo de `domain/` e mostrar o teste 1 falhando; plantar `import "three"` em `vista.ts`.
- Adaptador nulo: espião que não registra (teste 3 deve falhar).
- Relatar sobreviventes e dizer se são equivalentes. Se o revisor for o mesmo agente que escreveu, o outro agente planta os mutantes dele (quem escreve não é o único revisor).

## Riscos
- **WebGL no CI e em ambientes sem GPU:** o adaptador three.js pode não ser testável automaticamente; o teste de fumaça pode ficar manual.
- **Rosto humano procedural:** pode sair feio ou perturbador; o spike não tenta resolver, só mede.
- **Peso do pacote:** `three` é grande; o `import()` tardio precisa de verificação do tamanho carregado.
- **Servidor dev é HTML único:** sem bundler, importar `three` exige `importmap`/CDN ou um passo de build; isso é decisão técnica que o spike precisa tomar e registrar. **CDN em página que o jogador abre é dependência externa e fere a regra de nada de rede em jogo; preferir arquivo local servido pelo servidor dev.** Em aberto.
- **Sincronia de duração:** o motor decide o instante do evento; se a animação durar mais que o intervalo entre eventos, a fila cresce. Precisa de política (um por vez, ADR-0025).
- **Escopo:** é fácil o spike virar o jogo. Limite duro abaixo.

## O que NÃO entra
- Qualquer ligação com `colonia.ts`, `vida.ts`, `handleTurn`, `Brain` ou persistência; o evento é simulado.
- Boca/fala, sincronia com voz, reação por humor, sinais de necessidade, laboratório, terrário, morte animada, evolução animada.
- Next.js, react-three-fiber, login, Supabase.
- Texturas, ativos generativos, modelos baixados, qualquer imagem do Seaman original.
- Otimização de desempenho, acessibilidade completa (apenas o fallback 2D), celular.
- Push.

## Perguntas que o dono precisa responder antes de aprovar
1. A absorção do spike é a que ele imagina (um Dogman aproxima a antena do outro, o outro some)? Ou ele descreve a cena em uma frase antes de codificar?
2. Plataforma-alvo (desktop primeiro?) e uma meta mínima de quadros por segundo.
3. Aceita o fallback 2D como parte do spike?
4. Quem executa: Claude Code ou Antigravity (e o outro revisa)?

## Resultado
(preencher na entrega: saídas reais de `npm test`, `npm run typecheck`, `node tools/complexidade.cjs`, tabela de mutantes plantados x pegos, sobreviventes e se são equivalentes, o que o dono viu no navegador.)
