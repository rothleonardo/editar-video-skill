# Motion: o estilo do canal e como animar

Molde: `~/video-editor/references/motion/reference.mp4`, medido quadro a quadro a 30 fps. Exemplo pronto, que vale abrir antes de escrever o primeiro vídeo: `assets/motion/exemplo.js`.

Siga a linguagem do molde, não o conteúdo. Não copie roteiro, personagens, foto, @ nem marcas dele.

## Identidade

- **Cor:** só preto, branco e cinza. Cena escura `#1b1b1b`→`#060606`, cena clara `#ffffff`→`#e1e1e1`, sempre em gradiente radial. Cor entra apenas dentro de gravação de tela ou foto.
- **Fonte:** Geist em tudo que é texto do vídeo. **JetBrains Mono** (`mono: true` ou a classe `mono`) só para o que é código ou terminal: comandos, saídas, nomes de arquivo, teclas. Linha de apoio em peso 400 e tamanho 80 a 90; palavra-chave em peso 800 e tamanho 140 a 180, logo abaixo. Letras bem juntas (já no motor).
- **Composição (1080x1920):** um assunto por vez, centralizado, com muito vazio. Texto entre y 500 e 800, objeto entre 900 e 1300. Nada importante abaixo de 1500 nem acima de 250, onde ficam os botões dos apps.
- **Frases curtas:** 1 a 4 palavras por linha, no máximo 2 linhas mais um objeto. A tipografia já é a legenda; não ponha outra por cima.

## Direção (o que separa isto de "cara de IA")

- Destaque só a palavra que **muda o sentido**. Um `destaque` a cada 8 a 10 s, no máximo.
- Ilustre o **processo**, não a palavra solta. "Atalho" não é um ícone de atalho: é o comando longo sendo sugado para dentro de três letras.
- Som marca mudança: troca de cena, clique, chegada do dado importante. Não sonorize cada palavra. Um instante de silêncio antes do resultado vale mais que outro efeito.
- Cada cena nasce de algo da anterior: o botão clicado vira o fundo novo, a câmera entra na tela, o painel varre. Corte seco quase nunca.
- Alterne escuro e claro nas viradas da história, a cada 3 a 8 s.
- Nunca termine seco: 1,5 a 2,5 s de fechamento depois da última palavra ou ação, com movimento desacelerando e som terminando de soar. O último quadro emenda com o primeiro, para o loop.

## Ritmo medido no molde

| Movimento | Duração |
|---|---|
| Letra a letra, subindo de uma linha invisível | 1 quadro de atraso por letra, assenta em 8 a 10 |
| Saída: sobe, desfoca e apaga | 8 a 9 quadros, enquanto o próximo já entra |
| Barra de destaque | 20 quadros |
| Troca de cena | 15 a 20 quadros, com desfoque de movimento |
| Rotação lenta de tudo que fica em tela | contínua, 2° a 14° no total |

Nunca deixe a tela vazia por mais de 5 quadros nem um objeto parado: comece a próxima entrada antes de a anterior sair.

## Escrever cenas.js

Tempos em segundos na timeline, medidas em px, `x`/`y` no centro do elemento. Com fala, use `fala(i)` (início da palavra i) e `fala(i, 1)` (fim), nunca números soltos. Se a palavra foi cortada, dá erro.

```js
const DURACAO = TEMPOS.duracao;            // ou um número, sem fala
cena('escuro', 0, 3.7, {}, () => {
  texto('Você ainda', { y: 610, tam: 84, peso: 400, ini: fala(0), fim: 1.6 });
  texto('digita isso?', { y: 715, tam: 138, ini: fala(2), fim: 1.65 });
});
cena('claro', 3.2, 6.9, { entra: 'circulo', x: 906, y: 960, r0: 60, dur: .5 }, () => { ... });
```

Sobreponha as cenas: a anterior termina ~0,5 s depois de a próxima começar.

