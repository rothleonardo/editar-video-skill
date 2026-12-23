#!/usr/bin/env python3
"""Cliente do FilmCraft: abre o editor e manda comandos para a janela aberta.

  fc.py start [projeto.fcproj]        abre o editor (ou reaproveita o que ja esta aberto)
  fc.py status                        diz se o editor responde e qual sequencia esta ativa
  fc.py exec <comando> ['<json>']     roda um comando e imprime o resultado
  fc.py run <arquivo.jsonl | ->       varios comandos, um {"id","params"} por linha; para no 1o erro
  fc.py describe <filtro>             parametros dos comandos cujo id contem o filtro
  fc.py clips [V1|A1|...]             clipes da sequencia ativa, com tempos em segundos
  fc.py shot <saida.png> <segundos>   imagem do monitor Program naquele instante

Como modulo: from fc import FilmCraft; fc = FilmCraft(); fc("playhead.set", seconds=2)
"""
import json
import os
import secrets
import socket
import subprocess
import sys
import time
from pathlib import Path

APP = "ai.storyteller.filmcraft"
MAC = sys.platform == "darwin"
PORT = int(os.environ.get("FILMCRAFT_CONTROL_PORT", "9886"))
STATE = Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state")) / "editar-video"
TOKEN = STATE / "token"
TICKS = 254_016_000_000


class FilmCraftError(RuntimeError):
    pass


class EditorClosed(FilmCraftError):
    pass


def ticks(seconds):
    return round(seconds * TICKS)


class FilmCraft:
    def __init__(self, timeout=600):
        if not TOKEN.exists():
            raise EditorClosed("editor nao iniciado por aqui: rode `fc.py start`")
        self.token = None
        self._connect(timeout)
        try:
            self.call("auth", token=TOKEN.read_text().strip())
        except FilmCraftError:
            # Ate a 0.21.x nao existe `auth`: o token vai junto da primeira requisicao.
            self._connect(timeout)
            self.token = TOKEN.read_text().strip()
            self.call("engine.execute", command="jobs.list", params={})

    def _connect(self, timeout):
        try:
            self.sock = socket.create_connection(("127.0.0.1", PORT), timeout=5)
        except OSError as e:
            raise EditorClosed(f"FilmCraft nao responde na porta {PORT}: rode `fc.py start`") from e
        self.sock.settimeout(timeout)
        self.file = self.sock.makefile("rw", encoding="utf-8")
        self.n = 0

    def call(self, method, **params):
        self.n += 1
        request = {"id": self.n, "method": method, "params": params}
        if self.token:
            request["token"] = self.token
        self.file.write(json.dumps(request) + "\n")
        self.file.flush()
        line = self.file.readline()
        if not line:
            raise FilmCraftError(f"{method}: conexao encerrada pelo editor")
        reply = json.loads(line)
        if not reply.get("ok"):
            raise FilmCraftError(f"{method}: {reply.get('error')}")
        return reply.get("result")

    def __call__(self, command, /, **params):
        try:
            return self.call("engine.execute", command=command, params=params)
        except FilmCraftError as e:
            raise FilmCraftError(f"{command} {json.dumps(params, ensure_ascii=False)[:300]}: {e}") from None

    def wait_jobs(self, timeout=600):
        """Espera tarefas em segundo plano (transcricao, TTS, export) terminarem."""
        end = time.time() + timeout
        while time.time() < end:
            jobs = self("jobs.list")
            jobs = jobs.get("jobs", jobs) if isinstance(jobs, dict) else jobs
            busy = [j for j in jobs if str(j.get("status", j.get("state", ""))).lower()
                    in ("running", "queued", "pending")]
            if not busy:
                return jobs
            time.sleep(0.5)
        raise FilmCraftError("tarefa em segundo plano passou do tempo limite")


