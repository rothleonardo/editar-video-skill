#!/usr/bin/env python3
"""Mixa os efeitos sonoros. Usa a biblioteca (assets/sons, ver sfx.py) e sintetiza o que faltar.

  sons.py <eventos.json> <saida.wav>
Nomes: sopro, sopro_longo, tique, tecla, enter, impacto, subida, brilho, pop
"""
import array
import json
import math
import random
import re
import sys
import wave
from pathlib import Path

SR = 48000


def noise_sweep(dur, f0, f1, peak=.5, q=1.2, seed=1):
    """Ruido por um passa-banda que desliza de f0 a f1: o corpo de todo 'sopro'."""
    rnd, low, band, out, n = random.Random(seed), 0.0, 0.0, [], int(dur * SR)
    for i in range(n):
        k = i / n
        f = 2 * math.sin(math.pi * min(f0 * (f1 / f0) ** k, 9000) / SR)
        env = math.sin(math.pi * (k ** (math.log(.5) / math.log(peak)))) ** 2
        low += f * band
        band += f * (rnd.uniform(-1, 1) - low - band / q)
        out.append(band * env)
    return out


def tone(dur, f0, f1, decay, harm=(1,), attack=.002):
    ph, out = 0.0, []
    for i in range(int(dur * SR)):
        t = i / SR
        ph += 2 * math.pi * (f1 + (f0 - f1) * math.exp(-t * 28)) / SR
        out.append(min(t / attack, 1) * math.exp(-t * decay) * sum(a * math.sin(ph * (j + 1)) for j, a in enumerate(harm)))
    return out


def mix(*parts):
    out = [0.0] * max(len(p) for p, _ in parts)
    for p, g in parts:
        for i, v in enumerate(p):
            out[i] += v * g
    return out


SOUNDS = {
    # nome: (gerador, instante do pico dentro do som, pico em dB)
    "sopro": (lambda s: noise_sweep(.42, 350, 2600, .6, seed=s), .25, -17),
    "sopro_longo": (lambda s: noise_sweep(.85, 180, 3200, .68, seed=s), .58, -14),
    "subida": (lambda s: noise_sweep(1.1, 200, 7000, .93, 2.5, seed=s), 1.02, -18),
    "tique": (lambda s: tone(.05, 2600, 2100, 120), 0, -24),
    "tecla": (lambda s: mix((noise_sweep(.035, 2200 + s % 7 * 180, 1200, .1, seed=s), 1), (tone(.05, 260 + s % 5 * 18, 170, 90), .7)), 0, -21),
    "enter": (lambda s: mix((noise_sweep(.06, 1700, 700, .1, seed=s), 1), (tone(.14, 190, 95, 32), 1.2)), 0, -14),
    "impacto": (lambda s: mix((tone(.9, 130, 42, 5.5, (1, .25)), 1), (noise_sweep(.09, 900, 200, .05, seed=s), .5)), 0, -10),
    "brilho": (lambda s: mix(*[(tone(.9, f, f, 5 + i, attack=.03), .5 / (i + 1)) for i, f in enumerate((2093, 3136, 4186))]), .05, -27),
    "pop": (lambda s: tone(.09, 300, 720, 45), 0, -19),
}


LIB = Path(__file__).resolve().parent.parent / "assets/sons"


# Quanto cada som pode variar: semitons para cima ou para baixo. Tons musicais e teclas variam pouco para
# continuarem sendo "o mesmo objeto"; ruido de ar aguenta bem mais.
SPREAD = {"sopro": 3.5, "sopro_longo": 2.5, "subida": 1.5, "tique": 1.5, "tecla": 1.2, "enter": 1, "impacto": 1.5, "brilho": 1, "pop": 2.5,
          "clique": 1.2, "camera": 1, "glitch": 2, "passos": 1.5, "digitacao": 0, "chuva": 0, "torcida": 0, "inicio_jogo": 0}
# Volume dos sons que so existem gravados (dB); os demais seguem a tabela SOUNDS.
LEVEL = {"clique": -18, "sucesso": -19, "erro": -18, "notificacao": -19, "glitch": -17, "camera": -17, "moeda": -19, "item": -19, "pulo": -20,
         "inicio_jogo": -20, "digitacao": -21, "chuva": -30, "torcida": -21, "passos": -20, "trovao": -13, "mastigar": -20}


def takes(name):
    """Gravacoes de um som: nome.wav e, se houver, nome-2.wav, nome-3.wav..."""
    return sorted([p for p in LIB.glob(f"{name}*.wav") if re.fullmatch(rf"{re.escape(name)}(-\d+)?", p.stem)], key=lambda p: (len(p.stem), p.stem))


def load(path):
    with wave.open(str(path)) as w:
        pcm = array.array("h", w.readframes(w.getnframes()))
    return [pcm[0::2], pcm[1::2]]


