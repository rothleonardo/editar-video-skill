#!/usr/bin/env python3
"""Monta a edicao no FilmCraft aberto, um bloco por vez, a partir de <pasta>/plano.json.

  montar.py <pasta> cortes      sequencia nova: fundo, tela e voz ja cortadas
  montar.py <pasta> tempos      so regrava tempos.json (depois de cortes feitos a mao)
  montar.py <pasta> visual      zooms na tela e cartoes por cima; com "motion": true, motion.mp4 e sons.wav
  montar.py <pasta> textos      titulos e destaques
  montar.py <pasta> legendas    legendas a partir da transcricao
  montar.py <pasta> audio       musica de fundo e capitulos
  montar.py <pasta> conferir [n]  folha de contato com n quadros (padrao 6) em conferir.png

Cada bloco so mexe nas proprias trilhas e pode ser repetido. Antes de mexer, salva uma copia em
versoes/. Os tempos do plano sao da GRAVACAO; a posicao na timeline e lida dos clipes de voz que
estao la, entao ajustes feitos a mao nos cortes sao respeitados.
"""
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from fc import TICKS, FilmCraft, FilmCraftError, ticks  # noqa: E402

BRAND = json.loads((Path(__file__).parent.parent / "assets/marca.json").read_text())
FPS = 30
FUNDO, TELA, CARTOES, TEXTOS = 0, 1, 2, 3   # V1..V4
VOZ, MUSICA, SONS = 0, 1, 2                 # A1, A2, A3
RAMPA = 0.45                                # segundos de entrada e saida do zoom


def probe(path):
    p = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration",
                        "-of", "json", str(path)], capture_output=True, text=True)
    if p.returncode:
        raise FilmCraftError(f"nao consegui ler {path}: {p.stderr.strip()}")
    d = json.loads(p.stdout)
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), {})
    return v.get("width"), v.get("height"), float(d["format"].get("duration", 0))


