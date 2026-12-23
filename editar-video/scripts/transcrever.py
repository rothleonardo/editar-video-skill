#!/usr/bin/env python3
"""Prepara a voz e transcreve com whisper.cpp, tudo local.

  transcrever.py <gravacao.mp4|voz.wav> <pasta-do-projeto> [--modelo small-q5_1] [--idioma pt]
                 [--termos "Arch Linux, systemd, Claude Code"]

Grava na pasta do projeto:
  voz.wav            voz limpa e normalizada (-16 LUFS), mesma duracao da gravacao
  transcricao.json   {"palavras": [{"i","t","ini","fim"}], "silencios": [[ini, fim]], "duracao"}
  transcricao.txt    versao para leitura, com o indice da primeira palavra de cada trecho
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

MODELS = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share")) / "editar-video/models"
# -16 LUFS deixa folga para a musica; as plataformas normalizam perto de -14.
CLEAN = "highpass=f=80,afftdn=nr=10:nf=-45,loudnorm=I=-16:TP=-1.5:LRA=11"


def run(cmd):
    p = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if p.returncode:
        sys.exit(f"erro em {cmd[0]}:\n{p.stderr[-1500:]}")
    return p


def duration(path):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                      "-of", "csv=p=0", path]).stdout)


def silences(wav, total, noise="-35dB", minimum=0.35):
    log = run(["ffmpeg", "-hide_banner", "-i", wav, "-af",
               f"silencedetect=noise={noise}:d={minimum}", "-f", "null", "-"]).stderr
    starts = [max(0.0, float(x)) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    ends += [total] * (len(starts) - len(ends))
    return [[round(a, 3), round(b, 3)] for a, b in zip(starts, ends)]


def words(data, quiet, total):
    """Junta tokens em palavras. O tempo vem do DTW (`t_dtw`, fim aproximado do token): os
    `offsets` comuns do whisper invadem as pausas e jogam palavras para o lado errado do corte."""
    out = []
    for seg in data["transcription"]:
        fresh = True
        for tok in seg.get("tokens", []):
            text = tok["text"]
            if text.startswith("[_") or not text.strip():
                continue
            t = tok["t_dtw"] / 100 if tok.get("t_dtw", -1) >= 0 else tok["offsets"]["to"] / 1000
            if fresh or text.startswith(" ") or not out:
                out.append({"t": text.strip(), "a": t, "b": t})
                fresh = False
            else:
                out[-1]["t"] += text
                if any(c.isalnum() for c in text):  # pontuacao cai dentro da pausa; nao conta
                    out[-1]["b"] = t

    edges = [0.0] + [x for q in quiet for x in q] + [total]
    speech = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a > 0.02] or [(0.0, total)]

    def region(t):
        return min(range(len(speech)), key=lambda k: max(speech[k][0] - t, t - speech[k][1], 0))

    prev = (-1, 0.0)
    for i, w in enumerate(out):
        k = max(region(w["a"]), prev[0])
        a, b = speech[k]
        last = i + 1 == len(out) or region(out[i + 1]["a"]) > k
        start = prev[1] if k == prev[0] else a
        end = b if last else min(max(w["b"], start + 0.04), b)
        prev = (k, end)
        out[i] = {"i": i, "t": w["t"], "ini": round(start, 3), "fim": round(end, 3)}
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("fonte")
    ap.add_argument("pasta")
    ap.add_argument("--modelo", default="small-q5_1")
    ap.add_argument("--idioma", default="pt")
    ap.add_argument("--termos", default="", help="nomes tecnicos do video, para o whisper acertar")
    ap.add_argument("--ruido", default="-35dB", help="abaixo disto conta como silencio")
    a = ap.parse_args()

    cli = os.environ.get("WHISPER_CLI") or shutil.which("whisper-cli")
    if not cli:
        sys.exit("erro: whisper-cli nao encontrado. Instale com: "
                 + ("brew install whisper.cpp" if sys.platform == "darwin" else "sudo pacman -S whisper-cpp"))
    model = MODELS / f"ggml-{a.modelo}.bin"
    if not model.exists():
        sys.exit(f"erro: modelo ausente: {model}\nBaixe de https://huggingface.co/ggerganov/whisper.cpp")

    out = Path(a.pasta)
    out.mkdir(parents=True, exist_ok=True)
    voice = out / "voz.wav"
    total = duration(a.fonte)
    # apad + -t: o loudnorm pode encurtar o fim, e a voz precisa casar com o video.
    run(["ffmpeg", "-v", "error", "-y", "-i", a.fonte, "-vn", "-af", CLEAN + ",apad", "-t", total,
         "-ar", "48000", "-ac", "1", voice])

    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "16k.wav"
        run(["ffmpeg", "-v", "error", "-y", "-i", voice, "-ar", "16000", "-ac", "1", wav])
        cmd = [cli, "-m", model, "-f", wav, "-l", a.idioma, "-t", os.cpu_count() or 4,
               "-ojf", "-of", Path(tmp) / "saida", "-np",
               "-nfa", "-dtw", re.sub(r"-q\d_\w+$", "", a.modelo).replace("-", ".")]
        if a.termos:
            cmd += ["--prompt", a.termos]
        run(cmd)
        data = json.loads((Path(tmp) / "saida.json").read_text(encoding="utf-8", errors="replace"))

    quiet = silences(voice, total, a.ruido)
    ws = words(data, quiet, total)
    (out / "transcricao.json").write_text(json.dumps(
        {"duracao": round(total, 3), "silencios": quiet, "palavras": ws}, ensure_ascii=False, indent=1))

    lines, cur = [], []
    for w in ws:
        if cur and (w["ini"] - cur[-1]["fim"] > 0.5 or len(cur) >= 14):
            lines.append(cur)
            cur = []
        cur.append(w)
    lines += [cur] if cur else []
    text = "\n".join(f"[{l[0]['i']:>4}] {l[0]['ini']:7.2f}-{l[-1]['fim']:7.2f}  " + " ".join(w["t"] for w in l)
                     for l in lines)
    (out / "transcricao.txt").write_text(text + "\n")
    print(text)


if __name__ == "__main__":
    main()
