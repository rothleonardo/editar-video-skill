const DURACAO = 10.4;
const CMD = 'sudo pacman -Syu';

// 1. O problema: digitar o mesmo comando, de novo e de novo
cena('escuro', 0, 3.75, {}, () => {
  texto('Você ainda', { y: 610, tam: 84, peso: 400, ini: .05, fim: 1.6 });
  texto('digita isso?', { y: 715, tam: 138, ini: .3, fim: 1.65 });
  const barra = vidro(900, 168, { y: 960, r: 84, escala: .9, opacidade: 0 });
  anima(barra, { opacidade: 1, escala: 1, y: [90, 0] }, .35, .6); deriva(barra, .35, 3.75, { ry: [-10, 7], rx: [5, -3] });
  brilho(barra, .5, 2.4, { de: .02, ate: .42 });
  const cmd = no('', { pai: barra, x: 70, y: 84, css: 'font-size:62px;transform-origin:0 50%;white-space:pre;translate:50% 0' }); cmd.dom.classList.add('mono');
  digita(cmd, CMD, .6, { cps: 17 });
  for (let i = 0; i < CMD.length; i++) som('tecla', .6 + (i + 1) / 17);
  const bt = no('<svg width="54" height="54" viewBox="0 0 24 24"><path d="M12 20V5M5 11.5 12 4.5 19 11.5" fill="none" stroke="#0c0c0c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', { pai: barra, x: 816, y: 84, css: 'width:112px;height:112px;border-radius:50%;background:#f5f5f5;display:grid;place-items:center' });
  // repeticoes caem em profundidade atras da barra
  for (let i = 1; i <= 5; i++) {
    const t = 1.75 + i * .1, r = vidro(900, 168, { y: 960, r: 84, opacidade: 0, z: 0 });
    r.dom.innerHTML = `<div class="mono" style="font-size:62px;line-height:165px;padding-left:70px">${CMD}</div>`; r.dom.style.zIndex = -i;
    anima(r, { opacidade: [0, .62 - i * .1], y: [0, i * 120], z: [0, -i * 110] }, t, .5, 'mola'); deriva(r, t, 3.75, { ry: [-5, 7], rx: [2, -3] });
    som('tique', t);
  }
  texto('Todo', { y: 600, tam: 84, peso: 400, ini: 1.8 });
  texto('santo dia.', { y: 710, tam: 150, ini: 2.0 });
  anima(bt, { escala: .8 }, 2.95, .12); anima(bt, { escala: 1.1 }, 3.08, .2); som('enter', 3.0);
});

// 2. Atravessa o botao: a ideia
cena('claro', 3.18, 6.9, { entra: 'circulo', x: 906, y: 960, r0: 60, dur: .5 }, () => {
  som('sopro_longo', 3.45);
  texto('Crie um', { y: 590, tam: 88, peso: 400, ini: 3.38, fim: 6.45 });
  const at = texto('atalho', { y: 750, tam: 178, ini: 3.52, fim: 6.5 });
  destaque(at, 4.0); som('sopro', 4.25, -3); deriva(at, 3.52, 6.5, { ry: [-4, 4], rx: [0, 0], rz: [-.6, 1.4] });
  // o comando longo se recolhe dentro de tres letras
  const card = vidro(960, 190, { y: 1090, r: 48, opacidade: 0 });
  anima(card, { opacidade: 1, y: [110, 0], escala: [.92, 1] }, 4.55, .6); deriva(card, 4.55, 6.5, { ry: [9, -7], rx: [-3, 3] }); brilho(card, 4.8, 6.4, { de: .05, ate: .5 });
  const L = no(`<span style="color:#8d8d8d">alias</span> <b id="att" style="font-weight:inherit;display:inline-block">att</b><i style="font-style:normal;display:inline-block">=</i><b id="lg" style="font-weight:400;display:inline-block;overflow:hidden;vertical-align:bottom"><span>"${CMD}"</span></b>`, { pai: card, x: 480, y: 95, css: 'font-size:49px;white-space:pre' }); L.dom.classList.add('mono');
  // o texto longo e sugado para dentro do apelido, que cresce com o que recebeu
  const lg = L.dom.querySelector('#lg'), att = L.dom.querySelector('#att'), alias = L.dom.querySelector('span');
  let larg, meio; passo(t => {
    if (t < 4.55 || t > 6.8) return;
    lg.style.width = ''; att.style.transform = '';
    larg = lg.offsetWidth; lg.style.width = '0'; meio = L.dom.offsetWidth / 2 - att.offsetLeft - att.offsetWidth / 2;
    const k = CURVA.vai(lim((t - 5.35) / .55)), m = CURVA.mola(lim((t - 5.68) / .45));
    lg.style.width = `${larg * (1 - k)}px`;
    for (const e of [lg, alias, L.dom.querySelector('i')]) { e.style.opacity = 1 - k; e.style.filter = k ? `blur(${k * 7}px)` : ''; }
    att.style.transform = `translateX(${meio * k}px) scale(${1 + 1.1 * m})`;
  });
  rapido(5.35, 5.95); som('subida', 5.75); som('pop', 5.78, 4);
  some(card, 6.45);
  som('pop', 4.6);
  texto('16 letras dentro de 3', { y: 1290, tam: 62, peso: 500, ini: 4.95, fim: 6.4 });
});

// 3. Painel diagonal: o resultado
cena('escuro', 6.55, DURACAO, { entra: 'painel', dur: .62 }, () => {
  som('sopro_longo', 6.85);
  const toque = [7.45, 7.68, 7.91];
  const m = mundo(W, 1300, { y: 1080, fim: 10.1 }, ({ cena3, camera }) => {
    const ks = ['a', 't', 't'].map((c, i) => { const k = tecla3(c, 262); k.position.x = (i - 1) * 306; cena3.add(k); return k; });
    const z0 = camera.position.z;
    return t => {
      ks.forEach((k, i) => {
        const e = curva('mola', t, 6.72 + i * .08, .65), a = curva('suave', t, toque[i] - .07, .07) - curva('mola', t, toque[i], .32);
        k.position.y = (1 - e) * -620 + Math.sin(t * 1.5 + i) * 5; k.position.z = -a * 95;
        k.rotation.set(-1.25 + .72 * curva('sai', t, 6.72 + i * .08, 1.1) - a * .1, (1 - e) * -.9, 0);
      });
      const g = curva('suave', t, 6.7, 3.6, -.42, .3); camera.position.set(Math.sin(g) * z0, curva('suave', t, 6.7, 3.6, 60, 230), Math.cos(g) * z0 * curva('suave', t, 6.7, 3.6, 1.1, .98)); camera.lookAt(0, 0, 0);
    };
  });
  toque.forEach(t => som('tecla', t, 5));
  some(m, 9.8, { y: -90 });
  texto('Só', { y: 520, tam: 84, peso: 400, ini: 6.95, fim: 8.55 });
  texto('3 teclas.', { y: 635, tam: 176, ini: 7.08, fim: 8.6 });
  som('impacto', 8.0);
  texto('Digite menos.', { y: 560, tam: 84, peso: 400, ini: 8.75, fim: 9.95 });
  const f = texto('Use Linux.', { y: 680, tam: 168, ini: 8.95, fim: 10.0 }); risco(f, 9.3); som('sopro', 9.35, -4); som('brilho', 9.4);
});
