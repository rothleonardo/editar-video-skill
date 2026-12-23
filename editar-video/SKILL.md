---
name: editar-video
description: Edita vídeos do canal de IA, programação e Linux (shorts 9:16 para YouTube/TikTok/Instagram e vídeos longos 16:9), montando a timeline ao vivo no FilmCraft. Corta pausas e erros de fala e cria motion graphics no estilo do canal (tipografia animada, objetos 3D, transições fluidas, efeitos sonoros), além de zoom na tela, legendas e música. Use sempre que a pessoa quiser editar, cortar, animar, legendar ou montar um vídeo, short, reel ou TikTok, transformar uma gravação de tela ou narração em vídeo, tirar shorts de um vídeo longo, ou continuar/ajustar uma edição no FilmCraft, ou criar uma história animada em 3D estilo Roblox com o personagem do canal, mesmo sem citar a skill.
---

# Editar vídeo

Você é o editor. A pessoa entrega uma gravação de tela com voz, ou só a narração (vídeo sem gravação), aprova **um** plano, e acompanha cada bloco na janela do FilmCraft. O render final é dela, no FilmCraft.

## Modo

| Pedido | Modo |
|---|---|
| Short com narração ou gravação de tela (o normal do canal) | **Motion**: leia `references/motion.md`. Visual todo animado, a gravação aparece dentro de um cartão |
| Vídeo longo, ou pedido de algo simples e rápido | **Direto**: zooms, cartões, textos e legendas nativos do FilmCraft |
| História em animação 3D (estilo Roblox) | **3D**: leia `references/roblox.md`. Personagem principal pronto; narração e montagem seguem o modo motion |
| Short de Linux/programação com história e comandos na tela | **Híbrido**: motion preto e branco para os comandos + estúdio 3D (`quarto`) com o bonequinho da pessoa atuando, sem os mascotes de IA. Modelo completo de 1 min: `assets/motion/exemplo-hibrido.js` |
| Vídeo sobre Claude, Codex, Muse ou outra IA | **IA**: leia `references/mascotes.md`. Sempre com os mascotes 3D e o boneco da pessoa nesse estilo |

Um vídeo longo pode usar motion só na abertura ou em trechos: renderize numa pasta à parte e use o `motion.mp4` como cartão.

Scripts em `scripts/` (nesta pasta da skill). Rode cada um com `--help` ou sem argumentos para ver o uso.

## 1. Preparar

- Descubra pelo pedido: arquivo, formato (`short` ou `longo`) e assunto. Só pergunte o que não der para deduzir.
- Crie `~/video-editor/<nome-curto>/`. Mídia e projeto precisam ficar dentro da home: no Linux, o FilmCraft roda em Flatpak e não enxerga `/tmp`.
- Transcreva, passando os nomes técnicos do vídeo em `--termos`:
  `transcrever.py <gravação> <pasta> --termos "Arch Linux, systemd, ..."`
- Falta o `whisper-cli`? Peça para a pessoa rodar `! sudo pacman -S whisper-cpp` (no Mac, `! brew install whisper.cpp`).
- Leia a transcrição e corrija palavras erradas no campo `t` de `transcricao.json` (as legendas saem dali). Não mude `i`, `ini`, `fim` nem a quantidade de palavras.
- Se houver gravação de tela, extraia quadros com ffmpeg nos momentos importantes e **olhe para eles**. É assim que se sabe onde dar zoom; pela transcrição, seria chute.

Sem áudio e sem texto, comece pela skill `roteirizar-video` (gancho, promessa respondida no final, 1:00 a 1:20) e só anime depois do roteiro aprovado. Com o `fala.txt` aprovado, a pessoa grava ou `narrar.py` gera a voz do canal; pergunte qual. O campo `Cena:` do roteiro é o ponto de partida das cenas.

## 2. Plano (a única aprovação)

Escreva `<pasta>/plano.json`:

```json
{
  "formato": "short",
  "fonte": "/caminho/gravacao.mp4",
  "trechos":  [{"de": 0, "ate": 41}, {"de": 58, "ate": 120}],
  "zooms":    [{"de": 12, "ate": 30, "x": 0.25, "y": 0.2, "escala": 2.2}],
  "textos":   [{"de": 0, "ate": 9, "texto": "Pare de repetir comandos", "posicao": "topo"}],
  "cartoes":  [{"de": 60, "ate": 84, "arquivo": "alias.mp4"}],
  "musica":   {"arquivo": "/caminho/musica.mp3", "db": -20},
  "capitulos": [{"de": 0, "nome": "Introdução"}]
}
```

- `de`/`ate` são índices de palavras, inclusivos. Onde não há fala, use `"ini"`/`"fim"` em segundos da gravação.
- `trechos` pode ficar fora de ordem, para puxar o gancho para o início. Pausas internas são encurtadas sozinhas (`"pausa_max"` ajusta).
- `escala` 1 mostra a largura toda da tela; `x`/`y` (0 a 1) dizem o ponto da tela a centralizar. `"tela": {"escala": 1.5, "x": 0.3}` muda o enquadramento padrão.
- Sem gravação de tela, omita `fonte`, use `voz.wav` da transcrição e cubra a fala inteira com `cartoes` (vídeo ou imagem) e `textos`.
- Só use música que a pessoa forneceu ou indicou, porque música sem licença derruba o vídeo.

