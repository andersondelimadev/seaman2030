import atexit
import pathlib
import re
import shutil
import signal
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
NPX = shutil.which("npx") or "npx"
GIT = shutil.which("git") or "git"

# (nome, arquivo relativo a web/, trecho original, trecho mutado)
M = [
    # T1 — data.ts
    ("T1: >= vira > em podeJogar", "src/domain/data.ts", "return idadeEm(nasc, hoje) >= IDADE_MINIMA;", "return idadeEm(nasc, hoje) > IDADE_MINIMA;"),
    ("T1: IDADE_MINIMA vira 15", "src/domain/data.ts", "export const IDADE_MINIMA = 16;", "export const IDADE_MINIMA = 15;"),
    ("T1: IDADE_MINIMA vira 17", "src/domain/data.ts", "export const IDADE_MINIMA = 16;", "export const IDADE_MINIMA = 17;"),
    ("T1: < vira <= em idadeEm", "src/domain/data.ts", "const antes = hoje.mes < nasc.mes || (hoje.mes === nasc.mes && hoje.dia < nasc.dia);", "const antes = hoje.mes <= nasc.mes || (hoje.mes === nasc.mes && hoje.dia <= nasc.dia);"),
    ("T1: esquece limite futuro", "src/domain/data.ts", "if (ehFutura(resultado, hoje)) return null;", "// mutante: sem limite futuro"),
    ("T1: limite de 120 anos vira 121", "src/domain/data.ts", "if (a.ano < hoje.ano - 120 || a.ano > hoje.ano) return null;", "if (a.ano < hoje.ano - 121 || a.ano > hoje.ano) return null;"),
    ("T1: ehBissexto ignora seculo", "src/domain/data.ts", "return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;", "return ano % 4 === 0;"),
    ("T1: aceita ano de 2 digitos (15/03/95)", "src/domain/data.ts", "if (!t || !/^\\d{4}$/.test(t)) return null;", "if (!t) return null;\n  if (/^\\d{2}$/.test(t)) return { ano: 1900 + Number(t), prox: pos + 1 };\n  if (!/^\\d{4}$/.test(t)) return null;"),
    ("T1: regex ano \\d{4} -> \\d{2,4} (parseDiaMes)", "src/domain/data.ts", "if (!t || !/^\\d{4}$/.test(t)) return null;", "if (!t || !/^\\d{2,4}$/.test(t)) return null;"),
    ("T1: nao consome todos os tokens em parseDataCompleta", "src/domain/data.ts", "if (!a || a.prox !== tokens.length) return null;", "if (!a) return null;"),
    ("T1: nao consome todos os tokens em parseDiaMes", "src/domain/data.ts", "if (prox !== tokens.length) return null;", "if (false) return null;"),
    ("T1: parseDiaMes devolve o ano", "src/domain/data.ts", "return { dia: d.dia, mes: m.mes };", "return { dia: d.dia, mes: m.mes, ano: 1960 } as DiaMes;"),
    ("T1: aceita 31 em abril", "src/domain/data.ts", "const DIAS_POR_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;", "const DIAS_POR_MES = [31, 28, 31, 31, 31, 30, 31, 31, 30, 31, 30, 31] as const;"),
    ("T1: remove normalizar() em tokenizar", "src/domain/data.ts", 'const limpo = normalizar(texto.replace(/[º°ª]/g, ""))', 'const limpo = texto.replace(/[º°ª]/g, "")'),

    # T2 — campos.ts
    ("T2: esquece regra 'nao sou solteiro'", "src/domain/campos.ts", "if (prox && SOLTEIRO_PALAVRAS.has(prox)) {", "if (false && prox && SOLTEIRO_PALAVRAS.has(prox)) {"),
    ("T2: recusa em campo obrigatorio vira valida", "src/domain/campos.ts", 'return campo.obrigatorio ? { ok: false } : { ok: true, valor: null, motivo: "recusou" };', 'return { ok: true, valor: null, motivo: "recusou" };'),
    ("T2: podePerguntar ignora consentimento", "src/domain/campos.ts", "return campo.sensivel ? consentimentoSensivel : true;", "return true;"),
    ("T2: desconhecido vale fora de dia-mes", "src/domain/campos.ts", 'return campo.tipo === "dia-mes" ? { ok: true, valor: null, motivo: "desconhecido" } : { ok: false };', 'return { ok: true, valor: null, motivo: "desconhecido" };'),
    ("T2: 'homens e mulheres' vira so homens", "src/domain/campos.ts", "const temAmbos = tokens.some((w) => AMBOS_TOKENS.has(w)) || contemFrase(frase, AMBOS_FRASES) || (temHomens && temMulheres);", "const temAmbos = tokens.some((w) => AMBOS_TOKENS.has(w)) || contemFrase(frase, AMBOS_FRASES);"),
    ("T2: remove regra de negacao em lerPreferencia", "src/domain/campos.ts", 'if (tokens.some((w) => w === "nao" || w === "nunca" || w === "nem" || w === "jamais")) {', "if (false) {"),
    ("T2: remove 'nem' da negacao em lerPreferencia", "src/domain/campos.ts", 'if (tokens.some((w) => w === "nao" || w === "nunca" || w === "nem" || w === "jamais")) {', 'if (tokens.some((w) => w === "nao" || w === "nunca" || w === "jamais")) {'),
    ("T2: remove 'jamais' da negacao em lerPreferencia", "src/domain/campos.ts", 'if (tokens.some((w) => w === "nao" || w === "nunca" || w === "nem" || w === "jamais")) {', 'if (tokens.some((w) => w === "nao" || w === "nunca" || w === "nem")) {'),
    ("T2: remove throw de deps.hoje em lerCampo", "src/domain/campos.ts", 'if (!hoje) throw new Error("deps.hoje e obrigatorio para cena com campo data-completa");', "// mutante: sem throw"),

    # T3 — handleTurn.ts
    ("T3: data do menor aparece em coletado", "src/chat/handleTurn.ts", 'coletado: { campo: campo.id, valor: null, motivo: "idade-minima" },', 'coletado: { campo: campo.id, valor: leitura.valor, motivo: "idade-minima" },'),
    ("T3: bloqueado ausente", "src/chat/handleTurn.ts", "bloqueado: true,", "// mutante: sem bloqueado"),
    ("T3: checagem de idade usa > no lugar de >=", "src/chat/handleTurn.ts", "idadeEm(leitura.valor, deps.hoje!) < campo.idadeMinima", "idadeEm(leitura.valor, deps.hoje!) <= campo.idadeMinima"),
    ("T3: checagem de idade ignorada", "src/chat/handleTurn.ts", "campo.idadeMinima !== undefined &&", "false &&"),
    ("T3: Brain chamado em cena de campo", "src/chat/handleTurn.ts", "const leitura = lerCampo(campo, check.text, deps.hoje);", 'await deps.brain.reply({ apelido: input.apelido, mensagem: check.text, fatos: [] }); const leitura = lerCampo(campo, check.text, deps.hoje);'),
    ("T3: sensivel lida sem consentimento", "src/chat/handleTurn.ts", "if (!podePerguntar(campo, Boolean(estado.consentimentoSensivel))) {", "if (false && !podePerguntar(campo, Boolean(estado.consentimentoSensivel))) {"),
    ("T3: ok:false sobe rancor", "src/chat/handleTurn.ts", "const humor = proximoHumor(humorAtual, false, { contaRancor: false });", "const humor = proximoHumor(humorAtual, false);"),
    ("T3: ok:true nao zera raiva", "src/chat/handleTurn.ts", "humor: proximoHumor(humorAtual, true),\n      coletado: leitura.motivo", "humor: humorAtual,\n      coletado: leitura.motivo"),
    ("T3: coletado sem motivo na ramificacao de sucesso", "src/chat/handleTurn.ts", "coletado: leitura.motivo\n        ? { campo: campo.id, valor: leitura.valor, motivo: leitura.motivo }\n        : { campo: campo.id, valor: leitura.valor },", "coletado: { campo: campo.id, valor: leitura.valor },"),
    ("T3: usa confirmacoes no lugar de semDado", "src/chat/handleTurn.ts", "const opcoesFala = semDado && deps.scene.semDado?.length ? deps.scene.semDado : deps.scene.confirmacoes;", "const opcoesFala = deps.scene.confirmacoes;"),
    ("T3: coletado presente em cena sem campo", "src/chat/handleTurn.ts", "return { avancou: true, fala: out.fala, humor: proximoHumor(humorAtual, true) };", "return { avancou: true, fala: out.fala, humor: proximoHumor(humorAtual, true), coletado: undefined };"),

    # T4 — dia1-cadastro.ts
    ("T4: repeticao com / (Guard pega)", "src/brain/scenes/dia1-cadastro.ts", '"Não entendi. Diga o dia, o mês e o ano com quatro dígitos.",', '"Não entendi / tente de novo. Diga o dia, o mês e o ano com quatro dígitos.",'),
    ("T4: tira dica da preferencia", "src/brain/scenes/dia1-cadastro.ts", '"Não entendi. Responda homens, mulheres, os dois ou nenhum, ou prefiro não dizer.",', '"Não entendi.",'),
    ("T4: remove recusaIdade", "src/brain/scenes/dia1-cadastro.ts", '    recusaIdade: [\n      "Novo demais para isso. Volte quando crescer.",\n      "Ainda não tem dezesseis. Esse lugar não é para você.",\n    ],', "    recusaIdade: [],"),
    ("T4: remove pulou da preferencia", "src/brain/scenes/dia1-cadastro.ts", '    pulou: [\n      "Pulei essa. Sem problema.",\n      "Não vou perguntar isso agora. Seguimos.",\n    ],', "    pulou: [],"),
    ("T4: tira 'Se nao sabe' de repete do pai", "src/brain/scenes/dia1-cadastro.ts", '"Não peguei. Só o dia e o mês. Se não sabe, diga que não sabe.",', '"Não peguei. Só o dia e o mês.",'),
    ("T4: tira 'Se nao sabe' de repetePassivo da mae", "src/brain/scenes/dia1-cadastro.ts", '"Tudo bem. Só o dia e o mês. Se não sabe, diga que não sabe.",', '"Tudo bem. Só o dia e o mês.",'),
    ("T4: tira 'com quatro digitos' do jogador", "src/brain/scenes/dia1-cadastro.ts", '"Não entendi. Diga o dia, o mês e o ano com quatro dígitos.",', '"Não entendi. Diga o dia, o mês e o ano.",'),
    ("T4: semDado afirma que guardou", "src/brain/scenes/dia1-cadastro.ts", '"Tudo bem, fica sem a data dele.",', '"Anotado e guardado.",'),
]


