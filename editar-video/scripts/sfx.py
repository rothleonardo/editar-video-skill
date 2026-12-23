#!/usr/bin/env python3
"""Biblioteca de efeitos sonoros do canal, a partir de arquivos que a pessoa baixou. Nao acessa a internet.

  sfx.py importar nome=arquivo [...]    instala um arquivo de audio local
  sfx.py importar-pasta <pasta>         importa <pasta>/<nome>/* (ate 9 por nome). Um <pasta>/cortes.json, {nome: {arquivo: [[ini, fim], ...]}},
                                        define ordem e recortes; o que nao estiver nele entra inteiro, depois
  sfx.py lista                          o que esta instalado

O som instalado substitui o sintetizado de mesmo nome; nomes novos passam a valer em som().
Outra gravacao do mesmo som entra como nome-2, nome-3: o motor alterna entre elas.
"""
import hashlib, json, re, subprocess, sys, tempfile, time
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent / "assets/sons"
INDEX = LIB / "sons.json"


def die(m):
    sys.exit("erro: " + m)


def index():
    return json.loads(INDEX.read_text()) if INDEX.exists() else {}


def install(name, raw, meta, cut=None):
    if not re.fullmatch(r"[a-z][a-z0-9_]*(-[2-9])?", name):
        die(f"nome invalido: {name}")
    LIB.mkdir(parents=True, exist_ok=True)
    # corte com rampas curtas, para nao estalar
    trim = f"atrim={cut[0]}:{cut[1]},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st={max(cut[1] - cut[0] - .06, 0):.3f}:d=0.06" if cut else "anull"
    with tempfile.NamedTemporaryFile() as f:
        f.write(raw); f.flush()
        tmp = LIB / f".{name}.wav"
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", trim, "-t", "30", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", tmp], capture_output=True, text=True)
    if r.returncode:
        tmp.unlink(missing_ok=True); die(f"{name}: arquivo de audio invalido ({r.stderr.strip()[:150]})")
    tmp.replace(LIB / f"{name}.wav")
    d = index(); d[name] = {**meta, "sha256_original": hashlib.sha256(raw).hexdigest(), "em": time.strftime("%Y-%m-%d")}
    INDEX.write_text(json.dumps(d, indent=1, ensure_ascii=False))
    print("instalado:", name)


def main():
    cmd, *a = sys.argv[1:] or [""]
    pairs = lambda l: dict(x.split("=", 1) if "=" in x else die(f"use nome=valor, nao '{x}'") for x in l)
    if cmd == "importar" and a:
        for n, f in pairs(a).items():
            p = Path(f).expanduser()
            if not p.is_file():
                die(f"nao achei {p}")
            install(n, p.read_bytes(), {"slug": p.stem, "fonte": "arquivo local", "licenca": "conferir na origem"})
    elif cmd == "importar-pasta" and a:
        root = Path(a[0]).expanduser()
        if not root.is_dir():
            die(f"nao achei {root}")
        cuts = json.loads((root / "cortes.json").read_text()) if (root / "cortes.json").exists() else {}
        for d in sorted(p for p in root.iterdir() if p.is_dir()):
            rec = cuts.get(d.name, {})
            for f in rec:
                if not (d / f).is_file():
                    die(f"cortes.json cita {d.name}/{f}, que nao existe")
            rest = sorted(f.name for f in d.iterdir() if f.suffix.lower() in (".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aif", ".aiff") and f.name not in rec)
            files = [(d / f, c) for f, l in [*rec.items(), *((f, [None]) for f in rest)] for c in l]
            if len(files) > 9:
                print(f"aviso: {d.name} tem {len(files)} sons; uso os 9 primeiros")
            for i, (f, c) in enumerate(files[:9], 1):
                install(d.name + (f"-{i}" if i > 1 else ""), f.read_bytes(), {"slug": f.stem, "corte": c, "fonte": "baixado pela pessoa", "licenca": "conferir na origem"}, c)
            for i in range(len(files) + 1, 10) if files else ():      # sobras de uma importacao maior
                n = f"{d.name}-{i}"
                if (LIB / f"{n}.wav").exists():
                    (LIB / f"{n}.wav").unlink(); x = index(); x.pop(n, None); INDEX.write_text(json.dumps(x, indent=1, ensure_ascii=False))
            print(f"{d.name}: {min(len(files), 9)} gravacoes")
    elif cmd == "lista":
        for n, m in index().items():
            print(f"{n:14} {m['slug']:34} {m['licenca']}")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