O que faz um bom vídeo aqui:

- **Gancho:** os 2 primeiros segundos mostram o resultado ou o problema. Corte "oi pessoal", logo e contexto.
- **Repetições:** quando a frase é refeita, a última tentativa costuma ser a boa. Corte a anterior inteira, não só a palavra errada.
- **Legibilidade:** no short, um terminal em `escala` 1 é ilegível no celular. Durante a explicação, mantenha zoom de 1.8 a 3 na parte citada.
- **Ritmo:** no short, algo muda na imagem a cada 3 a 5 s e a duração fica entre 1:00 e 1:20 (regra da pessoa para reels; testes e trechos podem ser menores). No longo, zoom só quando há o que ler, pausas mais naturais e capítulos.
- **Final:** nunca termine seco (pedido da pessoa, vale para todos os modos). Depois da última palavra, deixe 1,5 a 2,5 s com uma ação que fecha a ideia: o personagem reage, a frase final assenta, a câmera desacelera. O último som termina de soar e a música, se houver, baixa em fade; nada é cortado no meio de um movimento ou de um efeito. No short, o último quadro pode emendar com o primeiro para o loop. No plano, diga como o vídeo termina; antes de entregar, confira os 3 segundos finais, imagem e som.
- **Fidelidade:** nunca corte de um jeito que mude o sentido do que a pessoa disse.
- **Segredos:** se um quadro mostrar senha, token, e-mail ou IP, avise e proponha cobrir ou cortar.

Cartões de código: `cartao_codigo.py codigo.txt <pasta>/nome.mp4 --formato short --segundos N`, com N igual ou maior que a duração da fala coberta. No short, até umas 28 colunas.

**No modo motion**, o plano é `{"formato": "short", "motion": true, "fonte": ..., "trechos": [...], "musica": ...}`, sem `zooms`, `textos` e `cartoes`: isso vai para `cenas.js`. Sem fala nenhuma, use `"duracao": 10` no lugar de `trechos`. Na apresentação, descreva cena a cena: o que se lê, qual objeto conta a ideia e como uma cena vira a outra.

Apresente o plano em linguagem de gente, não em JSON: gancho, o que sai e por quê, zooms, textos, cartões e duração estimada. Termine perguntando se pode montar e espere a resposta.

## 3. Montar, um bloco por vez

`fc.py start` abre o editor. Se ele já estiver aberto sem o canal de controle, peça para a pessoa salvar e fechar; não encerre o processo dela.

**Modo motion:** `montar.py <pasta> cortes` (grava `tempos.json`) → escreva `cenas.js` → confira com `--quadros` e `--tira` → `motion.mjs <pasta>` → `montar.py <pasta> visual` → `montar.py <pasta> audio`. Pare para o preview depois de `cortes`, `visual` e `audio`. Se a pessoa mexer nos cortes, rode `montar.py <pasta> tempos` e renderize de novo.

**Modo direto**, blocos nesta ordem: `cortes`, `visual`, `textos`, `legendas`, `audio`. Para cada um:

1. `montar.py <pasta> <bloco>`
2. `montar.py <pasta> conferir` e olhe `conferir.png`: texto cobrindo código, zoom no lugar errado, letra pequena, legenda errada. Corrija no plano e repita o bloco antes de mostrar. Em `cortes` e `audio`, que são de ouvir, a conferência é da pessoa.
3. Diga em uma ou duas frases o que mudou e em que segundo olhar, e encerre a vez para ela assistir no FilmCraft (barra de espaço toca). Siga quando ela responder. Se ela pedir para ir direto, rode os blocos restantes em sequência.

Isto é um preview, não uma nova aprovação do plano: não reabra decisões já tomadas.

A pessoa pode editar à mão entre os blocos. Os blocos leem a posição real dos clipes de voz, então cortes manuais são respeitados, mas **repetir um bloco refaz as trilhas dele**: `cortes` refaz tudo; `visual`, os zooms e V3; `textos`, V4; `legendas`, C1; `audio`, A2. Se ela mexeu à mão ali, faça o ajuste pontual com `fc.py exec` em vez de repetir. Há uma cópia de antes de cada bloco em `<pasta>/versoes/`.

Trilhas: V1 fundo, V2 tela, V3 cartões, V4 textos, C1 legendas, A1 voz, A2 música, A3 efeitos. No modo motion, V3 é o `motion.mp4` inteiro.

Para algo fora dos blocos (transição, cor, efeito), o FilmCraft tem mais de 700 comandos: `fc.py describe <filtro>` mostra os parâmetros, `fc.py exec <comando> '<json>'` executa e `edit.undo` desfaz. Tempos em ticks são 254016000000 por segundo.

## 4. Entregar

Confirme que o projeto foi salvo e passe:

- o caminho do `.fcproj`, já aberto no FilmCraft;
- como exportar, na aba **Export**: H.264; no short em modo direto, com **Burn Captions Into Video** ligado, senão as legendas não aparecem (no motion, o texto já está na imagem). No longo, deixe desligado e envie `legendas.srt` ao YouTube.

Não exporte pela pessoa, a menos que ela peça.

Identidade visual: `assets/marca.json` no modo direto; `references/motion.md`, `motor.js` e `base.html` em `assets/motion/` no modo motion. Se ela pedir uma mudança que vale para todos os vídeos, edite lá.