def anchor(name, ch):
    """Instante do som que cai em `t`: a chegada nos sopros e impactos, o climax na subida, o ataque no resto."""
    env, curve = 0.0, []
    for a, b in zip(*ch):
        env += (abs(a) + abs(b) - env) * .004           # janela de ~5 ms: ignora estalos isolados
        curve.append(env)
    top = max(curve, default=0)
    if name == "subida":
        return next((len(curve) - i for i, v in enumerate(reversed(curve)) if v >= top * .85), 0) / SR
    level = .85 if name in ("sopro", "sopro_longo", "impacto") else .12
    return max(next((i for i, v in enumerate(curve) if v >= top * level), 0) / SR - .004, 0)


def loudness(ch):
    """Referencia de volume. So o pico deixaria um estalo seco e um acorde cheio com volumes bem diferentes."""
    top = max(max(map(abs, c), default=0) for c in ch) or 1
    acc, best, w = 0.0, 0.0, int(.1 * SR)
    sq = [(a * a + b * b) / 2 for a, b in zip(*ch)]
    for i, v in enumerate(sq):
        acc += v - (sq[i - w] if i >= w else 0)
        best = max(best, acc)
    return min(max(2 * math.sqrt(max(best, 0) / w), top * .7), top * 1.6)


def vary(ch, semis, soft, swap):
    """Mesmo som, outro corpo: tom e duracao, brilho e lado."""
    k = 2 ** (semis / 12)
    out = []
    for c in ch:
        c, low, r = [*c, 0], 0.0, []
        for i in range(int((len(c) - 1) / k)):
            x = i * k; j = int(x)
            v = c[j] + (c[j + 1] - c[j]) * (x - j)
            low += (v - low) * soft
            r.append(low)
        out.append(r)
    return out[::-1] if swap else out


def plan(events):
    """Escolhe a variacao de cada som. A 1a vez e o original; depois nunca repete a anterior do mesmo nome.
    A semente vem do proprio video: renderizar de novo da o mesmo resultado, e outro video varia diferente."""
    base, seen, out = round(sum(e["t"] for e in events) * 1000), {}, []
    for e in events:
        name = e["nome"]
        st = seen.setdefault(name, {"rnd": random.Random(f"{name}{base}"), "n": 0, "last": None, "bag": []})
        if st["n"] == 0:
            v = 0
        else:
            if not st["bag"]:
                st["bag"] = list(range(1, 7)); st["rnd"].shuffle(st["bag"])
                if st["bag"][-1] == st["last"]:
                    st["bag"].reverse()
            v = st["bag"].pop()
        st["n"] += 1; st["last"] = v
        out.append((0, 0) if e.get("fixo") else (v, st["n"] - 1))
    return out


def render(job, dest):
    n = int(job["dur"] * SR)
    out = [array.array("d", bytes(8 * n)) for _ in range(2)]
    cache = {}
    for e, (v, turn) in zip(job["sons"], plan(job["sons"])):
        name, lib = e["nome"], takes(e["nome"])
        if name not in SOUNDS and not lib:
            sys.exit(f"som desconhecido: {name} (ha: {', '.join(sorted({*SOUNDS, *(p.stem for p in LIB.glob('[a-z]*.wav'))}))})")
        make, peak_at, level = SOUNDS.get(name, (None, 0, LEVEL.get(name, -18)))
        take = turn % len(lib) if lib else 0               # percorre as gravacoes antes de repetir
        if (name, v, take) not in cache:
            ch = load(lib[take]) if lib else [make(v + 1)] * 2
            spread = SPREAD.get(name, 1) * (.5 if len(lib) > 2 else 1)   # com varias gravacoes, mexe menos
            if v and spread:
                # seis pontos espalhados pela faixa, dos dois lados do original
                semis = (-1, .55, -.5, 1, -.75, .8)[v - 1] * spread
                ch = vary(ch, semis, (1, .55, .8, 1, .65, .9)[v - 1], v % 2)
                peak_at /= 2 ** (semis / 12)
            if lib:
                peak_at = anchor(name, ch)
            top = loudness(ch) if lib else max(map(abs, ch[0]), default=0) or 1
            cache[name, v, take] = [[x / top for x in c] for c in ch], peak_at
        ch, peak_at = cache[name, v, take]
        gain = 10 ** ((level + e.get("db", 0) - (0, 1.5, 0, 1, .5, 2, .5)[v]) / 20)
        at = int((e["t"] - job["ini"] - peak_at) * SR)   # `t` e o pico: o sopro comeca antes
        for o, c in zip(out, ch):
            for j in range(max(0, -at), min(len(c), n - at)):
                o[at + j] += c[j] * gain
    pcm = array.array("h", (int(math.tanh(v) * 32000) for lr in zip(*out) for v in lr))
    with wave.open(str(dest), "wb") as w:
        w.setparams((2, 2, SR, n, "NONE", ""))
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    render(json.load(open(sys.argv[1])), sys.argv[2])
