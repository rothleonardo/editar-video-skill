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

| O quê | Para quê |
|---|---|
| Python 3, `ffmpeg` com libass | todos os scripts (sem pacotes do pip) |
| Node.js 22 ou mais novo | renderizar as animações (sem pacotes do npm) |
| Chromium | desenhar os quadros |
| FilmCraft | montar a timeline e exportar |
| `whisper-cli` | transcrever a voz |

### Mac

Adaptada para o macOS, mas **ainda não testada em um Mac de verdade**.

```sh
brew install python node ffmpeg-full whisper.cpp
brew install --cask filmcraft
npx playwright install chromium-headless-shell
echo 'export PATH="$(brew --prefix ffmpeg-full)/bin:$PATH"' >> ~/.zshrc
```

Instale também as fontes da skill, usadas nos textos feitos dentro do FilmCraft:

```sh
cp editar-video/assets/fontes/*.ttf ~/Library/Fonts/
```

Abra um terminal novo depois. O `ffmpeg` comum do Homebrew não serve para os cartões de código, porque vem sem libass. O `ffmpeg-full` não entra no PATH sozinho, por isso a última linha.

### Linux (Arch)

É onde a skill é usada e testada.

```sh
sudo pacman -S python nodejs npm ffmpeg whisper-cpp flatpak
npx playwright install chromium-headless-shell
```

O FilmCraft precisa ser a versão Flatpak (`ai.storyteller.filmcraft`), disponível nos [downloads do projeto](https://github.com/storytold/filmcraft/releases/latest).

### Se algo não for encontrado

As variáveis `FILMCRAFT_BIN`, `CHROMIUM` e `WHISPER_CLI` aceitam o caminho do executável. Se a animação falhar por causa da placa de vídeo, use `MOTION_CPU=1`.

Modelo de transcrição:

```sh
mkdir -p ~/.local/share/editar-video/models
curl -L -o ~/.local/share/editar-video/models/ggml-small-q5_1.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin
```

## Chave (opcional)

Fica fora do repositório. Nunca a coloque aqui.

- `~/.config/editar-video/gemini.key`: gera a narração com voz sintética. Sem ela, grave a própria voz.

## Usar

No Claude Code, peça normalmente: "faz um vídeo sobre Docker" ou "edita essa gravação". Os vídeos ficam em `~/video-editor/<nome>/`.

## Antes de tornar público

Os sons em `editar-video/assets/sons/` foram baixados de terceiros e estão marcados como "conferir na origem" em `sons.json`. Confira as licenças ou remova os arquivos. Sem eles, os sons básicos são sintetizados; os demais precisam ser repostos.

As licenças das fontes (Geist, JetBrains Mono) e do Three.js acompanham os arquivos.