def restaurar_git() -> None:
    subprocess.run([GIT, "checkout", "--", "web/src"], cwd=str(ROOT), capture_output=True)


def main() -> int:
    sujo = subprocess.run(
        [GIT, "status", "--porcelain", "web/src"],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
    )
    if sujo.returncode != 0 or sujo.stdout.strip():
        print("ERRO: web/src tem alteracoes pendentes. Limpe antes de rodar mutacao.", file=sys.stderr)
        return 1

    atexit.register(restaurar_git)
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda _s, _f: (restaurar_git(), sys.exit(1)))

    res = []
    for nome, arq, a, b in M:
        p = WEB / arq
        orig_bytes = p.read_bytes()
        orig = orig_bytes.decode("utf-8").replace("\r\n", "\n")
        if a not in orig:
            res.append(("TRECHO?", nome))
            continue
        novo = orig.replace(a, b, 1)
        p.write_bytes(novo.encode("utf-8"))
        try:
            r = subprocess.run(
                [NPX, "vitest", "run"],
                cwd=str(WEB),
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            saida = (r.stdout or "") + "\n" + (r.stderr or "")
            if r.returncode == 0:
                res.append(("SOBREVIVEU", nome))
            elif re.search(r"(Failed Tests|Tests\s+\d+ failed)", saida):
                res.append(("PEGO", nome))
            else:
                res.append(("CRASH", nome))
        finally:
            p.write_bytes(orig_bytes)

    restaurar_git()

    for s, n in res:
        print(f"{s:11} {n}")

    total = len(M)
    pegos = sum(1 for s, _ in res if s == "PEGO")
    sobrev = sum(1 for s, _ in res if s == "SOBREVIVEU")
    trechos = sum(1 for s, _ in res if s == "TRECHO?")
    crashes = sum(1 for s, _ in res if s == "CRASH")

    print(f"{pegos} de {total} pegos (SOBREVIVEU={sobrev}, TRECHO?={trechos}, CRASH={crashes})")
    return 0 if pegos == total else 1


if __name__ == "__main__":
    sys.exit(main())