| Função | Para quê |
|---|---|
| `cena(tom, ini, fim, {entra, x, y, r0, dur}, monta)` | `entra`: `corte`, `circulo` (nasce de um botão), `painel` (diagonal), `desfoque` |
| `texto(s, {x, y, tam, peso, ini, fim, modo, mono, pai})` | `modo`: `onda` ou `estoura`. Com `fim`, sai sozinho |
| `destaque(n, ini)` · `risco(n, ini, {meio})` | barra que inverte a cor · sublinhado, ou riscado com `meio: true` |
| `vidro(w, h, {r, ...})` · `solido(w, h, prof, {r, face, tom, ...})` | cartão translúcido · bloco 3D (`preto`/`branco`), `face` é HTML |
| `mundo(w, h, {fov, luz, ...}, monta)` | cena 3D real (Three.js), ver abaixo |
| `tela(w, h, {foco})` e `.enquadra({escala, x, y}, ini)` | gravação de tela no cartão, já com os cortes · zoom da câmera nela |
| `no(html, {x, y, pai, css})` | qualquer HTML ou SVG |
| `digita(n, s, ini, {cps})` · `conta(n, de, ate, ini, dur)` · `ponteiro({...})` | digitação · contador · mouse |
| `anima(n, {prop: [de, ate]}, ini, dur, curva)` | `x y z escala rx ry rz opacidade desfoque`; um valor só continua de onde parou |
| `deriva(n, ini, fim)` · `brilho(n, ini, fim)` · `some(n, t)` | balanço lento · reflexo na borda · saída padrão |
| `rapido(ini, fim)` | desfoque de movimento no trecho (4x mais lento de renderizar) |
| `som(nome, t, db)` | efeito sonoro, ver Biblioteca de sons. `t` é o instante da ação: o motor alinha a chegada do sopro, o climax da subida ou o ataque do resto |
| `icone(nome, {tam, cor, desenha, cores, ...})` | ícone ou logo, ver abaixo. `desenha: 0.8` traça os de linha |
| `icone3(nome, tam, prof, material)` | logo com volume, dentro de `mundo`. Só logos de forma cheia |
| `passo(t => ...)` | animação livre. Tem de depender só de `t`: sem `Math.random`, relógio ou estado acumulado, porque os quadros são renderizados fora de ordem |

### Ícones e logos

Ache o nome com `node <skill>/scripts/icones.mjs buscar docker` e escreva-o por extenso na cena: `icone('simple-icons:docker', { tam: 200, x, y, ini })`. O render baixa sozinho e guarda em `icones/` do projeto.

- `simple-icons`: logos em uma cor, o padrão do canal. `fa6-brands` tem versões alternativas (o Docker com contêineres, por exemplo). `lucide`: interface e ideias gerais, sempre a mesma família no vídeo.
- Confira na folha se o logo é o que o público reconhece; marcas mudam de desenho.
- Não desenhe logo de memória: sai errado. Se não existir em nenhuma coleção, peça o arquivo. Logo serve para falar do produto, sem sugerir parceria, e sem deformar.

### Biblioteca de sons

**Regra do canal: o vídeo não pode soar repetitivo.** Os sons escolhidos pela pessoa são a identidade; as variações evitam o efeito de disco riscado.

- O motor já varia sozinho: a primeira vez de cada nome toca o original, e as seguintes passam pelas outras gravações e mudam de leve tom, duração, brilho e volume. Cada vídeo sorteia uma ordem própria.
- Isso não resolve excesso. Se o mesmo nome marca três momentos seguidos, troque por outro que combine com a ação (`sopro` → `pop` → `tique`), mude o `db`, ou deixe um deles em silêncio. Digitação é exceção: ali a repetição é o som.
- Reserve `impacto` e `subida` para um ou dois momentos por vídeo; repetidos, perdem a força.
- Quando o som precisa ser idêntico (uma assinatura do canal), use `som(nome, t, db, { fixo: true })`.
- Se a pessoa ainda achar repetitivo, instale outra gravação como `nome-2`: o motor alterna entre elas.

