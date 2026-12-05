# ADR-0030 — Renderização 3D com three.js

- **Status:** Proposto, com uma decisão do dono e suposições (2026-12-03)
- **Autoria:** Decidido por: Anderson apenas no item **DECIDIDO** abaixo; todo o resto é suposição do revisor (Claude Code) aguardando OK ou ponto em aberto. **Nenhum código é autorizado por este ADR**; o spike (`docs/tarefas/fatia-0h-spike-render.md`) depende da aprovação deste ADR e do plano.

## Contexto
Até aqui o visual é 2D: quatro estágios em SVG/PNG simples e originais (`web/public/stages/`, ADR-0008), feitos só para validar a interface. O ADR-0026 já limita as animações a absorção (procriação) e parto, e o ADR-0025 manda esses eventos acontecerem só com o jogador presente. Não existe Next.js ainda (passo 2 da Fatia 0), então não há camada de apresentação formal; o servidor dev (ADR-0017) é um HTML único descartável.

O dono decidiu que o visual passa a ser 3D. Falta decidir o que "3D" obriga em arquitetura: onde fica o código, quem manda em quem, como testar sem GPU e como o "feito por IA" convive com licença e revisão.

## Decisão

### DECIDIDO (Anderson, 2026-12-03)
- O visual do jogo será em **three.js**, com **animações**, "para ficar mais fiel ao jogo", "tudo feito por IA".

### SUPOSIÇÃO (revisor; aguarda OK explícito do dono)
- **S1. Camada separada `web/src/render/`.** `domain/`, `brain/` e `chat/` nunca importam `render/` (regra a acrescentar em `web/tests/architecture.test.ts` quando houver código, com o mesmo teste "a pasta existe, não passa vazio"). O render só **lê** uma `VistaDoBicho`, calculada por função **pura** a partir do estado (estágio, tom físico do ADR-0023, humor do ADR-0014/0015, evento atual). O render nunca decide estado nem chama o `Brain` (ADR-0002).
- **S2. Porta `Renderizador` com três adaptadores:** `three.js`; 2D de reserva (os SVG/PNG já existentes); nulo (testes e ambiente sem GPU). A escolha do adaptador acontece na raiz de composição.
- **S3. "Feito por IA" = código.** Geometria procedural, materiais e clipes de animação escritos em TypeScript pelos agentes, revisáveis no Git; sem editor de modelagem e sem arquivos binários de modelo. Ativos generativos (texturas, arte de conceito) só depois, com procedência e licença registradas num ADR próprio.
- **S4. Animações vindas de eventos já decididos pelo motor:**
  - *Já decididas pelo dono (ADR-0026, 0025):* procriação (absorção), postura (a mãe morre à vista do jogador), eclosão. Morto = pose estática, sem cerimônia (ADR-0023). Evolução continua **sem** animação (ADR-0026).
  - *Propostas novas (pedem OK):* ocioso; fala (boca); reação por humor/raiva; sinais físicos de necessidade (luz, gramado, sede, fome).
- **S5. three.js direto, atrás da porta**; reavaliar `react-three-fiber` quando o Next.js entrar. Carregamento tardio (`import()` dinâmico) para o pacote do three.js não pesar nas telas sem bicho (login, consentimento).
- **S6. Fidelidade = sensação e estrutura do jogo original, nunca o visual dele.** Personagem original (cão vira-lata com rosto humano, ADR-0008); nenhuma imagem, nome ou fala do Seaman.
- **S7. Testes:** função pura "evento → sequência de clipes" com relógio falso, mais mutação manual; nada de teste de pixels; teste de arquitetura da fronteira (S1). O adaptador three.js tem no máximo teste de fumaça, e só se rodar sem GPU (ver Em aberto).

