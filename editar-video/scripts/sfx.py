#!/usr/bin/env python3
"""Biblioteca de efeitos sonoros do canal, a partir do SFXMint (CC0).

  sfx.py buscar "camera shutter" [n]    candidatos (busca em ingles; 20 consultas/dia sem chave, 100 com)
  sfx.py pagina <pasta> [nome="busca"]  pagina para a pessoa ouvir e escolher, ao lado do som atual
  sfx.py escolher nome=slug [...]       poe na fila, na ordem de importancia
  sfx.py baixar [nome=slug ...]         instala os dados, ou a fila (precisa de chave gratuita; pode repetir)
  sfx.py importar nome=arquivo [...]    instala um arquivo baixado pelo site ou de outra fonte
  sfx.py importar-pasta <pasta>         importa <pasta>/<nome>/* (ate 9 por nome). Um <pasta>/cortes.json, {nome: {arquivo: [[ini, fim], ...]}},
                                        define ordem e recortes; o que nao estiver nele entra inteiro, depois
  sfx.py lista                          o que esta instalado e de onde veio

Limites da conta gratis: 3 downloads por dia e 10 por mes via API. Ouvir e livre. Baixe so o que foi
escolhido. A chave fica em SFXMINT_API_KEY ou em ~/.config/editar-video/sfxmint.key.
O som instalado substitui o sintetizado de mesmo nome; nomes novos passam a valer em som().
Outra gravacao do mesmo som entra como nome-2, nome-3: o motor alterna entre elas.
"""
import hashlib, html, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent / "assets/sons"
QUEUE = LIB / "fila.json"
INDEX, SITE = LIB / "sons.json", "https://sfxmint.com"
KEY = Path.home() / ".config/editar-video/sfxmint.key"
# nome no motor: (para que serve, busca, duracao maxima em ms)
ROLES = {
    "sopro": ("Troca rápida, objeto passando", "short soft air whoosh", 1000),
    "sopro_longo": ("Transição de cena", "deep cinematic whoosh transition", 3000),
    "subida": ("Tensão antes da revelação", "short riser build up", 3000),
    "tique": ("Letra ou número aparecendo", "soft subtle ui tick", 1000),
    "tecla": ("Digitação, uma tecla", "single mechanical keyboard key press", 1000),
    "enter": ("Tecla Enter ou botão", "heavy keyboard enter key press", 1000),
    "impacto": ("Chegada do dado importante", "deep cinematic impact hit", 3000),
    "brilho": ("Reflexo, detalhe elegante", "soft shimmer sparkle", 3000),
    "pop": ("Ícone ou cartão surgindo", "soft bubble pop ui", 1000),
}


def die(m):
    sys.exit("erro: " + m)


def key():
    return os.environ.get("SFXMINT_API_KEY") or (KEY.read_text().strip() if KEY.exists() else "")


def get(url, auth=False):
    h = {"User-Agent": "Mozilla/5.0 (compatible; sfx-client/1.0)"}
    if key():
        h["Authorization"] = "Bearer " + key()
    elif auth:
        die(f"falta a chave gratuita do SFXMint. Crie a conta em {SITE} e salve a chave em {KEY}")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=30) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        body = e.read(400).decode(errors="replace")
        die({401: "chave recusada pelo SFXMint", 402: "cota de downloads esgotada", 429: "limite do SFXMint atingido; tente amanha"}.get(e.code, f"SFXMint respondeu {e.code}") + f" ({body[:200]})")
    except OSError as e:
        die(f"sem acesso ao SFXMint: {e}")


def search(q, n=4, max_ms=None):
    p = {"q": q, "limit": n, "response": "structured"}
    if max_ms:
        p["max_duration_ms"] = max_ms
    d = json.loads(get(f"{SITE}/api/v1/search?" + urllib.parse.urlencode(p)))
    ok = [c for c in (d.get("candidates") or d.get("near_matches") or []) if re.fullmatch(r"[a-z0-9-]+", c.get("slug", "")) and c.get("license", "CC0").startswith("CC0")]
    return [{"slug": c["slug"], "title": c["title"], "ms": c.get("audible_ms") or c.get("duration_ms")} for c in ok][:n]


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


def page(folder, extra):
    out = Path(folder).expanduser(); (out / "atuais").mkdir(parents=True, exist_ok=True)
    cache = out / "candidatos.json"; found = json.loads(cache.read_text()) if cache.exists() else {}
    roles = {**ROLES, **{n: (q, q, 3000) for n, q in extra.items()}}
    for n, (_, q, ms) in roles.items():
        if found.get(n, {}).get("q") != q:                     # busca repetida nao gasta consulta
            found[n] = {"q": q, "c": search(q, 4, ms)}
            cache.write_text(json.dumps(found, indent=1, ensure_ascii=False))
    import sons
    rows = []
    for n, (use, *_ ) in roles.items():
        opts = []
        if n in sons.SOUNDS or (LIB / f"{n}.wav").exists():
            sons.render({"dur": 2.5, "ini": 0, "sons": [{"nome": n, "t": 1.1, "db": 6}]}, out / f"atuais/{n}.wav")
            opts.append(("", "Atual", "o que a skill usa hoje", f"atuais/{n}.wav"))
        opts += [(c["slug"], c["title"], f"{c['ms'] / 1000:.1f} s".replace(".", ","), f"{SITE}/dl/{c['slug']}.mp3") for c in found[n]["c"]]
        e = html.escape
        rows.append(f'<section><h2>{e(n)}</h2><p>{e(use)}</p><div class="g">' + "".join(
            f'<div class="c"><button class="play" data-src="{e(u)}" aria-label="Ouvir {e(t)}">▶</button><label><input type="radio" name="{e(n)}" value="{e(s)}"{" checked" if not s else ""}><span><b>{e(t)}</b><small>{e(d)}</small></span></label></div>' for s, t, d, u in opts) + "</div></section>")
    (out / "ouvir.html").write_text(PAGE.replace("%ROWS%", "".join(rows)))
    print(out / "ouvir.html")


