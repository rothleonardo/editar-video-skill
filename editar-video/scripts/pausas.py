#!/usr/bin/env python3
"""Encurta as pausas longas da narracao, na velocidade natural da voz. --fim e o respiro depois da ultima palavra, para o video nao acabar seco.
uso: pausas.py <pasta> [--pausa 0.35] [--inicio 0.08] [--fim 2.0] [--vel 1.0]
--vel acelera sem mudar o tom: so use se a pessoa pedir (ela testou e preferiu a voz normal).
Le voz.wav e transcricao.json; guarda os originais em natural/ e parte sempre deles, entao pode repetir com outros valores."""
import argparse, json, re, shutil, subprocess
from pathlib import Path

a = argparse.ArgumentParser(); a.add_argument("pasta", type=Path)
for n, v in (("vel", 1.0), ("pausa", .35), ("inicio", .08), ("fim", 2.0)): a.add_argument("--" + n, type=float, default=v)
a = a.parse_args(); orig = a.pasta / "natural"
if not orig.exists():
    orig.mkdir()
    for f in ("voz.wav", "transcricao.json"): shutil.copy2(a.pasta / f, orig / f)
d = json.loads((orig / "transcricao.json").read_text()); w = d["palavras"]
# blocos de fala: separados onde o silencio medido passa da pausa desejada
cuts = [(s, e) for s, e in d["silencios"] if e - s > a.pausa * a.vel and w[0]["ini"] - .02 < s and e < w[-1]["fim"] + .02]
folga = .035
edges = [w[0]["ini"] - folga] + [x for s, e in cuts for x in (s + folga, e - folga)] + [w[-1]["fim"] + .12]
blocos = [(max(0, edges[i]), edges[i + 1]) for i in range(0, len(edges), 2)]
esticar = "" if a.vel == 1 else f"rubberband=tempo={a.vel}:transients=crisp:formant=preserved:pitchq=quality,"
t, mapa, filt = a.inicio, [], []
for i, (x, y) in enumerate(blocos):
    dur = (y - x) / a.vel; mapa.append((x, y, t))
    filt.append(f"[0]atrim={x:.4f}:{y:.4f},asetpts=PTS-STARTPTS,{esticar}"
                f"afade=t=in:d=0.008,areverse,afade=t=in:d=0.02,areverse,adelay={round(t*1000)}:all=1[b{i}]")
    t += dur + max(0, a.pausa - 2 * folga / a.vel)
total = round((t - max(0, a.pausa - 2 * folga / a.vel) + a.fim) * 60) / 60
filt.append("".join(f"[b{i}]" for i in range(len(blocos))) + f"amix=inputs={len(blocos)}:duration=longest:normalize=0,apad=whole_dur={total:.4f}[o]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", orig / "voz.wav", "-filter_complex", ";".join(filt), "-map", "[o]", "-t", f"{total:.4f}", "-ar", "48000", a.pasta / "voz.wav"], check=True)
# a aceleracao muda o volume percebido: volta ao nivel de narracao, com teto para nao estourar
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-i", a.pasta / "voz.wav", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr)[-1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.pasta / "voz.wav", "-af", f"volume={-15.5 - lufs:.2f}dB,alimiter=limit=0.8:level=false:attack=2:release=40", "-ar", "48000", a.pasta / "voz2.wav"], check=True); (a.pasta / "voz2.wav").replace(a.pasta / "voz.wav")
(a.pasta / "tempos.json").unlink(missing_ok=True)   # era da voz antiga: os efeitos baixariam na hora errada
def novo(v):
    for x, y, o in mapa:
        if v <= y + .001: return round(o + (max(v, x) - x) / a.vel, 3)
    return round(mapa[-1][2] + (mapa[-1][1] - mapa[-1][0]) / a.vel, 3)
for p in w: p["ini"], p["fim"] = novo(p["ini"]), novo(p["fim"])
fala = [(novo(x), novo(y)) for x, y, _ in mapa]
d["duracao"] = total; d["silencios"] = [[0.0, fala[0][0]]] + [[p[1], q[0]] for p, q in zip(fala, fala[1:])] + [[fala[-1][1], total]]
(a.pasta / "transcricao.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))
print(f"{(w[-1]['fim'] - w[0]['ini']):.1f}s de fala, {len(w) / (w[-1]['fim'] - w[0]['ini']):.1f} palavras/s, total {total:.2f}s")
print(" ".join(f"{p['t']}@{p['ini']:.2f}-{p['fim']:.2f}" for p in w))