### EM ABERTO
- Destino do código do spike (`ag/spike-render`): entra na `main` como protótipo marcado ou fica só na branch; o que se reaproveita (a fronteira por teste de arquitetura, a porta `Renderizador`, a função de clipes) e o que se joga fora (geometria, `cliente-render.ts`).
- Plataforma-alvo (desktop e/ou celular) e **orçamento de desempenho** (triângulos, texturas, tamanho do pacote, quadros por segundo mínimos).
- Estilo visual.
- **Design do rosto humano** no cão: evitar o efeito perturbador e garantir que não parece uma pessoa real.
- Sincronia da boca com a voz (ADR-0012): TTS sintético hoje não dá sinal de fonema; falas pré-gravadas dão outra opção.
- Acessibilidade: reduzir movimento, alternativa 2D, descrição em texto.
- Se o laboratório do Dia 1 de jogo (terrário, luz, gramado, salamandra, ADR-0021) também vai em 3D.
- Licença e procedência de qualquer ativo gerado.
- Divisão exata do trabalho entre Claude Code e Antigravity (S3 e a regra de branches).
- Teste de fumaça do adaptador three.js em ambiente sem GPU (WebGL ausente no CI).

## Concessões

| Ganhamos | Pagamos |
|---|---|
| Animação viva (procriação, parto, boca) que o 2D estático não dá; alinhado ao que o dono quer | Camada nova (`render/`), porta e três adaptadores para manter |
| Fronteira por teste de arquitetura: o visual não consegue decidir estado | Mais uma regra e uma `VistaDoBicho` para derivar e manter em sincronia com o estado |
| Geometria procedural em código: revisável, versionada, sem binários nem licença de terceiros | Estética limitada ao que primitivas e código alcançam; o rosto humano procedural é difícil de acertar |
| Adaptador 2D de reserva mantém o jogo jogável sem GPU ou com movimento reduzido | Duas formas de arte para manter (SVG/PNG e 3D) |
| Eventos animados vêm do motor (ADR-0025), então o drama é testemunhado de verdade | Animação precisa de duração e fila: o motor aplica um evento por vez; o render não pode atrasar ou duplicar o estado |
| `import()` tardio mantém as telas sem bicho leves | Primeira cena 3D demora a abrir; precisa de tela de carregamento |
| Testar a sequência de clipes como função pura, sem pixels | Não testa o que o jogador vê: um bicho torto passa nos testes e só o dono revisando pega |

## Consequências
- Nova pasta `web/src/render/` só quando houver código aprovado; até lá, nada muda no código.
- `architecture.test.ts` ganha a regra "domain, brain e chat não importam render" no mesmo commit do primeiro arquivo de `render/`.
- `three` entra como dependência de produção (primeira, hoje só há `devDependencies`); versão fixada e licença conferida (MIT) no commit que a instalar.
- A `VistaDoBicho` passa a ser contrato: mudar o estado do motor exige atualizar a função que a deriva.
- Os ADRs 0017 e 0026 ganham uma referência a este ADR, sem mudar o que decidem.

- O spike adiciona `three` (produção) e `esbuild` (devDependency) em `web/package.json`, só na branch `ag/spike-render`. Se o código for descartado, as duas saem junto; não fazem parte do projeto até uma decisão nova.

## Pendências
- **Modelagem T0i (branch `ag/modelagem-dogman`, 2026-12-03): encerrada aqui por decisão do dono ("Parar aqui"), como protótipo descartável.** Defeitos conhecidos, não corrigidos: (1) o Dogman da direita aparece cortado pela borda do palco no `quase-adulto`; (2) o ovo não tem a rachadura do desenho original (só uma sobrancelha borrada); (3) o rosto parece um adesivo ligeiramente destacado do pelo e a barriga tem transições manchadas; (4) números soltos em `rosto.ts` (0,35, 0,45, 0,85, 512 e outros) contra a regra de configuração (ADR-0024); (5) mutantes sobreviventes: máscara oval sempre ativa e ovo com dois olhos (testáveis), mais contorno para dentro, `outputColorSpace`, `colorSpace` da textura e espessura zero do contorno (só detectáveis a olho, sem teste de fumaça de WebGL).
- Aprovação do dono para S1 a S7.
- Respostas às perguntas em aberto, em especial plataforma, orçamento de desempenho e rosto humano, antes de qualquer arte além do spike.
- Spike de validação: `docs/tarefas/fatia-0h-spike-render.md`.
- Revisar `docs/fatia-0-plano.md` para encaixar o render (hoje a Fatia 0 só prevê a imagem `ovo`).