**Use primeiro as gravações da biblioteca**: a pessoa escolheu e aprovou cada uma. O motor já as prefere; sintetizado só entra onde não há gravação (hoje, `tique`). Não gere nem baixe outro som se algum destes serve:

| Momento | Nomes |
|---|---|
| Movimento e transição | `sopro` (rápido), `sopro_longo` (troca de cena), `subida` (antes da revelação), `impacto`, `glitch` |
| Computador | `tecla`, `enter`, `digitacao` (8 s contínuos), `clique`, `notificacao`, `camera` (captura de tela, foto) |
| Resultado | `sucesso`, `erro`, `brilho`, `pop`, `tique` |
| Humor e jogo | `moeda`, `item`, `pulo`, `inicio_jogo`, `passos`, `mastigar`, `torcida` |
| Ambiente | `chuva` (30 s, bem baixa), `trovao` |

Os de humor e jogo pedem uma piada ou assunto que os justifique; num vídeo sóbrio, destoam. Para teclas marcadas uma a uma use `tecla`; para digitação longa ao fundo, um só `digitacao`.

Originais em `~/video-editor/sons/baixados/<nome>/`, com ordem e recortes em `cortes.json`. Para somar sons: ponha o arquivo na pasta, meça duração e silêncio, anote o corte se precisar e rode `python3 <skill>/scripts/sfx.py importar-pasta ~/video-editor/sons/baixados`. Você não ouve: diga o que mediu e deixe a pessoa julgar. O SFXMint grátis dá 3 downloads por dia; não contorne a cota.

### Objetos 3D

`mundo` cria um canvas transparente com estúdio de luz monocromático pronto. 1 unidade = 1 px, origem no centro, y para cima. `monta` recebe `{cena3, camera, sol, renderer, no}`, cria os objetos e devolve a função que os posiciona em `t`:

```js
mundo(W, 1300, { y: 1080 }, ({ cena3, camera }) => {
  const k = tecla3('a', 262); cena3.add(k);
  return t => { k.position.y = curva('mola', t, 1, .6, -600, 0); k.rotation.x = curva('sai', t, 1, 1, -1.2, -.5); };
});
```

- Prontos: `tecla3(letra, tam, tom)`, `caixa3(w, h, d, raio, mat3(tom))` com `preto`, `branco` ou `metal`, `rotulo3(tam, texto ou função de desenho)`, `curva(nome, t, ini, dur, de, ate)`. O resto do Three.js está em `THREE`.
- Use 3D para **o objeto que conta a ideia** (um ou dois por vídeo). Cartões e texto continuam em HTML: ficam mais nítidos e custam menos.
- Dê folga ao canvas (altura maior que o objeto em movimento), senão a entrada aparece cortada.
- Mexa a câmera devagar em arco: é o que faz o reflexo correr e o objeto parecer real.
- Nada de `requestAnimationFrame`, `Clock` ou `AnimationMixer.update(delta)`; para clipes de modelo, use `mixer.setTime(t)`.

Curvas: `sai` (chegar), `entra` (sumir), `vai` (câmera e barras), `mola` (passa e volta), `suave`, `linear`.

`rx/ry/rz` de `deriva` e de `anima` disputam a mesma propriedade: num mesmo elemento, use um ou outro para o giro.

## Conferir

1. `motion.mjs <pasta> --quadros 0.5,1.2,...` com um instante no meio de cada ideia: sobreposição, texto cortado, centralização, vazio.
2. `motion.mjs <pasta> --tira 3.0,3.8` em cada troca de cena, para ver a fluidez.
3. Só então o render completo: cerca de 3 s por segundo de vídeo nesta máquina, usando a GPU. Se ela falhar ou o 3D sair estranho, `MOTION_CPU=1` força a CPU.
