---
name: roteirizar-video
description: Escreve roteiros de reels, shorts e TikToks do canal (IA, programação, Linux) focados em retenção, com gancho forte nos primeiros segundos, promessa respondida no final e duração de 1:00 a 1:20. Use sempre que a pessoa pedir roteiro, texto para gravar, narração, gancho/hook, ideia ou tema de vídeo, "o que eu falo nesse vídeo", quiser melhorar a retenção de um texto que já tem, ou quando a skill editar-video precisar de um roteiro antes de animar. Vale mesmo que ela só diga o tema, como "faz um vídeo sobre Docker".
---

# Roteirizar vídeo

O roteiro é um acordo: o gancho abre uma pergunta na cabeça de quem assiste, e o final a responde. Quem sente que a resposta está vindo, fica; quem se sente enganado, não volta. Todo o resto serve a isso.

Regras fixas da pessoa:
- **Duração de 1:00 a 1:20**, já contando o fechamento. Mire em 1:06 a 1:14, porque a gravação sempre varia.
- **O ganho prometido no início é entregue no final.** Nada de promessa esquecida ou respondida pela metade.
- Voz em velocidade normal; o ritmo vem dos cortes. Nunca terminar seco.

## 1. Achar a promessa

Antes de escrever qualquer fala, complete:
- **Pergunta:** o que quem assiste passa a querer saber? Uma só.
- **Resposta:** a frase exata que a responde. Precisa ser concreta: um comando, uma frase para copiar, um número, um motivo. "Pratique mais" não é resposta.
- **Para quem** e **o que essa pessoa ganha** ao terminar.

Se a resposta não surpreende nem serve para usar hoje, o tema está fraco: troque o ângulo antes de escrever. Se a pessoa só deu um assunto, proponha 3 ângulos em uma linha cada (pergunta → resposta), recomende um e siga com ele se ela pediu para ir direto.

**Confira os fatos.** Comando, preço, recurso ou limite de ferramenta muda: verifique na documentação oficial antes de escrever. O que der para rodar no computador, rode.

## 2. Gancho

Leia `references/ganchos.md` e escolha o modelo pelo que o vídeo entrega, não pelo mais chamativo. Escreva 3 opções e recomende uma. Um bom gancho:
- cabe em 3 segundos e já traz o assunto específico: "Você usa IA errado", não "Você precisa ouvir isso" sozinho;
- soa como alguém falando em português do Brasil, não como tradução;
- vem com imagem e texto na tela que funcionam sem som;
- é verdade. "Isso mudou tudo pra mim" e "quase não postei" só entram se aconteceu com a pessoa: pergunte, e não invente história, número ou resultado por ela.

## 3. Estrutura (para uns 70 s)

| Bloco | Tempo | Função |
|---|---|---|
| Gancho | 0 a 3 s | Abre a pergunta |
| Aposta | 3 a 10 s | Por que importa e o que a pessoa leva no final, dito com todas as letras |
| Problema | 10 a 22 s | O erro ou a situação, em um exemplo que se enxerga |
| Virada | 22 a 38 s | Primeira parte útil: ela já ganha algo aqui, senão desconfia da promessa |
| Reengate | 38 a 52 s | "Só que", "mas tem um detalhe": complica, eleva a aposta, reabre a curiosidade |
| Resposta | 52 a 64 s | A frase da resposta, usando as mesmas palavras da promessa |
| Fechamento | 64 a 72 s | Volta à ideia do gancho com outro sentido, para emendar no início, mais **uma** chamada curta |

Os nomes podem mudar conforme o assunto (lista, história, comparação), mas a ordem gancho → promessa → entrega parcial → tensão → resposta fica.

O que segura a atenção no meio:
- Ligue as partes com "mas" e "por isso", não com "e aí" ou "além disso". Se der para trocar dois blocos de lugar sem perda, falta causa entre eles.
- A cada 8 a 12 s, algo novo: contraste, exemplo, pergunta, quebra de expectativa.
- Não entregue a resposta antes da hora, nem enrole: se uma frase não abre curiosidade nem paga parte dela, corte.
- Nunca comece com "oi, pessoal", nome do canal ou contexto. Não peça like antes da resposta.

## 4. Escrever a fala

- Frases de até 14 palavras, uma ideia cada. Leia em voz alta na cabeça: se tropeça, reescreva.
- Vocabulário de conversa ("pra", "tá", "olha"), sem gíria forçada nem jargão sem explicar.
- Números, siglas e comandos do jeito que se fala ("três", "sudo kill menos nove"). O comando exato vai na tela, em `Tela:`.
- Fale com uma pessoa só: "você".

Salve em `~/video-editor/roteiros/<nome-curto>/roteiro.md`, neste formato, que o verificador lê:

```markdown
# Título de trabalho
Modo: IA | motion | roblox
Voz: pessoa | techagent
Pergunta: o que o gancho faz querer saber
Resposta: a frase que responde

## Gancho
> Fala exata, em uma ou mais linhas.
Tela: texto grande na tela, comando ou código
Cena: o que acontece na imagem

## Aposta
> ...
```

Só as linhas com `>` são faladas. Todo bloco tem `Cena:`, porque o visual muda a cada meio segundo a dois segundos: sugira ações, não fundos. Nos vídeos de IA, use os mascotes (Claude, Codex, Muse) e o bonequinho da pessoa; veja `../editar-video/references/mascotes.md`.

## 5. Verificar

`python3 scripts/verificar.py <pasta>/roteiro.md`

Mostra a duração por bloco, acusa o que foge das regras e grava `fala.txt` limpo, para gravar ou mandar à voz sintética. Corrija até passar. A estimativa usa o ritmo medido da voz; depois de uma gravação real, `--calibrar <pasta-do-video>` a atualiza.

O script não julga se o texto é bom. Releia como quem está rolando o feed e responda:
1. Eu pararia nos 3 primeiros segundos? Entenderia sem som?
2. Em que segundo eu sairia? Reescreva esse trecho.
3. A resposta cumpre exatamente o que foi prometido, ou só chega perto?
4. A última frase faz sentido emendada na primeira?

## 6. Entregar

No chat, mostre: os 3 ganchos com o recomendado, a duração, a pergunta e a resposta, e a fala completa por blocos com a cena em poucas palavras. Dê uma ou duas dicas de interpretação (onde pausar, qual palavra pesar). Pergunte se está aprovado antes de gravar ou animar.

Aprovado: a pessoa grava, ou `../editar-video/scripts/narrar.py fala.txt voz.wav` gera a voz do canal (gasta cota). Daí em diante, siga a skill `editar-video`. Se a gravação sair do texto, siga a gravação e confira se a duração continua entre 1:00 e 1:20.
