# Modo IA: vídeos sobre Claude, Codex e afins

**Situação:** Claude, Codex, Muse, cenário (`quarto`), ritmo e pausas aprovados em 2026-12-23. **Boneco da pessoa: o baixinho em blocos, `mascote('leo')`** (viu as variações em 2026-12-23 e preferiu voltar a ele; não troque sem ela pedir). Código-modelo: `assets/motion/exemplo-ia.js` (usa o boneco `massinha`, de 480 de altura; com o baixinho, de uns 280, aproxime a câmera e não use cotovelos, `mao` nem `joelhos`; o final dele ainda é seco: não copie os últimos segundos).

Alternativas guardadas, só se ela pedir: `mascote('leo', { estilo, cabelo, rosto })`. Estilos A a D: `massinha toy lowpoly cartoon`. Cabelos 1 a 5: `ondulado cacheado topete repartido curto`. Rostos F a J: `padrao pontos iris fino bigode`. Prontos: M1 toy+ondulado+pontos, M2 toy+cacheado+iris, M3 massinha+ondulado+pontos, M4 massinha+curto+iris, M5 massinha+repartido+fino, M6 cartoon+ondulado+iris. Cada cabelo leva uns 3 s para esculpir, uma vez por render.

## Regra da pessoa
Todo vídeo sobre IA tem os mascotes, personalizados para o assunto: o Claude, o Codex, o Muse, ou o Claude com a skin de um personagem. O boneco dela nesse estilo é `mascote('leo')`, não o `boneco(LEO)` das histórias Roblox.

## Ritmo (pedido explícito dela)
- Corte a cada 0,4 a 0,7 s, com a câmera sempre em movimento e enquadramento diferente do anterior (rosto, aberto, baixo, alto). Uma ideia por plano.
- **Voz sempre na velocidade natural.** Ela testou 1,25x e pediu para voltar ao normal: a velocidade vem dos cortes, não da voz nem do vídeo. Depois de `transcrever.py`, rode `pausas.py <pasta>`, que só encurta silêncios para 0,35 s e nivela o volume (originais em `natural/`). Marque os planos pelos tempos novos.
- Frase longa: divida em dois planos da mesma ação (aberto e close, ângulos opostos), sem repetir a entrada do personagem.
- Ordem: `transcrever` > `pausas` > `plano.json` com a nova duração > `montar cortes` > `motion`. Se `tempos.json` for da voz antiga, os efeitos cobrem a fala.
- Para mexer só nos efeitos: `motion.mjs . --so-som` (segundos). Confira sempre transcrevendo voz + efeitos; nada de som forte em cima de palavra curta.

## Cenário
Fundo sempre 3D e vivo: `const q = quarto(cena3, sol)`, e em todo quadro `q.anima(t, cor, pulso)` (LEDs, fachos, poeira) e `q.codigo(t)` ou `q.tela(pinta)` no telão. Mude `cor` por plano: laranja Claude, azul Codex, rosa Muse, roxo virada, vermelho erro. Não use `fundoCor` nem `palco3` em vídeo.

## Referências (`~/video-editor/references/animation/claude/` e um print de estúdio escuro com telão e LED, de onde vem o boneco dela)
Mascote em blocos fantasiado no centro, sobre palco redondo escuro; fundo de estúdio em uma cor saturada; aros de luz neon; título branco enorme em cima, etiqueta laranja inclinada, segunda linha amarela embaixo. Use a linguagem, não copie a fantasia, o cenário nem a marca do autor.

## Peças (`assets/motion/mascotes.js`, carregado quando a cena usa `mascote(`)
| Peça | Uso |
|---|---|
| `mascote(tipo, { skin, expressao, cor })` | `claude` (bicho de 4 patas do Claude Code), `codex` (cabeça de nuvem, tela preta com olhos de pixel, `>_` na barriga; modelo da imagem que a pessoa mandou), `muse` (Jolly, a pelúcia branca oficial da Meta: corpo de feijão, pelo, rosto liso), `leo` |
| `mascote('leo', { estilo: 'massinha' })` (`pessoa.js`) | alternativa, não é o padrão: a pessoa em estilo massinha, 480 de altura (quase o dobro dos mascotes), 3 cabeças, superfícies lisas. Extras: `m.mao('E', 'aponta')`, `m.partes.cotoveloE.rotation.z` (dobra para cima), `m.partes.joelhos`. Só aceita a skin `mago` |
| `m.rosto(nome)` | `neutro confiante bravo surpreso feliz triste pisca`; `nocaute` (olhos em x) só nos três de IA |
| `SKINS`: `mago ninja hacker rei` | nova skin = nova função em `SKINS`, medida por `o.W`, `topo`, `frente`. `ninja` e `hacker` são caixas: não use no `codex` nem no `muse`, que são redondos |
| `mdescansa(m, t)`, `manda(m, fase)`, `mbracos(m, d, e)` | repouso com respiração, andar, braços (1.1 para cima, 0 aberto). Volte ao repouso antes de posar cada quadro |
| `fundoCor(cor, borda)`, `palco3(cena3, { raio })`, `estudio(cena3, sol)` | fundo colorido, palco e luz. Sem `estudio`, as cores lavam |

Fontes: Geist, e JetBrains Mono em código.
- Outra IA: busque o logo oficial com `icones.mjs` e baseie o corpo nele, com `extruda`. Não invente de memória.
- Skin de personagem famoso: faça por elementos genéricos (chapéu, capa, cor), sem copiar personagem protegido nem usar o nome como se fosse oficial. Avise do risco se a pessoa insistir na cópia fiel.
- Os mascotes são marcas das empresas: sirva para falar do produto, sem sugerir parceria nem colocar falas como se fossem da empresa.
- Narração, ritmo, sons e FilmCraft: iguais aos de `roblox.md`.
- Três mascotes lado a lado no vertical: x em -268, 0 e 258, câmera a uns 2550 com fov 36. No close, 1080.
- `trechos` em segundos (`ini`/`fim`) são exatos.
- Se a pessoa encurtar o texto ao gravar, siga a gravação e conte com imagem o que ficou de fora.