PAGE = """<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sons do canal</title><style>
:root{color-scheme:dark}body{margin:0;background:#0b0b0b;color:#f3f3f3;font:16px/1.45 Geist,system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:40px 24px 140px}
h1{font-size:34px;letter-spacing:-.04em;margin:0 0 6px}h2{font:600 18px "JetBrains Mono",monospace;margin:0}p{color:#a5a5a5;margin:2px 0 12px}section{border-top:1px solid #262626;padding:22px 0}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}.c{display:flex;gap:12px;align-items:center;background:#161616;border:1px solid #262626;border-radius:14px;padding:12px}.c:has(:checked){border-color:#f3f3f3}
.play{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:#f3f3f3;color:#0b0b0b;font-size:15px;cursor:pointer}.play.on{background:#8a8a8a}label{display:flex;gap:10px;cursor:pointer;flex:1;min-width:0}small{display:block;color:#a5a5a5}b{font-weight:500}input{accent-color:#fff}
footer{position:fixed;inset:auto 0 0;background:#111;border-top:1px solid #262626;padding:14px 24px;display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap}#copia{border:0;border-radius:99px;padding:12px 22px;background:#f3f3f3;color:#0b0b0b;font:600 15px inherit;cursor:pointer}#txt{font:13px "JetBrains Mono",monospace;color:#a5a5a5;user-select:all;overflow-wrap:anywhere}:focus-visible{outline:2px solid #fff;outline-offset:3px}
</style><main><h1>Sons do canal</h1><p>Ouça, marque um por grupo e copie a escolha para o Claude. Quem ficar em “Atual” não muda.</p>%ROWS%</main><footer><button id="copia">Copiar escolhas</button><span id="txt" aria-live="polite"></span></footer><script>
let a,b;const T=document.getElementById('txt'),val=()=>[...document.querySelectorAll('input:checked')].filter(i=>i.value).map(i=>i.name+'='+i.value).join(' ')||'manter todos os atuais',mostra=()=>T.textContent=val();
document.onclick=e=>{const p=e.target.closest('.play');if(!p)return;a?.pause();b?.classList.remove('on');b=p;a=new Audio(p.dataset.src);p.classList.add('on');a.onended=()=>p.classList.remove('on');a.play().catch(()=>{p.classList.remove('on');T.textContent='Não consegui tocar este som. Confira a internet.'})};
document.onchange=mostra;mostra();document.getElementById('copia').onclick=async e=>{try{await navigator.clipboard.writeText(val());e.target.textContent='Copiado';setTimeout(()=>e.target.textContent='Copiar escolhas',1500)}catch{getSelection().selectAllChildren(T)}};
</script></html>"""


def main():
    cmd, *a = sys.argv[1:] or [""]
    pairs = lambda l: dict(x.split("=", 1) if "=" in x else die(f"use nome=valor, nao '{x}'") for x in l)
    if cmd == "buscar" and a:
        for c in search(a[0], int(a[1]) if len(a) > 1 else 8):
            print(f"{c['slug']:34} {c['ms']:>5} ms  {c['title']}")
    elif cmd == "pagina" and a:
        page(a[0], pairs(a[1:]))
    elif cmd == "escolher" and a:
        LIB.mkdir(parents=True, exist_ok=True)
        q = {**(json.loads(QUEUE.read_text()) if QUEUE.exists() else {}), **pairs(a)}
        QUEUE.write_text(json.dumps(q, indent=1)); print("na fila:", " ".join(f"{n}={v}" for n, v in q.items()))
    elif cmd == "baixar":
        todo = pairs(a) or (json.loads(QUEUE.read_text()) if QUEUE.exists() else {})
        for n, slug in todo.items():
            if not re.fullmatch(r"[a-z0-9-]+", slug):
                die(f"slug invalido: {slug}")
            if index().get(n, {}).get("slug") == slug:
                print("ja instalado:", n); continue
            install(n, get(f"{SITE}/dl/{slug}.wav", auth=True), {"slug": slug, "fonte": f"{SITE}/sounds/{slug}", "licenca": "CC0-1.0"})
    elif cmd == "importar" and a:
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
        if QUEUE.exists():
            print("na fila:", ", ".join(n for n, v in json.loads(QUEUE.read_text()).items() if index().get(n, {}).get("slug") != v) or "nada")
        print("sintetizados:", ", ".join(n for n in ROLES if n not in index()) or "nenhum")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
