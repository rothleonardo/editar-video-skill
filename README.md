# editar-video

Skill do Claude Code que roteiriza, narra, anima e monta shorts (9:16) e vídeos longos no FilmCraft: motion graphics, cenas 3D em blocos, legendas e efeitos sonoros.

- `editar-video/`: a skill principal
- `roteirizar-video/`: escreve e verifica os roteiros; a principal a usa quando o vídeo ainda não tem texto

## Instalar

```sh
mkdir -p ~/.claude/skills
cp -r editar-video roteirizar-video ~/.claude/skills/
```

As duas pastas precisam ficar lado a lado. Se você já tem versões delas instaladas, faça uma cópia antes.

## Requisitos

Feita e testada só no Linux (Arch).

| O quê | Para quê |
|---|---|
| Python 3, `ffmpeg` | todos os scripts (sem pacotes do pip) |
| Node.js 22 ou mais novo | renderizar as animações (sem pacotes do npm) |
| Chromium | desenhar os quadros: `npx playwright install chromium-headless-shell` |
| FilmCraft, em Flatpak (`ai.storyteller.filmcraft`) | montar a timeline e exportar |
| `whisper-cli` | transcrever a voz: `sudo pacman -S whisper-cpp` |

Modelo de transcrição:

```sh
mkdir -p ~/.local/share/editar-video/models
curl -L -o ~/.local/share/editar-video/models/ggml-small-q5_1.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin
```

## Chaves (opcionais)

Ficam fora do repositório. Nunca as coloque aqui.

- `~/.config/editar-video/gemini.key`: gera a narração com voz sintética. Sem ela, grave a própria voz.
- `~/.config/editar-video/sfxmint.key`: baixa novos efeitos sonoros.

## Usar

No Claude Code, peça normalmente: "faz um vídeo sobre Docker" ou "edita essa gravação". Os vídeos ficam em `~/video-editor/<nome>/`.

## Antes de tornar público

Os sons em `editar-video/assets/sons/` foram baixados de terceiros e estão marcados como "conferir na origem" em `sons.json`. Confira as licenças ou remova os arquivos. Sem eles, os sons básicos são sintetizados; os demais precisam ser repostos.

As licenças das fontes (Geist, JetBrains Mono) e do Three.js acompanham os arquivos.
