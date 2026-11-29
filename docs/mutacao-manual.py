import subprocess
M = [
 ("limite: > vira >= nas palavras", "src/domain/input.ts", "text.split(\" \").length > limits.maxWords", "text.split(\" \").length >= limits.maxWords"),
 ("limite: > vira >= nos caracteres", "src/domain/input.ts", "Array.from(text).length > limits.maxChars", "Array.from(text).length >= limits.maxChars"),
 ("invisível é apagado em vez de virar espaço", "src/domain/input.ts", '.replace(/[\\p{Cf}\\p{Cc}]/gu, " ")', '.replace(/[\\p{Cf}\\p{Cc}]/gu, "")'),
 ("sem normalização NFKC", "src/domain/input.ts", '.normalize("NFKC")', ''),
 ("leitura: volta o bug do substring 'cansad'", "src/domain/reader.ts", "t.some((w) => NEG.has(w))", "t.some((w) => [...NEG, 'cansad'].some((n) => w.includes(n)))"),
 ("leitura: ofensa perde prioridade", "src/domain/reader.ts", 'if (t.some((w) => OFENSA.has(w))) return "ofensivo";', ""),
 ("leitura: 'não sei' vira discordância", "src/domain/reader.ts", 'if (INCERTEZA.some((i) => frase.includes(` ${i} `))) return "incerto";', ""),
 ("sorteio: repete a última fala", "src/domain/rng.ts", "items.filter((i) => i.fala !== avoid)", "items.filter(() => true)"),
 ("sorteio: ignora os pesos", "src/domain/rng.ts", "r -= item.peso;", "r -= 1;"),
 ("payload: não limpa a mensagem", "src/domain/payload.ts", "mensagem: limparTexto(entrada.mensagem),", "mensagem: entrada.mensagem,"),
 ("payload: não limpa o apelido", "src/domain/payload.ts", "apelido: limparTexto(entrada.apelido),", "apelido: entrada.apelido,"),
 ("payload: deixa fato vazar", "src/domain/payload.ts", "entrada.fatos.filter((f) => limparTexto(f) === f)", "[...entrada.fatos]"),
 ("limpeza: esquece e-mail falado", "src/domain/patterns.ts", ".replace(EMAIL_FALADO, REMOVIDO)", ""),
 ("limpeza: esquece e-mail escrito", "src/domain/patterns.ts", ".replace(EMAIL, REMOVIDO)", ""),
 ("limpeza: esquece link escrito", "src/domain/patterns.ts", ".replace(LINK_ESCRITO, REMOVIDO)", ""),
 ("limpeza: esquece link falado", "src/domain/patterns.ts", ".replace(LINK_FALADO, REMOVIDO)", ""),
 ("guard: deixa passar símbolos de voz", "src/domain/guard.ts", "if (SIMBOLO.test(fala))", "if (false)"),
 ("guard: deixa passar link", "src/domain/guard.ts", "if (temLink(fala))", "if (false)"),
 ("guard: deixa passar e-mail", "src/domain/guard.ts", "if (temEmail(fala))", "if (false)"),
 ("guard: limite 280 vira >=", "src/domain/guard.ts", "Array.from(fala).length > maxChars", "Array.from(fala).length >= maxChars"),
 ("reserva: timeout não cancela a LLM", "src/brain/fallback.ts", "controller.abort();", ""),
 ("reserva: Guard desligado", "src/brain/fallback.ts", "if (guard.ok) resposta", "if (true) resposta"),
 ("reserva: sem timeout", "src/brain/fallback.ts", "Promise.race([this.primary.reply(input, { signal: controller.signal }), timeout])", "this.primary.reply(input, { signal: controller.signal })"),
 ("reserva: erro da LLM vaza para o jogador", "src/brain/fallback.ts", "return this.fallback.reply(input);", "throw new Error('quebrou');"),
 ("reserva: 429 não é reconhecido", "src/brain/fallback.ts", "status === 429", "status === 0"),
 ("chat: chama o Brain mesmo com entrada inválida", "src/chat/handleTurn.ts", "if (!check.ok) return { avancou: false, fala: REFUSAL_LINE };", "if (!check.ok) { await deps.brain.reply({ apelido: '', mensagem: '', fatos: [] }); return { avancou: false, fala: REFUSAL_LINE }; }"),
 ("chat: aceita ultimaFala do cliente", "src/chat/handleTurn.ts", "ultimaFala: estado.ultimaFala }", "ultimaFala: (input as any).ultimaFala ?? estado.ultimaFala }"),
 ("chat: pula o envelope seguro", "src/chat/handleTurn.ts", "const payload = buildLlmPayload({ apelido: input.apelido, mensagem: check.text, fatos: estado.fatos ?? [] });", "const payload = { apelido: input.apelido, mensagem: check.text, fatos: [...(estado.fatos ?? [])] };"),
 ("arquitetura: domain importa brain", "src/domain/input.ts", "", 'import "../brain/brain";'),
 ("arquitetura: brain importa infra", "src/brain/scripted.ts", "", 'import "../infra/supabase";'),
 ("arquitetura: brain importa o perfil", "src/brain/brain.ts", "", 'import "../domain/profile";'),
 ("arquitetura: chat importa infra", "src/chat/handleTurn.ts", "", 'const x = await import("../infra/db");'),
 ("roteiro: fala com link na cena", "src/brain/scenes/exemplo-trabalho.ts", 'neutra: "Hm. Continue."', 'neutra: "Veja www.x.com"'),
]
res=[]
for nome, arq, a, b in M:
    orig=open(arq).read()
    if a=="":
        novo=orig+"\n"+b+"\n"
    elif a not in orig:
        res.append(("TRECHO?",nome)); continue
    else:
        novo=orig.replace(a,b,1)
    open(arq,"w").write(novo)
    r=subprocess.run(["npx","vitest","run"],capture_output=True,text=True)
    open(arq,"w").write(orig)
    res.append(("PEGO" if r.returncode!=0 else "SOBREVIVEU",nome))
for s,n in res: print(f"{s:11} {n}")
print(sum(1 for s,_ in res if s=="PEGO"),"de",len(res),"pegos")
