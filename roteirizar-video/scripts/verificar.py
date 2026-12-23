#!/usr/bin/env python3
"""Mede um roteiro.md e confere as regras do canal (1:00 a 1:20, gancho curto, resposta no final).
uso: verificar.py <roteiro.md> [--voz pessoa|techagent]
     verificar.py --calibrar <pasta-do-video> [--voz pessoa]   aprende o ritmo com uma gravacao ja transcrita"""
import argparse, json, re, sys
from pathlib import Path

RITMO = Path(__file__).resolve().parent.parent / "ritmo.json"     # silabas por segundo falando e pausa entre frases
PADRAO = {"pessoa": {"sil_s": 5.4, "pausa": 0.3}, "techagent": {"sil_s": 6.1, "pausa": 0.45}}
MIN, MAX, FINAL = 60, 80, 2.0                                       # FINAL: respiro depois da ultima palavra

def silabas(t): return sum(max(1, len(re.findall(r"[aeiouáéíóúâêôãõàü]+", w))) for w in re.findall(r"[^\W\d_]+", t.lower()))
def frases(t): return [f.strip() for f in re.split(r"(?<=[.!?…:])\s+", t) if re.search(r"\w", f)]
def relogio(s): return f"{int(s // 60)}:{s % 60:04.1f}"

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("roteiro", nargs="?", type=Path); a.add_argument("--voz", choices=PADRAO); a.add_argument("--calibrar", type=Path)
a = a.parse_args()
ritmos = {**PADRAO, **(json.loads(RITMO.read_text()) if RITMO.exists() else {})}

if a.calibrar:
    d = json.loads((a.calibrar / "transcricao.json").read_text()); w = d["palavras"]; ini, fim = w[0]["ini"], w[-1]["fim"]
    pausas = [min(e, fim) - max(s, ini) for s, e in d["silencios"] if e > ini and s < fim]
    if fim - ini < 30: print(f"aviso: so {fim - ini:.0f} s de fala; com menos de 30 s o ritmo sai impreciso")
    voz = a.voz or "pessoa"; ritmos[voz] = {"sil_s": round(silabas(" ".join(p["t"] for p in w)) / (fim - ini - sum(pausas)), 2), "pausa": round(sum(pausas) / len(pausas), 2) if pausas else ritmos[voz]["pausa"]}
    RITMO.write_text(json.dumps(ritmos, indent=1)); sys.exit(print(f"{voz}: {ritmos[voz]}"))
if not a.roteiro: sys.exit(__doc__)

cab, blocos = {}, []
for l in a.roteiro.read_text().splitlines():
    if l.startswith("## "): blocos.append({"nome": l[3:].strip(), "fala": [], "cena": False})
    elif blocos and l.startswith(">"): blocos[-1]["fala"].append(l[1:].strip())
    elif blocos and l.lower().startswith("cena:"): blocos[-1]["cena"] = True
    elif not blocos and (m := re.match(r"(\w+):\s*(.+)", l)): cab[m[1].lower()] = m[2].strip()
if not blocos: sys.exit("nenhum bloco '## Nome' encontrado")
voz = a.voz or next((v for v in PADRAO if v in cab.get("voz", "").lower()), "pessoa"); r = ritmos[voz]
dur = lambda t: silabas(t) / r["sil_s"] + len(frases(t)) * r["pausa"]

erros, avisos, t = [], [], 0.0
print(f"voz: {voz} ({r['sil_s']} silabas/s)")
for b in blocos:
    b["t"] = " ".join(b["fala"]); b["ini"] = t; b["dur"] = dur(b["t"]); t += b["dur"]
    print(f"  {relogio(b['ini'])}  {b['dur']:4.1f}s  {b['nome']}")
    if not b["fala"]: avisos.append(f"{b['nome']}: sem fala (linhas com '>')")
    if not b["cena"]: erros.append(f"{b['nome']}: falta 'Cena:'")
    for f in frases(b["t"]):
        if len(f.split()) > 16: avisos.append(f"frase longa ({len(f.split())} palavras): {f[:60]}...")
    if n := re.findall(r"\S*\d\S*", b["t"]): avisos.append(f"{b['nome']}: escreva por extenso na fala: {', '.join(n)}")
total = t + FINAL; tudo = " ".join(b["t"] for b in blocos)
print(f"total {relogio(total)} com {FINAL:.0f}s de fechamento, {len(tudo.split())} palavras")

if total < MIN: erros.append(f"curto: faltam {MIN - total:.0f}s, uns {(MIN - total) * r['sil_s'] / 1.8:.0f} palavras a mais")
elif total > MAX: erros.append(f"longo: sobram {total - MAX:.0f}s, corte umas {(total - MAX) * r['sil_s'] / 1.8:.0f} palavras")
elif not 64 <= total <= 76: avisos.append("perto do limite: a gravacao pode sair de 1:00 a 1:20")
g = blocos[0]
if g["dur"] > 4: erros.append(f"gancho com {g['dur']:.1f}s: passe para ate 3 s, no maximo 4")
if re.match(r"(oi|ol[aá]|fala|e a[ií]|bom dia|salve)\b", g["t"].lower()): erros.append("comeca com saudacao: abra direto no gancho")
for k in ("pergunta", "resposta"):
    if k not in cab: erros.append(f"falta '{k.capitalize()}:' no cabecalho")
resp = next((b for b in blocos if "resposta" in b["nome"].lower()), None)
if not resp: erros.append("nenhum bloco chamado 'Resposta'")
else:
    if resp["ini"] / t < .6: avisos.append(f"a resposta comeca em {relogio(resp['ini'])}, cedo demais: o resto perde a forca")
    chave = {w for w in re.findall(r"\w{5,}", cab.get("resposta", "").lower())}; dita = set(re.findall(r"\w{5,}", " ".join(b["t"] for b in blocos[blocos.index(resp):]).lower()))
    if chave and len(chave & dita) / len(chave) < .5: erros.append("o final nao diz a 'Resposta:' do cabecalho")

saida = a.roteiro.parent / "fala.txt"; saida.write_text("\n\n".join(b["t"] for b in blocos if b["t"]) + "\n")
for e in erros: print("ERRO  ", e)
for v in avisos: print("aviso ", v)
print(f"{'REPROVADO' if erros else 'ok'}; fala limpa em {saida}")
sys.exit(1 if erros else 0)
