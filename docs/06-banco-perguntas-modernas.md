> Aviso: este documento descreve o desenho ANTERIOR (21 dias, Dia 1 = ovo, finais não punitivos). O desenho vigente está nos ADRs 0021 a 0023 e em docs/dias/plano-22-dias.md. Onde houver conflito, valem os ADRs.

# 06 — Banco de Perguntas Modernizadas

Volta para [PLANNING.md](../PLANNING.md). Guia de voz e estrutura de check-in em [02-roteiro-dialogos.md](02-roteiro-dialogos.md). Justificativa de por que trabalho/saúde é o eixo certo em [00-pesquisa-referencia.md](00-pesquisa-referencia.md).

## Como usar este banco

Isto **não é um roteiro fixo** — é o material-fonte que alimenta o prompt do LLM (junto com a personalidade e a memória, ver [04-arquitetura-tecnica.md](04-arquitetura-tecnica.md#3-prompt-de-personalidade)) para gerar check-ins variados dentro de cada tema, sem repetir a mesma pergunta do mesmo jeito duas vezes. Cada bloco abaixo é liberado por ato (mesma lógica de "sets" progressivos do jogo original, documentada em [00-pesquisa-referencia.md](00-pesquisa-referencia.md)), mas os temas em si são **novos**, pensados para 2026: trabalho remoto/híbrido, cultura do sempre-online, redes sociais, apps de saúde, IA no trabalho, economia de bicos.

Todas as perguntas abaixo são exemplos — o LLM deve variar a redação mantendo o tema e o tom (ver [guia de voz](02-roteiro-dialogos.md#guia-de-voz-do-personagem)).

---

## Ato 1 (Dias 2–7) — O básico do cotidiano

**Sono e telas**
- Você dormiu com o celular do lado ou ele dorme em outro cômodo, tipo um adulto de responsabilidade?
- Quanto tempo depois de acordar seu polegar já estava rolando alguma coisa?

**Trabalho remoto/híbrido**
- Hoje você "foi trabalhar" ou só trocou de aba na mesma cadeira?
- Teve reunião hoje que podia ter sido uma mensagem de três palavras?

**Cafeína e alimentação corrida**
- Você almoçou olhando pra comida ou olhando pra tela?
- Quantos cafés é "café de verdade" e quantos é só combustível de emergência?

**Notificações**
- Quantas vezes seu celular vibrou hoje só pra te avisar de nada importante?
- Você desliga notificação de trabalho depois de um certo horário, ou isso é ficção científica pra você?

---

## Ato 2 (Dias 8–14) — Camadas mais fundas, com memória

**Cultura do sempre-online**
- Aquele negócio de "não preciso responder hoje, mas vou responder mesmo assim" — isso é ontem, hoje, ou todo dia?
- Se seu chefe manda mensagem às 23h, você responde na hora ou finge que já estava dormindo?

**Economia de bicos / múltiplos trabalhos**
- Quantos "trampos" você tem rodando ao mesmo tempo essa semana?
- Esse extra que você faz nas horas vagas — ainda é hobby ou já virou segundo emprego disfarçado?

**Comparação social**
- Rolou feed hoje e se comparou com alguém que "parece" estar muito melhor de vida?
- Você posta o dia bom ou só o dia que parece bom?

**Saúde mental (normalizada, sem tom clínico)**
- Você tem alguém de verdade pra desabafar, ou eu sou o mais próximo disso essa semana?
- Terapia: você já tentou, tá tentando, ou é aquele "ano que vem eu começo"?

**Apps e métricas de saúde**
- Seu relógio/celular te disse quantos passos você não deu hoje?
- Você se sente culpado quando o app de sono te dá uma nota ruim, tipo ele fosse seu professor?

**Desengajamento silencioso**
- Teve algum dia essa semana que você fez o mínimo no trabalho de propósito, só pra sobreviver até sexta?
- Reunião de hoje: você estava presente ou só com a câmera ligada?

---

## Evento de Virada (Dias 10–12)

Tema livre, dependente do padrão detectado (ex.: menções repetidas a trabalhar de madrugada, pular refeições, dizer "estou bem" de forma automática) — ver gatilho e exemplo completo em [02-roteiro-dialogos.md](02-roteiro-dialogos.md#evento-de-virada-dias-10–12). Este momento não usa perguntas do banco — é escrito sob medida a partir da memória acumulada do jogador.

---

## Ato 3 (Dias 15–20) — Reflexão e valores

**IA no trabalho**
- Você usa alguma IA pra fazer parte do seu trabalho hoje em dia? Isso te deixa mais livre ou só mais rápido pra fazer mais coisa?
- Já teve medo de que essa IA que te ajuda também seja a mesma que um dia não vai precisar mais de você?

**Definição pessoal de sucesso**
- Se ninguém mais visse o que você faz, você ainda acharia que valeu a pena o esforço dessa semana?
- O que você chamaria de "um bom dia de trabalho" se ninguém estivesse de olho em produtividade?

**Solidão em meio à hiperconexão**
- Você fala com quantas pessoas por mensagem por dia... e com quantas cara a cara?
- Teve algum dia essa semana que você se sentiu sozinho no meio de um monte de notificação?

**Cuidado à distância (pais, família)**
- Você mora perto ou longe de quem te criou? Como é cuidar de alguém de longe, se é o seu caso?
- Última vez que você ligou (ligou de verdade, não mensagem) pra alguém da sua família foi quando?

**Descanso de verdade vs. descanso performático**
- Seu último dia de folga foi descanso ou foi só trabalho disfarçado de lazer (responder mensagem "rapidinho")?
- Você descansa pra você, ou descansa pra postar que descansou?

**Streaming e fuga**
- Quantas horas de tela essa semana foram realmente escolha sua, e quantas foram só "não tinha mais energia pra nada além disso"?
- Última série/vídeo que você assistiu foi porque queria, ou porque estava exausto demais pra escolher outra coisa?

**Relacionamentos e presença**
- Se você tem alguém, quanto tempo de verdade (sem celular do lado) vocês passaram juntos essa semana?
- App de namoro, se for o seu caso: é uma ferramenta ou já virou outro trabalho não remunerado?

**Herança de hábitos**
- Algum hábito de trabalho seu você reconhece que pegou de algum dos seus pais? Bom ou ruim?
- Você quer repetir o jeito que as pessoas que te criaram trabalhavam, ou quer fazer diferente?

---

## Nota de produção

Este banco deve crescer ao longo da produção — cada novo tema adicionado precisa passar pelo filtro de tom de [01-narrative-design.md](01-narrative-design.md#6-tom-e-limites-diretriz-para-todo-roteiro): concreto, nunca numérico tipo escala 1–10, nunca condescendente, nunca com cara de formulário de RH.
