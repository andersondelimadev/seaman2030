import subprocess
H="src/domain/humor.ts"; T="src/chat/handleTurn.ts"
M=[
 ("humor: sem teto (passa de 3)",H,"Math.min(MAX_RAIVA, raivaValida(humor.raiva) + 1)","raivaValida(humor.raiva) + 1"),
 ("humor: teto vira 4",H,"export const MAX_RAIVA = 3;","export const MAX_RAIVA = 4;"),
 ("humor: acerto não zera",H,"if (apropriada) return { raiva: 0 };","if (apropriada) return { raiva: raivaValida(humor.raiva) };"),
 ("humor: erro não sobe",H,"raivaValida(humor.raiva) + 1)","raivaValida(humor.raiva) + 0)"),
 ("humor: NaN não é tratado",H,"if (Number.isNaN(raiva)) return 0;",""),
 ("humor: negativo não é ajustado",H,"Math.max(0, Math.trunc(raiva))","Math.trunc(raiva)"),
 ("humor: decimal não é truncado",H,"Math.trunc(raiva)","raiva"),
 ("humor: espera ignorada (tudo apropriado)",H,"scene.espera === undefined || scene.espera.includes(leitura)","true"),
 ("humor: espera vazia vira aceita",H,"scene.espera === undefined || scene.espera.includes(leitura)","!scene.espera || scene.espera.length === 0 || scene.espera.includes(leitura)"),
 ("humor: repetição ignora o nível",H,"scene.repete?.[nivel - 1]","scene.repete?.[0]"),
 ("humor: repetição sem a pergunta",H,"? `${prefixo} ${scene.abertura}` : scene.abertura;","? prefixo : scene.abertura;"),
 ("humor: nível 0 não vira 1",H,"Math.max(1, raivaValida(raiva))","raivaValida(raiva)"),
 ("chat: Brain chamado mesmo com resposta inapropriada",T,"if (deps.scene && !respostaApropriada(deps.scene, readAnswer(check.text))) {","if (deps.scene && !respostaApropriada(deps.scene, readAnswer(check.text))) {\n    await deps.brain.reply({ apelido: input.apelido, mensagem: check.text, fatos: [] });"),
 ("chat: inapropriada não afeta a raiva",T,"const humor = proximoHumor(humorAtual, false);","const humor = humorAtual;"),
 ("chat: entrada inválida muda a raiva",T,"return { avancou: false, fala: REFUSAL_LINE, humor: humorAtual };","return { avancou: false, fala: REFUSAL_LINE, humor: proximoHumor(humorAtual, false) };"),
 ("chat: aceita humor do cliente",T,"const humorAtual = normalizarHumor(estado.humor);","const humorAtual = normalizarHumor((input as any).humor ?? estado.humor);"),
 ("chat: estado sem normalizar",T,"const humorAtual = normalizarHumor(estado.humor);","const humorAtual = (estado.humor ?? { raiva: 0 }) as Humor;"),
 ("chat: apropriada não zera a raiva",T,"humor: proximoHumor(humorAtual, true) };","humor: humorAtual };"),
 ("chat: leitura errada no gate (sempre vago)",T,"readAnswer(check.text)","readAnswer('')"),
 ("chat: gate sem cena não cai em tudo-avança",T,"if (deps.scene && !respostaApropriada","if (!respostaApropriada(deps.scene!, readAnswer(check.text)) && deps.scene && !respostaApropriada"),
 ("roteiro: sem frases do nível 3","src/brain/scenes/exemplo-trabalho.ts",'["Já chega. Responda agora.", "Minha paciência acabou. Responda."],',"[],"),
 ("roteiro: frase de irritação com link","src/brain/scenes/exemplo-trabalho.ts",'"Já chega. Responda agora."','"Já chega www.x.com"'),
]
res=[]
for nome,arq,a,b in M:
    o=open(arq).read()
    if a not in o: res.append(("TRECHO?",nome)); continue
    open(arq,"w").write(o.replace(a,b,1))
    r=subprocess.run(["npx","vitest","run"],capture_output=True,text=True)
    open(arq,"w").write(o)
    res.append(("PEGO" if r.returncode!=0 else "SOBREVIVEU",nome))
for s,n in res: print(f"{s:11} {n}")
print(sum(1 for s,_ in res if s=="PEGO"),"de",len(res),"pegos")