def launcher():
    """Como abrir o editor: FILMCRAFT_BIN, o aplicativo do Mac ou o Flatpak."""
    if os.environ.get("FILMCRAFT_BIN"):
        return [os.environ["FILMCRAFT_BIN"]]
    if not MAC:
        return ["flatpak", "run", APP]
    for base in (Path("/Applications"), Path.home() / "Applications"):
        exe = base / "FilmCraft.app/Contents/MacOS/FilmCraft"
        if exe.exists():
            return [str(exe)]
    raise FilmCraftError("FilmCraft nao encontrado. Instale com: brew install --cask filmcraft")


def running():
    if MAC:
        return subprocess.run(["pgrep", "-x", "FilmCraft"], capture_output=True).returncode == 0
    out = subprocess.run(["flatpak", "ps", "--columns=application"], capture_output=True, text=True).stdout
    return APP in out.split()


def start(project=None):
    try:
        fc = FilmCraft()
    except EditorClosed:
        fc = None
    if fc is None:
        if running():
            raise FilmCraftError("o FilmCraft ja esta aberto sem o canal de controle. "
                                 "Peca para a pessoa salvar e fechar, e rode `start` de novo.")
        cmd = launcher()
        STATE.mkdir(parents=True, exist_ok=True)
        fd = os.open(TOKEN, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(secrets.token_hex(32))
        env = dict(os.environ, FILMCRAFT_CONTROL_TOKEN=TOKEN.read_text())
        log = open(STATE / "filmcraft.log", "w")
        subprocess.Popen([*cmd, "--control", str(PORT), "--empty", "--no-recover"],
                         env=env, stdout=log, stderr=log, stdin=subprocess.DEVNULL, start_new_session=True)
        for _ in range(60):
            time.sleep(0.5)
            try:
                fc = FilmCraft()
                break
            except EditorClosed:
                pass
        else:
            raise FilmCraftError(f"o editor nao abriu o canal de controle; veja {STATE}/filmcraft.log")
    if project:
        fc("file.open", path=str(Path(project).resolve()))
    return fc


def show(value):
    print(json.dumps(value, ensure_ascii=False, indent=1))


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return
    cmd, args = argv[0], argv[1:]
    if cmd == "start":
        start(args[0] if args else None)
        print(f"editor pronto na porta {PORT}")
        return
    fc = FilmCraft()
    if cmd == "status":
        show(fc("state.inspect"))
    elif cmd == "exec":
        show(fc(args[0], **(json.loads(args[1]) if len(args) > 1 else {})))
    elif cmd == "run":
        src = sys.stdin if args[0] == "-" else open(args[0], encoding="utf-8")
        for i, line in enumerate(src, 1):
            if line.strip() and not line.lstrip().startswith("#"):
                step = json.loads(line)
                try:
                    show(fc(step["id"], **step.get("params", {})))
                except FilmCraftError as e:
                    raise FilmCraftError(f"linha {i}: {e}") from None
    elif cmd == "describe":
        cmds = fc.call("engine.commands")
        for c in cmds.get("commands", cmds) if isinstance(cmds, dict) else cmds:
            if args[0].lower() in c["id"].lower():
                print(c["id"], c["params"])
    elif cmd == "clips":
        show(clips(fc, args[0] if args else None))
    elif cmd == "shot":
        fc("file.exportFrame", path=str(Path(args[0]).resolve()), format="png",
           target="program", time=ticks(float(args[1])))
        print(args[0])
    else:
        raise FilmCraftError(f"subcomando desconhecido: {cmd}")


def clips(fc, track=None):
    seq = fc("sequence.inspect")
    return [{"id": c["clip"], "trilha": name, "nome": c["name"],
             "ini": round(c["start"] / TICKS, 3), "fim": round(c["end"] / TICKS, 3)}
            for kind, letter in (("video", "V"), ("audio", "A"))
            for i, t in enumerate(seq[kind], 1) if track in (None, name := f"{letter}{i}")
            for c in t["items"]]


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (FilmCraftError, json.JSONDecodeError) as e:
        sys.exit(f"erro: {e}")
