import subprocess
H="src/domain/humor.ts"; S="src/domain/scene.ts"; A="src/domain/arvore.ts"; T="src/chat/handleTurn.ts"; B="src/brain/scripted.ts"; E="src/brain/scenes/exemplo-trabalho.ts"
M=[
 ("rancor zera ao acertar",H,"return { raiva: 0, rancor: atual.rancor };","return { raiva: 0, rancor: 0 };"),
 ("rancor não sobe",H,"rancor: Math.min(MAX_RANCOR, atual.rancor + 1) };","rancor: atual.rancor };"),
 ("rancor sem teto",H,"rancor: Math.min(MAX_RANCOR, atual.rancor + 1) };","rancor: atual.rancor + 1 };"),
 ("teto de rancor vira 10",H,"export const MAX_RANCOR = 9;","export const MAX_RANCOR = 10;"),
 ("limiar do tom vira 4",H,"{ min: 3, tom: \"passivo-agressivo\" },","{ min: 4, tom: \"passivo-agressivo\" },"),
 ("limiar do tom vira 2",H,"{ min: 3, tom: \"passivo-agressivo\" },","{ min: 2, tom: \"passivo-agressivo\" },"),
 ("tabela de tom em ordem errada",H,"{ min: 3, tom: \"passivo-agressivo\" },\n  { min: 0, tom: \"normal\" },","{ min: 0, tom: \"normal\" },\n  { min: 3, tom: \"passivo-agressivo\" },"),
 ("repetição passiva ignora repetePassivo",H,"tom === \"passivo-agressivo\" ? scene.repetePassivo?.[nivel - 1] : undefined","undefined"),
 ("repetição passiva usa lista vazia sem cair no normal",H,"proprias && proprias.length > 0 ?","proprias ?"),
 ("estado antigo sem rancor não vira 0",H,'if (typeof valor !== "number" || Number.isNaN(valor)) return 0;',"if (Number.isNaN(valor)) return 0;"),
 ("tom: sem fallback para normal",S,': lines.filter((l) => (l.tom ?? "normal") === "normal");',": [];"),
 ("tom: seleção ignora o tom",S,'lines.filter((l) => (l.tom ?? "normal") === tom);',"[...lines];"),
 ("tom: fala sem tom vira passiva",S,'(l.tom ?? "normal") === tom','(l.tom ?? "passivo-agressivo") === tom'),
 ("árvore: esquece o tom passivo",A,'export const TONS: readonly Tom[] = ["normal", "passivo-agressivo"];','export const TONS: readonly Tom[] = ["normal"];'),
 ("árvore: sem neutra de reserva",A,"falas.length > 0 ? falas : [scene.neutra]","falas"),
 ("árvore: lacuna do tom passivo ignorada",A,'if (!linhas.some((x) => x.tom === "passivo-agressivo")) achados.push(`tom passivo-agressivo sem falas para ${l}`);',""),
 ("árvore: lacuna de repete ignorada",A,"if (!proprias || proprias.length === 0) achados.push(","if (false) achados.push("),
 ("árvore: render sem nível",A,"repete, raiva ${r.nivel}","repete"),
 ("chat: Brain sem rancor",T,"rancor: humorAtual.rancor });","rancor: 0 });"),
 ("chat: repetição ignora o tom",T,"tomDoBicho(humor.rancor)), humor }",'"normal"), humor }'),
 ("chat: tom usa o rancor de antes do erro",T,"tomDoBicho(humor.rancor)), humor }","tomDoBicho(humorAtual.rancor)), humor }"),
 ("chat: rancor do cliente aceito",T,"const humorAtual = normalizarHumor(estado.humor);","const humorAtual = normalizarHumor({ ...estado.humor, rancor: (input as any).rancor ?? estado.humor?.rancor });"),
 ("brain: ignora o rancor",B,"tomDoBicho(input.rancor ?? 0)",'"normal"'),
 ("roteiro: fala passiva com link",E,'"Que bom. Finalmente uma resposta decente."','"Que bom, veja www.x.com"'),
 ("roteiro: sem falas passivas de repetição nível 2",E,'    ["Não, imagina, sem pressa. Responda.", "Eu tenho a eternidade. Você, nem tanto. Responda."],','    [],'),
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
