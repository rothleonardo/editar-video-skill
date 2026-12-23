# Modo 3D, estilo Roblox

**Situação:** personagem aprovado e primeira cena de teste (10 s) feita. Ainda não testado: história de 1 a 2 minutos e narração real da pessoa. Exemplo completo e aprovável: `assets/motion/exemplo-roblox.js`.

## O que a referência faz (`~/video-editor/references/animation/roblox/`, 126 s)
- História em primeira pessoa, narrada sem pausa. 54 planos: um corte a cada 2,3 s em média, quase sempre na virada da frase, mostrando exatamente o que a frase diz.
- Estrutura: regra do mundo e protagonista azarão em 10 s, desafios em escala crescente, queda ("sem mana"), recurso proibido, virada, reconhecimento do mestre.
- Bonecos em blocos com cantos arredondados, rosto desenhado e cabelo em mechas 3D. Um elemento de cor por personagem (roxo, ciano, dourado, vermelho).
- Céu rosa e roxo em degradê, sol baixo laranja, sombras roxas, neblina clara, magia em cubos e anéis de luz. O fim muda para céu azul: paz.
- Câmera baixa e sempre em movimento leve; o golpe tem clarão, partículas e tremor.
- Legenda: uma palavra por vez, minúscula, branca com contorno preto grosso, a cerca de 66% da altura, com pequeno salto ao trocar. Placas escuras com borda de luz no alto para dados ("ROUND 2", "MANA 16%").
- Use a linguagem visual; não copie história, personagens nem marcas.

## Personagem principal
`assets/motion/roblox.js`: `boneco({ ...LEO, roupa, expressao })` dentro de `mundo()`. Roupa principal: `ziper`, escolhida pela pessoa (é o padrão). `camiseta` e `moletom` só quando a história pedir. Expressões `neutro confiante bravo surpreso feliz triste pisca`, trocadas com `p.rosto(nome)`. Para animar, gire `p.partes`: `corpo tronco cabeca bracoD bracoE pernaD pernaE` (braços e pernas giram no ombro e no quadril; D é a direita dele). Cor viva própria: `neon(cor)`.
Traços que o identificam e não mudam entre roupas: cabelo preto ondulado e cheio com franja, lateral curta, sobrancelha grossa, olho castanho de pálpebra baixa, bigode fino, cavanhaque curto.

## Como montar uma história
1. **Roteiro** em primeira pessoa, frases curtas, na estrutura da referência. Ofereça temas do canal (computador, bugs, IA, Linux como mundos) além de fantasia. A pessoa aprova o roteiro e a lista de planos: um por frase, com o que se vê, câmera, som e placa. É a única aprovação antes da montagem.
2. **Cenas**: `cenas.js` com um só `mundo(W, H, { luz: .8 }, ...)` por cenário e um bloco `if (t < fim)` por plano, como no exemplo. Em cada quadro, volte tudo ao repouso antes de posar: os quadros são desenhados fora de ordem, em paralelo.
3. **Confira** com `--quadros` em 2 ou 3 instantes de cada plano e depois o vídeo em folha de 6 quadros por segundo. Renderiza a uns 6 s por segundo de vídeo.
4. **FilmCraft** como no modo motion: `"motion": true` no plano e o mesmo `montar.py`.

## Narração sintética (Gemini 3.8 TTS)
`python3 <skill>/scripts/narrar.py roteiro.txt voz.wav`; a voz do canal, `pt-br-techagent-4`, já é a padrão, e `--estilo "..."` adapta a emoção à história. A pessoa escolheu o Gemini; o Kokoro foi testado, reprovado e removido.
- **Cota gratuita conta pedidos** (relatos: 3 por minuto e 10 por dia; o valor da conta aparece em aistudio.google.com/rate-limit). Mande o roteiro inteiro em um pedido, feche o texto antes de gerar, e só use `--nova` se a interpretação não servir.
- **A voz vem primeiro, a animação depois.** Gere em ritmo natural, transcreva com `transcrever.py` e corte os planos pelo tempo das palavras. Espremer a fala numa cena pronta embola as palavras.
- Escreva com 2,5 a 3 palavras por segundo. `--estilo` diz quem fala e com que emoção; pausas e suspiros vão no texto, como `<short pause>`.
- Compare a transcrição com o roteiro antes de animar.
- Vozes: qualquer uma fala português, mas as nativas começam com `pt-br-` (lista em `GET /v1beta/voices?page_size=1000`). A pessoa comparou três e escolheu a `pt-br-techagent-4` para o canal: não troque sem ela pedir.
- Para encaixar uma cena já pronta numa fala, `ritmo([[tempo da cena, tempo da fala], ...])` estica cada plano: veja `R.cena` e `R.fala` em `~/video-editor/teste-roblox-voz/cenas.js`. Ação forte (explosão, impacto) entra logo depois da palavra, não em cima dela.
- Com `transcricao.json` e `voz.wav` na pasta, os efeitos baixam sozinhos durante a fala. Mesmo assim, transcreva a mistura voz + sons: palavra que o Whisper erra só na mistura está encoberta.
- O roteiro vai para o Google, que no uso gratuito pode revisá-lo: nada de dado pessoal ou chave.
- Serve também para vídeos do modo motion sem gravação.

## Peças de `roblox.js`
| Peça | Uso |
|---|---|
| `ceu3(cena3, cores)` → `.dia(k) .tempo(t)` · `luzRoxa(cena3, sol)` → `.siga(x, z) .dia(k)` | céu com nuvens e luz; `dia` 0 a 1 vai do pôr do sol ao azul da vitória |
| `placaMae(cena3)` | cenário "dentro do computador": placas, trilhas de luz, torres com LEDs |
| `pose(p, {...})`, `misturaPose(a, b, k)`, `respira(t)`, `corrida(fase)`, `AGACHA`, `noChao(p, y)` | atuação. Braço levantado: `x` perto de -3; apontar à frente: -1.5 |
| `inseto()` → `.anda(fase) .boca(k) .desmonta(s)` | bug gigante, frente em z+ |
| `estouro`, `anel`, `raio`, `cubos`, `halo` | impacto, choque no chão, feixe, partículas, brilho. Devolvem função de `t` |
| `filma(camera, pos, alvo, fov)`, `tremor(camera, t, t0, força)`, `clarao(t0)` | câmera e golpe |
| `legendaPalavra([[ini, fim, texto]])`, `placa(titulo, valor, ini, fim, { cor, codigo })` | Geist na legenda; `codigo: true` usa JetBrains Mono |

## O que aprendi enquadrando
- Vertical é estreito: conte com **profundidade**, não com lado a lado. Herói pequeno na frente, ameaça enorme atrás.
- De costas para a câmera, o braço `D` fica à direita da tela. Ação feita com o outro braço some atrás do corpo.
- Placa em y = 300 cobre o cabelo num plano próximo: mire a câmera mais alto, para a cabeça descer.
- Legenda em 66% da altura: deixe ali tronco ou chão, nunca o rosto.
- Inimigo grande atrás de quem corre precisa de uns 1000 de distância, ou as presas atravessam o boneco.
- Feche cada plano com movimento em curso e abra o seguinte já em ação. Marque `rapido()` só em queda, golpe e explosão.