class Edit:
    def __init__(self, folder):
        self.dir = Path(folder).resolve()
        self.plan = json.loads((self.dir / "plano.json").read_text())
        self.motion_mode = bool(self.plan.get("motion"))
        self.tr = self.transcript()
        self.words = self.tr["palavras"]
        self.short = self.plan.get("formato", "short") == "short"
        self.W, self.H = (1080, 1920) if self.short else (1920, 1080)
        self.project = self.dir / f"{self.dir.name}.fcproj"
        self.fc = FilmCraft()

    def transcript(self):
        path = self.dir / "transcricao.json"
        if path.exists():
            return json.loads(path.read_text())
        # Video sem fala: a "voz" e silencio e a duracao vem do plano.
        total = float(self.plan["duracao"])
        if not (self.dir / "voz.wav").exists():
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(total),
                            str(self.dir / "voz.wav")], check=True)
        self.plan.setdefault("trechos", [{"ini": 0, "fim": total}])
        return {"duracao": total, "silencios": [], "palavras": []}

    def tempos(self):
        """Tempos na timeline, para as cenas de motion casarem com a fala e com a gravacao."""
        voice, ws = self.voice(), []
        for w in self.words:
            t = self.on_timeline(w, voice)
            if t:
                ws.append({"i": w["i"], "t": w["t"], "ini": round(t[0], 3), "fim": round(t[1], 3)})
        out = {"duracao": round(max(at + e - s for s, e, at in voice), 3), "palavras": ws,
               "fonte": str(self.source()) if self.plan.get("fonte") else None,
               "trechos": [{"t": round(at, 4), "ini": round(s, 4), "fim": round(e, 4)} for s, e, at in voice]}
        (self.dir / "tempos.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
        print(f"tempos.json: {out['duracao']}s, {len(ws)} palavras")

    # ---- tempos -------------------------------------------------------------------------------
    def span(self, item):
        """Intervalo na gravacao: por palavras (`de`/`ate`, inclusivos) ou segundos (`ini`/`fim`)."""
        if "ini" in item:
            return float(item["ini"]), float(item["fim"])
        return self.words[item["de"]]["ini"], self.words[item.get("ate", item["de"])]["fim"]

    def tracks(self, kind):
        return self.fc("sequence.inspect")[kind]

    def voice(self):
        """[(gravacao_ini, gravacao_fim, timeline_ini)] dos clipes de voz que estao na timeline."""
        return [(c["sourceIn"] / TICKS, c["sourceOut"] / TICKS, c["start"] / TICKS)
                for c in sorted(self.tracks("audio")[VOZ]["items"], key=lambda c: c["start"])]

    def on_timeline(self, item, voice):
        """Onde o intervalo aparece na timeline, ou None se foi todo cortado."""
        a, b = self.span(item)
        hits = [(at + max(a, s) - s, at + min(b, e) - s) for s, e, at in voice if min(b, e) - max(a, s) > 0.01]
        return (min(h[0] for h in hits), max(h[1] for h in hits)) if hits else None

    def snapped(self, item, voice):
        """Como on_timeline, mas encosta nos cortes vizinhos, para a tela nao piscar atras."""
        t = self.on_timeline(item, voice)
        if not t:
            return None
        cuts = [at for _, _, at in voice] + [at + e - s for s, e, at in voice]
        near = [min(cuts, key=lambda c: abs(c - x)) for x in t]
        a, b = (c if abs(c - x) < 0.35 else x for c, x in zip(near, t))
        return (a, b) if b > a else t

    # ---- projeto ------------------------------------------------------------------------------
    def is_open(self):
        return str(self.dir / "voz.wav") in json.dumps(self.fc("media.status"), ensure_ascii=False)

    def leave_current(self):
        """Salva o projeto que esta na janela antes de troca-lo por este."""
        try:
            self.fc("sequence.inspect")
        except FilmCraftError:
            return                      # janela vazia
        try:
            self.fc("file.save")
        except FilmCraftError as e:
            raise FilmCraftError("ha outro projeto aberto que nunca foi salvo; peca para a pessoa "
                                 f"salvar ou fechar antes de continuar ({e})") from None

    def open(self):
        if not self.is_open():
            self.leave_current()
            self.fc("file.open", path=str(self.project))

    def snapshot(self, block):
        d = self.dir / "versoes"
        d.mkdir(exist_ok=True)
        self.fc("file.saveCopy", path=str(d / f"{time.strftime('%m%d-%H%M%S')}-antes-{block}.fcproj"))

    def clear(self, kind, index):
        ids = [c["clip"] for c in self.tracks(kind)[index]["items"]]
        if ids:
            self.fc("timeline.delete", clips=ids, ripple=False)

    def load(self, *paths):
        paths = [str(Path(p) if Path(p).is_absolute() else self.dir / p) for p in paths]
        for p in paths:
            if not Path(p).exists():
                raise FilmCraftError(f"arquivo do plano nao existe: {p}")
        r = self.fc("file.import", paths=paths)
        if r["errors"] or len(r["items"]) != len(paths):
            raise FilmCraftError(f"falha ao importar {paths}: {r['errors']}")
        return r["items"]

    # ---- blocos -------------------------------------------------------------------------------
    def segments(self):
        """Trechos do plano, com as pausas internas encurtadas, em quadros inteiros."""
        breath = float(self.plan.get("pausa_max", 0.35 if self.short else 0.6))
        out = []
        for item in self.plan["trechos"]:
            a, b = self.span(item)
            parts = [[a, b]]
            for s, e in self.tr["silencios"]:
                if e - s > breath and a < s and e < b:
                    parts[-1][1] = s
                    parts.append([e, b])
            exact = "ini" in item          # tempo dado em segundos e exato; so palavras ganham folga
            out += [(a, b, exact and i == 0, exact and i == len(parts) - 1) for i, (a, b) in enumerate(parts)]
        padded, slack = [], min(breath, 0.35 if self.short else 0.6)
        for a, b, exact_a, exact_b in out:
            # Folga nas bordas para nao comer consoantes, sem invadir palavra que ficou de fora.
            before = max([w["fim"] for w in self.words if w["fim"] <= a + 0.01], default=0)
            after = min([w["ini"] for w in self.words if w["ini"] >= b - 0.01], default=self.tr["duracao"])
            a, b = a if exact_a else max(a - slack * 0.35, before), b if exact_b else min(b + slack * 0.5, after)
            if padded and 0 <= a - padded[-1][1] < 0.05:
                padded[-1][1] = b
            else:
                padded.append([a, b])
        return [(round(a * FPS), max(round(b * FPS), round(a * FPS) + 1)) for a, b in padded]

    def cortes(self):
        fc = self.fc
        if self.project.exists():
            self.open()
            self.snapshot("cortes")
            for i in range(4):
                self.clear("video", i)
            for i in range(len(self.tracks("audio"))):
                self.clear("audio", i)
            for t in fc("captions.list")["tracks"]:
                fc("captions.deleteTrack", track=t["id"])
        else:
            self.leave_current()
            fc("file.newProject", name=self.dir.name)
            fc("file.newSequence", name=self.dir.name, width=self.W, height=self.H, fps=FPS, video=4, audio=3)
            fc("file.saveAs", path=str(self.project))
        segs = self.segments()
        total = sum(b - a for a, b in segs) / FPS
        screen = None if self.motion_mode else self.plan.get("fonte")
        voice_item = self.load("voz.wav")[0]
        screen_item = self.load(screen)[0] if screen else None
        back = fc("file.newColorMatte", color=BRAND["fundo"], seconds=total)
        back = back.get("item", back.get("id"))
        fc("timeline.place", item=back, track="V1", seconds=0, duration={"seconds": total}, audio=False, insert=False)
        # Com sync lock, fundo e musica impediriam a pessoa de aparar a fala com ripple.
        for track in ("V1", "A2", "A3") + (("V3",) if self.motion_mode else ()):
            fc("timeline.setTrack", track=track, syncLock=False)
        at = 0
        for a, b in segs:
            where = dict(frame=at, sourceIn=ticks(a / FPS), duration=ticks((b - a) / FPS), insert=False)
            ids = fc("timeline.place", item=voice_item, track="A1", **where)["clips"]
            if screen_item is not None:
                ids += fc("timeline.place", item=screen_item, track="V2", audio=False, **where)["clips"]
                fc("clip.link", clips=ids)
            at += b - a
        if screen_item is not None:
            self.motion([])
        self.tempos()
        print(f"{len(segs)} trechos, {self.tr['duracao']:.1f}s -> {total:.1f}s")

    def fit_background(self):
        """Se a pessoa encurtou ou alongou os cortes, o fundo acompanha o novo fim."""
        back = self.tracks("video")[FUNDO]["items"]
        voice = self.tracks("audio")[VOZ]["items"]
        if len(back) == 1 and voice:
            frames = round((max(c["end"] for c in voice) - back[0]["end"]) / TICKS * FPS)
            if frames:
                self.fc("timeline.trim", clip=back[0]["clip"], edge="out", mode="regular", deltaFrames=frames)

    def framing(self, w, h, z):
        """Escala (%) e centro do clipe para um enquadramento. escala 1 = largura inteira visivel."""
        s = self.W / w * z["escala"]
        cx = self.W / 2 - (z.get("x", 0.5) - 0.5) * w * s
        cx = min(max(cx, self.W - w * s / 2), w * s / 2)
        mid = self.H * (0.45 if self.short else 0.5)
        if h * s <= self.H:
            cy = mid
        else:
            cy = min(max(mid - (z.get("y", 0.5) - 0.5) * h * s, self.H - h * s / 2), h * s / 2)
        return s * 100, cx, cy

    def motion(self, zooms):
        fc, voice = self.fc, self.voice()
        w, h, _ = probe(self.source())
        base = self.framing(w, h, {"escala": 1, **self.plan.get("tela", {})})
        keys = [(0.0, base)]          # estado da camera ao longo da timeline
        spans = sorted((t, z) for z in zooms if (t := self.on_timeline(z, voice)))
        for n, ((a, b), z) in enumerate(spans):
            view = self.framing(w, h, z)
            a = max(a, keys[-1][0])
            b = max(b, a + 2 * RAMPA)
            chained = n + 1 < len(spans) and spans[n + 1][0][0] - b < 0.8
            keys += [(a, keys[-1][1]), (a + RAMPA, view)]
            if chained:               # vai direto ao proximo zoom em vez de voltar e avancar
                keys.append((max(spans[n + 1][0][0], a + RAMPA), view))
            else:
                keys += [(b, view), (b + RAMPA, base)]

        def state(t):
            for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
                if t0 <= t < t1:
                    k = (t - t0) / (t1 - t0)
                    k = k * k * (3 - 2 * k)
                    return tuple(p + (q - p) * k for p, q in zip(v0, v1))
            return keys[-1][1] if t >= keys[-1][0] else keys[0][1]

        for c in self.tracks("video")[TELA]["items"]:
            a, b = c["start"] / TICKS, c["end"] / TICKS - 1 / FPS
            # Amostra a rampa em passos curtos: suave em qualquer corte, sem depender de curvas.
            times = {a, b}
            for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
                if v0 != v1:
                    times |= {t0 + (t1 - t0) * i / 6 for i in range(7)}
            times = sorted(t for t in times if a <= t <= b)
            views = [state(t) for t in times]
            fc("effects.reset", clip=c["clip"], effect="motion")
            for name, pick in (("scale", lambda v: v[0]), ("position", lambda v: [v[1], v[2]])):
                if all(v == views[0] for v in views):
                    fc("effects.setParam", clip=c["clip"], effect="motion", param=name, value=pick(views[0]))
                    continue
                for t, v in zip(times, views):
                    fc("effects.setParam", clip=c["clip"], effect="motion", param=name, value=pick(v),
                       time=ticks(t), keyframe=True)

    def source(self):
        p = Path(self.plan["fonte"])
        return p if p.is_absolute() else self.dir / p

    def visual(self):
        if self.motion_mode:
            self.clear("video", CARTOES)
            self.clear("audio", SONS)
            video, sound = self.load("motion.mp4", "sons.wav")
            self.fc("media.refreshChanged")       # o arquivo pode ter sido renderizado de novo
            self.fc("timeline.place", item=video, track="V3", seconds=0, audio=False, insert=False)
            self.fc("timeline.place", item=sound, track="A3", seconds=0, insert=False)
            print("motion.mp4 em V3, sons.wav em A3")
            return
        if self.plan.get("fonte"):
            self.motion(self.plan.get("zooms", []))
        self.clear("video", CARTOES)
        voice, n = self.voice(), 0
        cards = self.plan.get("cartoes", [])
        for card in cards:
            t = self.snapped(card, voice)
            if not t:
                print(f"aviso: cartao fora dos cortes, ignorado: {card['arquivo']}")
                continue
            item = self.load(card["arquivo"])[0]
            w, h, dur = probe(self.dir / card["arquivo"])
            length = t[1] - t[0]
            still = dur < 0.1
            if not still and dur < length - 0.05:
                print(f"aviso: {card['arquivo']} dura {dur:.1f}s, mas o trecho tem {length:.1f}s")
                length = dur
            clip = self.fc("timeline.place", item=item, track="V3", seconds=t[0], audio=False, insert=False,
                           duration={"seconds": length})["clips"][0]
            self.fc("effects.setParam", clip=clip, effect="motion", param="scale",
                    value=min(self.W / w, self.H / h) * 100)
            n += 1
        print(f"{len(self.plan.get('zooms', []))} zooms, {n} cartoes")

    def textos(self):
        self.clear("video", TEXTOS)
        voice, n = self.voice(), 0
        for item in self.plan.get("textos", []):
            t = self.snapped(item, voice)
            if not t:
                print(f"aviso: texto fora dos cortes, ignorado: {item['texto']}")
                continue
            text = item["texto"]
            size = item.get("tamanho", 92 if self.short else 84)
            box_w = self.W - (160 if self.short else 400)
            # Topo do short: abaixo da interface dos apps, acima da faixa da tela.
            y = {"topo": 0.13, "centro": 0.4}[item.get("posicao", "topo")] * self.H
            r = self.fc("graphics.newText", text=text, position=[(self.W - box_w) / 2, y], box=[box_w, size * 4],
                        size=size, font=BRAND["fonte"], fontStyle=BRAND["peso"], time=ticks(t[0]),
                        seconds=max(t[1] - t[0], 0.8), track=TEXTOS)
            self.fc("graphics.set", clip=r["clip"], layer=0, props={
                "align": "Center", "fill_color": item.get("cor", BRAND["texto"]), "stroke": True,
                "stroke_width": 10, "stroke_color": BRAND["fundo"]})
            n += 1
        print(f"{n} textos")

    def legendas(self):
        fc, voice = self.fc, self.voice()
        for t in fc("captions.list")["tracks"]:
            fc("captions.deleteTrack", track=t["id"])
        limit, lines = (18, 1) if self.short else (42, 2)
        cues, cur = [], []

        def flush():
            if cur:
                text = " ".join(w["t"] for w in cur)
                if lines == 2 and len(text) > limit:
                    cut = min((i for i, ch in enumerate(text) if ch == " "), key=lambda i: abs(i - len(text) / 2))
                    text = text[:cut] + "\n" + text[cut + 1:]
                cues.append([cur[0]["a"], cur[-1]["b"], text])
                cur.clear()

        placed = []
        for w in self.words:
            t = self.on_timeline(w, voice)
            if t and t[1] - t[0] >= 0.5 * (w["fim"] - w["ini"]):
                placed.append({"t": w["t"], "a": t[0], "b": t[1]})
        for w in sorted(placed, key=lambda w: w["a"]):
            if cur and (len(" ".join(x["t"] for x in cur)) + 1 + len(w["t"]) > limit * lines
                        or w["a"] - cur[-1]["b"] > 0.6 or cur[-1]["t"][-1] in ".?!"):
                flush()
            cur.append(w)
        flush()
        for a, b in zip(cues, cues[1:]):          # sem piscar entre legendas vizinhas
            if b[0] - a[1] < 0.6:
                a[1] = b[0]

        def stamp(s):
            ms = round(s * 1000)
            return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"

        srt = self.dir / "legendas.srt"
        srt.write_text("".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues, 1)))
        if cues:
            fc("captions.import", path=str(srt), name="Legendas", language="pt")
            # Tamanho em px para 1080 linhas; no short a margem livra a interface dos apps.
            fc("captions.setStyle", track="C1", font=BRAND["fonte"], fontStyle=BRAND["peso"],
               size=44 if self.short else 46, color=BRAND["texto"], background=True,
               backgroundColor=BRAND["legenda_fundo"], anchor="bottom", margin=0.24 if self.short else 0.07)
        print(f"{len(cues)} legendas")

    def audio(self):
        fc = self.fc
        self.clear("audio", MUSICA)
        music = self.plan.get("musica")
        if music:
            end = max(c["end"] for c in self.tracks("audio")[VOZ]["items"]) / TICKS
            src = Path(music["arquivo"]) if Path(music["arquivo"]).is_absolute() else self.dir / music["arquivo"]
            bed = self.dir / "musica_pronta.wav"
            # Normaliza e repete a musica ate o fim, com fades, para o volume nao depender do arquivo.
            p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-stream_loop", "-1", "-i", str(src), "-vn", "-t",
                                f"{end:.3f}", "-af", f"loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.5,"
                                f"afade=t=out:st={max(end-1.5,0):.3f}:d=1.5", "-ar", "48000", str(bed)],
                               capture_output=True, text=True)
            if p.returncode:
                raise FilmCraftError(p.stderr)
            clip = fc("timeline.place", item=self.load(bed)[0], track="A2", seconds=0, insert=False)["clips"][0]
            fc("clip.audioGain", clips=[clip], mode="set", db=music.get("db", -20))
        voice = self.voice()
        chapters = self.plan.get("capitulos", [])
        if chapters:
            fc("markers.clearAll")
        for ch in chapters:
            t = self.on_timeline({"de": ch["de"]}, voice)
            if t:
                fc("markers.addChapter", time=ticks(t[0]), name=ch["nome"])
        print(f"musica: {'sim' if music else 'nao'}, {len(chapters)} capitulos")

    def conferir(self, n=6):
        end = self.fc("sequence.inspect")["duration"] / TICKS
        with tempfile.TemporaryDirectory(dir=self.dir) as tmp:   # /tmp nao existe no sandbox do flatpak
            for i in range(n):
                self.fc("file.exportFrame", path=f"{tmp}/{i:03}.png", format="png", target="program",
                        time=ticks(end * (i + 0.5) / n))
            cols = min(n, 6 if self.short else 3)
            p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{tmp}/%03d.png", "-vf",
                                f"scale={320 if self.short else 640}:-1,tile={cols}x{-(-n//cols)}:padding=6",
                                "-frames:v", "1", str(self.dir / "conferir.png")], capture_output=True, text=True)
        if p.returncode:
            raise FilmCraftError(p.stderr)
        print(self.dir / "conferir.png", "tempos:", [round(end * (i + 0.5) / n, 1) for i in range(n)])


BLOCOS = ("cortes", "tempos", "visual", "textos", "legendas", "audio")


def main(argv):
    if len(argv) < 2 or argv[1] not in BLOCOS + ("conferir",):
        sys.exit(__doc__)
    ed, block = Edit(argv[0]), argv[1]
    if block == "conferir":
        ed.open()
        return ed.conferir(*map(int, argv[2:3]))
    if block != "cortes":
        if not ed.project.exists():
            sys.exit("erro: rode o bloco `cortes` primeiro")
        ed.open()
        ed.snapshot(block)
        ed.fit_background()
    getattr(ed, block)()
    ed.fc("playhead.set", seconds=0)
    ed.fc("file.save")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (FilmCraftError, KeyError, FileNotFoundError) as e:
        sys.exit(f"erro: {type(e).__name__}: {e}")
