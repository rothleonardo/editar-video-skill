#!/usr/bin/env python3
"""Narracao com o Gemini 3.8 TTS. Um pedido por roteiro, porque a cota gratuita conta pedidos por dia.

  narrar.py <roteiro.txt> <saida.wav> [--voz pt-br-techagent-4] [--estilo "..."] [--lite] [--nova]
Sem --voz e --estilo, usa a voz do canal e o estilo aprovado.
Linhas "# ..." do roteiro sao ignoradas. Emocao geral vai em --estilo; momentos vao no texto: <short pause>, <sigh>.
O mesmo texto, voz e estilo reaproveitam o audio guardado, sem gastar cota; --nova pede outra interpretacao.
Chave: ~/.config/editar-video/gemini.key (nunca mostrar). O texto vai para o Google: nada de dado pessoal no roteiro.
"""
import argparse, base64, hashlib, json, os, shutil, sys, time, urllib.error, urllib.request, wave
from pathlib import Path

URL = os.environ.get("GEMINI_URL", "https://generativelanguage.googleapis.com/v1beta/interactions")
KEY = Path(os.environ.get("GEMINI_KEY_FILE", Path.home() / ".config/editar-video/gemini.key"))
CACHE = Path(os.environ.get("GEMINI_CACHE", Path.home() / ".local/share/editar-video/narracoes"))

VOZ = "pt-br-techagent-4"      # voz do canal, escolhida pela pessoa
ESTILO = "Narrador jovem do Brasil, português brasileiro nativo sem sotaque estrangeiro, contando uma história absurda que viveu. Ritmo rápido de vídeo curto, suspense no começo, urgência na fuga e vitória empolgada no final."


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("roteiro"); a.add_argument("saida"); a.add_argument("--voz", default=VOZ); a.add_argument("--estilo", default=ESTILO)
    a.add_argument("--lite", action="store_true"); a.add_argument("--nova", action="store_true")
    a = a.parse_args()
    text = "\n".join(l for l in Path(a.roteiro).read_text().splitlines() if not l.startswith("#")).strip()
    if not text:
        sys.exit("erro: roteiro vazio")
    model = "gemini-3.8-flash-lite-tts" if a.lite else "gemini-3.8-flash-tts"
    CACHE.mkdir(parents=True, exist_ok=True)
    kept = CACHE / (hashlib.sha256(json.dumps([model, a.voz, a.estilo, text]).encode()).hexdigest()[:20] + ".wav")
    if kept.exists() and not a.nova:
        shutil.copy(kept, a.saida); print(f"{a.saida}: reaproveitado, sem gastar cota"); return
    if not KEY.exists() or not KEY.read_text().strip():
        sys.exit(f"erro: falta a chave em {KEY}")
    part = {"type": "text", "text": text}
    if a.estilo:
        part["annotations"] = [{"type": "speech_metadata", "style": a.estilo}]
    body = {"model": model, "input": [{"type": "user_input", "content": [part]}], "response_format": {"type": "audio"},
            "generation_config": {"speech_config": [{"voice": a.voz}]}}
    req = urllib.request.Request(URL, json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": KEY.read_text().strip()})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        raw = e.read().decode(errors="replace")
        try:
            raw = json.loads(raw)["error"]["message"]
        except Exception:
            pass
        sys.exit(f"erro {e.code}: {'limite da cota atingido. ' if e.code == 429 else ''}{raw[:500]}")     # sem repetir sozinho: cada tentativa pode contar
    except OSError as e:
        sys.exit(f"erro de rede: {e}")
    audio = [c["data"] for s in d.get("steps", []) if s.get("type") == "model_output" for c in s.get("content", []) if c.get("type") == "audio" and c.get("data")]
    if not audio:
        sys.exit("erro: a resposta veio sem audio: " + json.dumps(d)[:400])
    raw = base64.b64decode(audio[-1])
    if kept.exists():
        kept.rename(kept.with_name(f"{kept.stem}-{int(time.time())}.wav"))      # guarda a interpretacao anterior
    if raw[:4] == b"RIFF":
        kept.write_bytes(raw)
    else:
        with wave.open(str(kept), "wb") as w:
            w.setparams((1, 2, 24000, 0, "NONE", "")); w.writeframes(raw)
    shutil.copy(kept, a.saida)
    print(f"{a.saida}: voz {a.voz}, {model}, 1 pedido usado")


main()
