#!/usr/bin/env python3
"""Video de um codigo sendo digitado, na identidade do canal, para usar em `cartoes` do plano.

  cartao_codigo.py <codigo.txt|-> <saida.mp4> [--formato short|longo] [--segundos 5]
                   [--digitar 2.5] [--titulo "~/.bashrc"]

--segundos e a duracao total; --digitar e quanto tempo leva para o codigo aparecer inteiro.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

BRAND = json.loads((Path(__file__).parent.parent / "assets/marca.json").read_text())
FPS = 30
TOKENS = re.compile(
    r"(?P<comment>(?:(?<=\s)|^)#.*|//.*)|(?P<string>\"[^\"\n]*\"|'[^'\n]*'|`[^`\n]*`)|(?P<prompt>^[$>] )"
    r"|(?P<number>\b\d+(?:\.\d+)?\b)"
    r"|(?P<keyword>\b(?:def|class|return|import|from|as|if|elif|else|for|while|in|not|and|or|with|try|except"
    r"|async|await|yield|lambda|None|True|False|const|let|var|function|export|default|new|null|true|false"
    r"|fn|pub|mut|use|struct|enum|impl|match|sudo|alias|then|fi|do|done|echo|int|void|static)\b)", re.M)
COLORS = {"comment": "#7f849c", "string": "#a6e3a1", "prompt": "#f9e2af", "number": "#fab387",
          "keyword": "#cba6f7", None: "#cdd6f4"}


def ass(color):
    r, g, b = color[1:3], color[3:5], color[5:7]
    return f"&H{b}{g}{r}&"


def escape(ch):
    return {" ": r"\h", "\t": r"\h\h\h\h", "{": r"\{", "}": r"\}", "\\": "\\\u2060"}.get(ch, ch)


def spans(code):
    pos = 0
    for m in TOKENS.finditer(code):
        if m.start() > pos:
            yield None, code[pos:m.start()]
        yield m.lastgroup, m.group()
        pos = m.end()
    if pos < len(code):
        yield None, code[pos:]


def box(x, y, w, h, r):
    return (f"{{\\an7\\pos({x},{y})\\bord0\\shad0\\1c%s\\p1}}m {r} 0 l {w-r} 0 b {w} 0 {w} 0 {w} {r} "
            f"l {w} {h-r} b {w} {h} {w} {h} {w-r} {h} l {r} {h} b 0 {h} 0 {h} 0 {h-r} l 0 {r} b 0 0 0 0 {r} 0")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("codigo")
    ap.add_argument("saida")
    ap.add_argument("--formato", choices=("short", "longo"), default="short")
    ap.add_argument("--segundos", type=float, default=5)
    ap.add_argument("--digitar", type=float, default=2.5)
    ap.add_argument("--titulo", default="")
    a = ap.parse_args()

    code = (sys.stdin.read() if a.codigo == "-" else Path(a.codigo).read_text()).rstrip().expandtabs(4)
    if not code:
        sys.exit("erro: codigo vazio")
    W, H = (1080, 1920) if a.formato == "short" else (1920, 1080)
    lines = code.split("\n")
    cols = max(map(len, lines))
    pad, bar, bw = 48, 76, W - 100
    # JetBrains Mono avanca 0.6 em por caractere; no libass o tamanho inclui a entrelinha (~1.32 em).
    em = min((bw - 2 * pad) / (cols * 0.6), (H * 0.62 - bar - 2 * pad) / (len(lines) * 1.32), 64)
    if em < 26:
        print(f"aviso: letra com {em:.0f}px, dificil de ler no celular; "
              f"quebre o codigo ({cols} colunas, {len(lines)} linhas)", file=sys.stderr)
    size = em * 1.32
    bh = round(bar + 2 * pad + len(lines) * size)
    x, y = 50, round((H - bh) * 0.45)

    step = max(1, round(a.digitar * 100 / max(1, len(code.replace("\n", "")))))
    body = "".join(f"{{\\1c{ass(COLORS[kind])}}}" + "".join(
        "\\N" if c == "\n" else f"{{\\k{step}}}{escape(c)}" for c in text) for kind, text in spans(code))
    end = "9:59:59.00"
    ev = [box(x, y, bw, bh, 24) % ass(BRAND["painel"])]
    for i, c in enumerate(("#f38ba8", "#f9e2af", "#a6e3a1")):
        ev.append(box(x + 32 + i * 38, y + 28, 22, 22, 11) % ass(c))
    if a.titulo:
        ev.append(f"{{\\an8\\pos({W//2},{y+22})\\fs34\\1c{ass(COLORS['comment'])}}}"
                  + "".join(map(escape, a.titulo)))
    ev.append(f"{{\\an7\\pos({x+pad},{y+bar+pad//2})\\fs{size:.1f}\\2a&HFF&}}" + body)
    doc = (f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 2\n\n[V4+ Styles]\n"
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
           "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
           "Alignment, MarginL, MarginR, MarginV, Encoding\n"
           f"Style: D,{'JetBrains Mono' if sys.platform == 'darwin' else BRAND['fonte_codigo']},50,&H00FFFFFF,&HFFFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,"
           "0,0,1,0,0,7,0,0,0,1\n\n[Events]\nFormat: Layer, Start, End, Style, Text\n"
           + "".join(f"Dialogue: {i},0:00:00.00,{end},D,{t}\n" for i, t in enumerate(ev)))
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "c.ass").write_text(doc, encoding="utf-8")
        for f in (Path(__file__).resolve().parent.parent / "assets/fontes").glob("*.ttf"):
            shutil.copy(f, tmp)
        p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
                            f"color=0x{BRAND['fundo'][1:]}:s={W}x{H}:r={FPS}:d={a.segundos}", "-vf", "ass=c.ass:fontsdir=.",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p",
                            str(Path(a.saida).resolve())], cwd=tmp, capture_output=True, text=True)
    if p.returncode:
        sys.exit(p.stderr + ("\nEste ffmpeg nao tem libass. No Mac: brew install ffmpeg-full" if "No such filter: 'ass'" in p.stderr else ""))
    print(a.saida)


if __name__ == "__main__":
    main()
