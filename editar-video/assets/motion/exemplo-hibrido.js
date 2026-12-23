// "Errou no Linux? Xinga o terminal." Hibrido: estudio 3D com o boneco da pessoa + motion preto e branco nos comandos.
const DURACAO = 61.7, VERM = '#ff4057', VERDE = '#3ddc84', AMAR = '#ffd23d', LAR = 0xff7a3d, ROXO = 0x7a4dff, CIANO = 0x35d6ff, RED = 0xff2b46, GRN = 0x22c55e;
const MONO = "'JetBrains Mono'";
const T = (s, ini, fim, y, css, o = {}) => { const n = no(`<div style="white-space:nowrap;text-align:center;${css}">${s}</div>`, { y, ini, fim, ...o }); n.dom.style.zIndex = 20; anima(n, { escala: [.5, 1], opacidade: [0, 1] }, ini, 6 * Q, 'mola'); return n; };
const TIT = tam => `font:900 ${tam}px Geist;letter-spacing:-.05em;color:#fff;text-shadow:0 9px 0 rgba(8,6,20,.6),0 0 60px rgba(8,6,20,.5)`, COR = (tam, c) => TIT(tam).replace('#fff', c);
const COBRE = [[4.3, 5.3], [6.95, 7.98], [14.6, 17.86], [21.05, 24.42], [25.75, 28.25], [29.45, 33.72], [37.5, 39.4], [46, 50.36]];   // trechos com motion por cima: nao desenha o estudio
let estud; passo(t => { if (estud && COBRE.some(([a, b]) => t >= a && t < b)) estud.dom.style.display = 'none'; });

// ---- estudio 3D -------------------------------------------------------------------------------
cena('escuro', 0, DURACAO, {}, () => {
  estud = mundo(W, H, { luz: 1.05 }, ({ cena3, camera, sol }) => {
    const q = quarto(cena3, sol, { cor: LAR }), leo = mascote('leo'), p = leo.partes; cena3.add(leo);
    const pal = (w, h, s, c, tam) => { const e = estampa(w, h, g => { g.fillStyle = c; g.font = `900 ${tam}px Geist`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, tam * .04); }); return e; };
    const tecla = (w, d, cor, s, c, tam) => {   // tecla deitada no chao, letra para cima
      const g = new THREE.Group(), b = caixa3(w, d, 110, 26, mat4(cor, { roughness: .4, clearcoat: .6 })), a = b.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) { const k = 1 - .1 * lim(a.getZ(i) / 110 + .5); a.setXY(i, a.getX(i) * k, a.getY(i) * k); } b.geometry.computeVertexNormals();
      const e = pal(w * .86, d * .8, s, c, tam); e.position.z = 56.5; const v = new THREE.Group(); v.add(b, e); g.add(v); g.v = v; cena3.add(g); return g; };
    const enter = tecla(330, 230, 0xe9e2da, 'ENTER', '#15121c', 82), misterio = tecla(330, 260, 0xf4f1ea, '?', '#15121c', 210), porra = tecla(470, 260, 0xffc530, 'PORRA', '#15121c', 106);
    const cai = [['OXE', 0xff7a3d, -248, 110], ['VISH', 0x2fb4ff, 248, 110], ['UAI', 0x3ddc84, -150, 520], ['PUTZ', 0xff6fae, 150, 520]].map(([s, c, x, z], i) => { const k = tecla(210, 160, c, s, '#fff', 58); k.d = [x, z, 57.85 + i * .27]; return k; });
    const deita = (k, x, z, desce = 0, y = 0) => { k.visible = true; k.position.set(x, 55 + y, z); k.rotation.set(-Math.PI / 2, 0, 0); k.v.position.set(0, 0, -desce); };
    const emPe = (k, x, y, z, ry = 0, rx = -.12) => { k.visible = true; k.position.set(x, y, z); k.rotation.set(rx, ry, 0); k.v.position.set(0, 0, 0); };
    const bola = new THREE.Mesh(new THREE.SphereGeometry(46, 40, 30), mat4(0xffffff, { roughness: .4 })); bola.castShadow = true; cena3.add(bola); const gomos = new THREE.Mesh(new THREE.IcosahedronGeometry(46.8, 0), mat4(0x15121c)); gomos.scale.setScalar(1.05); bola.add(gomos);
    const balao = (s, tam) => { const e = estampa(420, 260, g => { g.fillStyle = '#fff'; g.strokeStyle = '#15121c'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, k = i % 2 ? 1 : .78; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 200 * k, Math.sin(a) * 118 * k); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e0263c'; g.font = `900 ${tam}px Geist`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 5); }); e.material = new THREE.MeshBasicMaterial({ map: e.material.map, transparent: true, toneMapped: false, depthTest: false }); e.renderOrder = 9; cena3.add(e); return e; };
    const grito = balao('FUCK!', 100), grito2 = balao('PORRA!', 82);
    const poe = (b, x, y, z, k, s = 1) => { b.visible = k > .01; b.position.set(x, y, z); b.scale.setScalar(Math.max(k, .01) * s); b.quaternion.copy(camera.quaternion); };
    const fx = [estouro(cena3, 26, 0xff5468, [0, 480, -590], .3, { forca: 700, tam: 18, dura: .7 }), estouro(cena3, 26, 0xff5468, [0, 480, -590], 13.05, { forca: 800, tam: 20, dura: .7 }), anel(cena3, 0xffffff, [0, 4, 260], 24.98, { raio: 480, dura: .4 }), estouro(cena3, 40, 0x3ddc84, [0, 480, -590], 25.02, { forca: 900, tam: 18, dura: .7 }),
      ...[0xffd23d, 0x22c55e].map(c => estouro(cena3, 60, c, [0, 330, 120], 51.24, { forca: 1100, tam: 22, dura: 1, g: 1000 })), anel(cena3, 0xffd23d, [0, 4, 260], 52.72, { raio: 520, dura: .4 }), ...[0x3ddc84, 0xffd23d, 0xffffff].map((c, i) => estouro(cena3, 40, c, [(i - 1) * 330, 560, -500], 53.24 + i * .1, { forca: 800, tam: 18, dura: .85 })),
      ...cai.map(k => anel(cena3, 0xffffff, [k.d[0], 3, k.d[1]], k.d[2] + .24, { raio: 190, dura: .3 })), anel(cena3, 0xff4057, [0, 4, 260], 60.2, { raio: 620, dura: .6 }), estouro(cena3, 26, 0xff5468, [0, 480, -590], 60.24, { forca: 700, tam: 18, dura: .8 })];
    // terminal no telao. linhas: [texto, cor, tam?]
    const term = (g, linhas, { fundo = '#0b0913', y0 = -170, x0 = -400 } = {}) => { g.fillStyle = fundo; g.fillRect(-450, -280, 900, 560); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(-450, -280, 900, 56); ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(-414 + i * 36, -252, 11, 0, 7); g.fill(); }); g.textAlign = 'left'; g.textBaseline = 'middle'; let y = y0; for (const [s, c, tam = 54] of linhas) { g.fillStyle = c; g.font = `700 ${tam}px ${MONO}`; g.fillText(s, x0, y); y += tam * 1.75; } };
    const dig = (s, v, dur) => { const n = Math.floor(lim(v / dur) * s.length); return s.slice(0, n) + (n < s.length || Math.floor(v * 4) % 2 === 0 ? '█' : ''); };
    const cara = (g, t, tipo) => { const bravo = tipo === 'bravo'; g.fillStyle = bravo ? '#3a0713' : '#0b0913'; g.fillRect(-450, -280, 900, 560); g.fillStyle = g.strokeStyle = bravo ? VERM : '#7fe9ff'; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; const tr = bravo ? Math.sin(t * 60) * 7 : Math.sin(t * 50) * 4;
      for (const l of [-1, 1]) { g.beginPath(); if (bravo) { g.moveTo(l * 250 + tr, -120); g.lineTo(l * 110 + tr, -50); g.stroke(); g.beginPath(); g.arc(l * 175 + tr, 0, 34, 0, 7); g.fill(); } else { g.arc(l * 170 + tr, -40, 52, 0, 7); g.stroke(); g.beginPath(); g.arc(l * 170 + tr, -30, 14, 0, 7); g.fill(); } }
      g.beginPath(); if (bravo) { for (let i = 0; i <= 8; i++) g[i ? 'lineTo' : 'moveTo'](-180 + i * 45 + tr, 140 + (i % 2 ? 30 : -30)); } else g.arc(tr, 130, 34, 0, 7); g.stroke(); };
    const bandeira = (g, v) => { g.fillStyle = '#0a8f3c'; g.fillRect(-450, -280, 900, 560); const k = CURVA.mola(lim(v / .3)); g.fillStyle = '#ffd23d'; g.beginPath(); g.moveTo(-390 * k, 0); g.lineTo(0, -235 * k); g.lineTo(390 * k, 0); g.lineTo(0, 235 * k); g.fill(); g.fillStyle = '#17358f'; g.beginPath(); g.arc(0, 0, 135 * k, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${190 * k + 1}px Geist`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 12); };
    const orb = (a, r, y, ay, fov = 36, ax = 0, az = 0) => filma(camera, [Math.sin(a) * r + ax, y, Math.cos(a) * r + az], [ax, ay, az], fov);
    const amplo = (v, a = 0, perto = 0) => filma(camera, [Math.sin(a + v * .1) * 900, 400 + perto * .1, 2150 - v * 110 - perto], [0, 225, -300], 36);   // telao em cima, boneco embaixo
    const naTela = (v, a = 0, r = 2000) => filma(camera, [a - v * a * .9, 470, r - 634 - v * 90], [0, 400, -634], 36);
    const arco = (k, h) => k > 0 && k < 1 ? Math.sin(k * Math.PI) * h : 0, B = (d, e = d) => mbracos(leo, d, e), digitaLeo = t => { p.bracoD.rotation.set(-1.25 + Math.sin(t * 38) * .22, 0, 1.0); p.bracoE.rotation.set(-1.25 - Math.sin(t * 38) * .22, 0, -1.0); };
    const bate = (t, a, r = .16) => t < a ? 0 : 34 * Math.exp(-(t - a) / r);
    const L = (x, z, ry = 0, rosto = 'neutro', y = 0) => { leo.visible = true; leo.position.set(x, y, z); leo.rotation.set(0, ry, 0); leo.rosto(rosto); };
    const PL = [
      [0, (t, v) => { L(0, 260, 0, 'surpreso', 110 + arco(v / .3, 60)); deita(enter, 0, 260, bate(t, .06)); B(.9 + Math.sin(t * 30) * .2); q.tela(g => term(g, [['$ pithon app.py', '#fff'], ['comando não', VERM, 62], ['encontrado', VERM, 62]], { fundo: '#2a0610' })); amplo(v, -.05, v * 260); tremor(camera, v, .06, 34, .4); return RED; }],
      [.86, (t, v) => { L(-70, 120, 2.0, 'bravo'); leo.rotation.x = -.05; B(-.2, .9 + Math.sin(t * 26) * .25); q.tela(g => { g.translate(Math.sin(t * 70) * 12, 0); cara(g, t, 'medo'); }); filma(camera, [mistura(420, 260, v), 300, 1500 - v * 160], [60, 290, -260], 40); poe(grito, 190, 330, 160, CURVA.mola(lim((v - .12) / .2)), .72); tremor(camera, v, .2, 22, .3); return LAR; }],
      [2.04, (t, v) => { L(0, 200, 0, v > .5 && v < .6 ? 'pisca' : 'confiante'); p.cabeca.rotation.z = -.07; B(-.9); q.codigo(t); orb(.24 - v * .22, 900 - v * 190, 280, 235, 36, 0, 200); return LAR; }],
      [3.22, (t, v) => { L(-150, 250, .5, 'feliz'); B(-.7, .75 + Math.sin(t * 16) * .12); q.tela(g => term(g, [['$ ' + dig('????', v, .5), AMAR, 90]], { y0: 10 })); amplo(v, .22); return ROXO; }],
      [5.3, (t, v) => { L(0, 330, Math.PI, 'neutro'); digitaLeo(t); q.tela(g => term(g, [['$ pithon app.py', '#8f86ad'], ['não encontrado', VERM], ['$ ' + dig('fuck', v - .45, .35), '#fff', 84]], { x0: -226, y0: -110 })); filma(camera, [mistura(260, 90, v), 470 - v * 40, 1500 - v * 420], [0, 330, -400], 40); return LAR; }],
      [7.95, (t, v) => { L(-140, 260, .35, 'feliz', arco((v % .42) / .42, 46)); B(.9 + Math.sin(t * 22) * .25, .9 - Math.sin(t * 22) * .25); q.tela(g => bandeira(g, v)); amplo(v, -.2, 60); return GRN; }],
      [8.98, (t, v) => { L(0, 220, 0, 'confiante'); B(-.9, .7); p.cabeca.rotation.z = .08; q.tela(g => bandeira(g, 1)); orb(-.34 + v * .3, 1030 - v * 210, 170, 265, 40, 0, 200); return 0xffd23d; }],
      [10.02, (t, v) => { L(0, 330, Math.PI); q.tela(g => term(g, [['$ ' + dig('', v, 1), '#fff', 90]], { x0: -90, y0: 0 })); digitaLeo(t); filma(camera, [0, 560 - v * 60, 1750 - v * 700], [0, 360, -634], 36); return ROXO; }],
      [10.72, (t, v) => { L(0, 200, 0, 'feliz'); digitaLeo(t); orb(.4 - v * .3, 860 - v * 120, 330, 220, 36, 0, 200); q.codigo(t); return ROXO; }],
      [11.45, (t, v) => { q.tela(g => term(g, [['$ ' + dig('pacman -S vim', v, .75), '#fff', 58]], { y0: 0, x0: -275 })); naTela(v, 240); return ROXO; }],
      [12.28, (t, v) => { L(0, 200, 0, v > .32 ? 'surpreso' : 'confiante'); p.cabeca.rotation.y = v > .32 ? 0 : .3; B(-.8); orb(-.25 + v * .3, 880 - v * 120, 250, 250, 36, 0, 200); q.codigo(t); return ROXO; }],
      [12.98, (t, v) => { const k = faixa(v, 0, .3, 'sai'); L(150 * k, 260 + 60 * k, -.3, 'surpreso', arco(v / .34, 120)); leo.rotation.z = -.3 * Math.sin(lim(v / .5) * Math.PI); B(1.1); q.tela(g => term(g, [['$ pacman -S vim', '#fff', 58], ['erro: permissão', VERM, 62], ['negada', VERM, 62]], { fundo: '#2a0610' })); amplo(v, .12, 60); tremor(camera, v, .02, 34, .45); return RED; }],
      [17.86, (t, v) => { L(0, 230, 0, 'triste'); B(-1.2); p.cabeca.rotation.set(.22, Math.sin(t * 3) * .12, 0); const d = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'], i = Math.floor(v / .2) % 7; q.tela(g => { g.fillStyle = i % 2 ? '#1a1026' : '#0b0913'; g.fillRect(-450, -280, 900, 560); g.fillStyle = '#fff'; g.font = '900 250px Geist'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d[i], 0, -30); g.fillStyle = VERM; g.font = `700 50px ${MONO}`; g.fillText('permissão negada', 0, 170); }); amplo(v, -.1, v * 120); return i % 2 ? RED : ROXO; }],
      [19.55, (t, v) => { L(0, 230, 0, 'confiante'); const k = faixa(v, .2, .5, 'mola'); B(mistura(-1.1, .3, k), mistura(-1.1, .3, k)); q.codigo(t, '#ffd23d'); orb(.3 - v * .35, 1020 - v * 260, 90, 250, 42, 0, 200); return LAR; }],
      [20.45, (t, v) => { L(0, 330, Math.PI); digitaLeo(t); q.tela(g => term(g, [['permissão negada', VERM], ['$ ' + dig('fuck', v - .1, .4), '#fff', 110]], { y0: -60, x0: -240 })); filma(camera, [-120, 480, 1500 - v * 300], [0, 400, -634], 36); return LAR; }],
      [24.4, (t, v) => { const k = lim((v - .12) / .46); deita(enter, 0, 260, bate(t, 24.98)); L(0, mistura(-60, 260, k), 0, k < 1 ? 'bravo' : 'feliz', k < 1 ? arco(k, 330) + 110 * k : 110 - bate(t, 24.98)); if (t < 24.52) leo.position.y = 0; B(k < 1 ? 1.1 : .9 + Math.sin(t * 24) * .2); q.tela(g => term(g, t > 25 ? [['$ sudo pacman -S vim', '#fff', 50], ['✓ instalado', VERDE, 80]] : [['sudo pacman -S vim', '#fff', 54], ['[enter/↑/↓/ctrl+c]', '#8f86ad', 46]], { fundo: t > 25 ? '#06230f' : '#0b0913' })); amplo(v, -.16, v * 160); tremor(camera, t, 24.98, 30, .35); return t > 25 ? GRN : LAR; }],
      [28.2, (t, v) => { L(0, 200, 0, 'surpreso'); digitaLeo(t * 1.3); p.cabeca.rotation.z = Math.sin(t * 17) * .16; orb(Math.sin(t * 5) * .22, 880 - v * 150, 300, 240, 36, 0, 200); camera.rotation.z += Math.sin(t * 7) * .08; q.codigo(t, VERM); return RED; }],
      [28.8, (t, v) => { q.tela(g => term(g, [['$ git brnch', '#fff', 72], ['git: "brnch" não é', VERM, 56], ['um comando git', VERM, 56]], { fundo: '#2a0610', x0: -300, y0: -90 })); naTela(v, -260, 2130); tremor(camera, v, .02, 18, .3); return RED; }],
      [33.72, (t, v) => { L(0, 240, 0, 'surpreso', arco(v / .25, 70)); B(-.8, 0); p.bracoE.rotation.set(-1.5, 0, -.35); const on = Math.floor(v * 7) % 2; q.tela(g => { g.fillStyle = on ? '#ffb300' : '#2b1a00'; g.fillRect(-450, -280, 900, 560); g.fillStyle = on ? '#17110f' : '#ffb300'; g.font = '900 400px Geist'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, 20); }); amplo(v, .1, v * 260); return on ? 0xffb300 : RED; }],
      [34.42, (t, v) => { const k = lim((v - .42) / .5), z = mistura(430, 1350, k * k); L(-50, 200, .12, v > .42 ? 'feliz' : 'bravo'); const c = v < .32 ? mistura(0, .9, v / .32) : mistura(.9, -1.35, lim((v - .32) / .12)); [2, 3].forEach(i => { p.pernas[i].rotation.x = c; }); p.corpo.rotation.x = -c * .12; B(.5, -.2); bola.visible = t < 35.35; bola.position.set(mistura(20, 80, k), 46 + k * 330, z); bola.rotation.set(-t * 9 * (k > 0), 0, k * 4); q.tela(g => term(g, [['acho que é isso?', '#fff', 60]], { y0: 0 })); filma(camera, [90 - v * 50, 330, 1500], [0, 270, 0], 42); tremor(camera, v, .43, 16, .25); return LAR; }],
      [35.6, (t, v) => { L(0, 330, Math.PI); digitaLeo(t); const e = t > 36.78; q.tela(g => term(g, [['$ ' + (e ? 'rm projetos' : dig('rm projetos', v - .1, .75)), '#fff', 70], ...(e ? [['erro: é uma pasta', VERM, 50]] : [])], { fundo: e ? '#2a0610' : '#0b0913', y0: -50, x0: -270 })); filma(camera, [mistura(-300, -120, v), 470, 1480 - v * 230], [0, 390, -634], 36); tremor(camera, t, 36.78, 24, .3); return e ? RED : ROXO; }],
      [39.35, (t, v) => { deita(enter, 0, 260); L(0, 260, 0, 'surpreso', 235 + Math.sin(t * 9) * 9); B(.35 + Math.sin(t * 40) * .1); p.pernas.forEach((x, i) => { x.rotation.x = Math.sin(t * 24 + i * 2) * .25; }); q.tela(g => term(g, [['rm -rf projetos', '#fff', 46], ['[enter]', VERM, 70]], { fundo: '#2a0610', x0: -250 })); filma(camera, [mistura(-420, -300, v), 150 + v * 60, 1420 - v * 140], [0, 330, 0], 44); return RED; }],
      [40.42, (t, v) => { L(-20, 330, Math.PI - .2, 'neutro'); p.cabeca.rotation.set(-.12, Math.sin(t * 5) * .28, 0); B(-1); q.tela(g => { term(g, [['rm -rf projetos', '#fff', 60]], { y0: 20, x0: -270 }); const k = faixa(v, .25, .6); g.strokeStyle = VERM; g.lineWidth = 10; g.beginPath(); g.ellipse(-108, 22, 84, 56, 0, -1.2, -1.2 + k * 6.3); g.stroke(); }); filma(camera, [140 - v * 160, 500, 1330 - v * 190], [0, 385, -634], 36); return RED; }],
      [41.4, (t, v) => { L(-205, 300, .35, 'bravo'); deita(enter, 130, 330); const k = faixa(v, 0, .2, 'mola'); B(-.8, .15 * k); p.bracoE.rotation.x = -.3; q.tela(g => term(g, [['rm -rf projetos', '#fff', 64]], { y0: 0 })); amplo(v, .14, 120 + v * 90); return 0xffb300; }],
      [42.28, (t, v) => { L(0, 200, 0, v > .5 && v < .6 ? 'pisca' : 'confiante'); p.cabeca.rotation.x = Math.sin(v * 9) * .1; B(-1); q.codigo(t); orb(-.14 + v * .16, 760 - v * 130, 270, 245, 36, 0, 200); return LAR; }],
      [43.42, (t, v) => { L(-175, 160, .5, 'surpreso'); p.cabeca.rotation.y = .25; B(-.8, .6); emPe(misterio, 130, 215 + mistura(500, 0, CURVA.mola(lim(v / .3))), 250, Math.sin(t * 2.4) * .35 - .15); q.tela(g => bandeira(g, v)); amplo(v, -.16, 160 + v * 60); return GRN; }],
      [44.5, (t, v) => { L(0, 80, 0, 'feliz', 40 + arco((v % .4) / .4, 70)); B(1 + Math.sin(t * 24) * .2); misterio.scale.setScalar(.62); emPe(misterio, 0, 95, 420, v * 6.28 * CURVA.sai(lim(v / .9)) / Math.max(v, .01), -.2); q.codigo(t, '#ffd23d'); orb(.3 - v * .4, 1330 - v * 160, 250, 235, 40, 0, 200); return 0xffd23d; }],
      [50.3, (t, v) => { const k = lim(v / .9); L(-20, 60, 0, 'bravo'); B(mistura(-.6, 1.25, k)); misterio.scale.setScalar(.6 + k * .06); emPe(misterio, Math.sin(t * 70) * 7 * k, 95, 400, Math.sin(t * 55) * .05 * k, -.15); q.tela(g => { g.fillStyle = '#0b0913'; g.fillRect(-450, -280, 900, 560); }); orb(0, 1250 - k * 330, 250, 240, 38, 0, 200); return k > .5 ? GRN : ROXO; }],
      [51.22, (t, v) => { L(0, 40, 0, 'feliz', 60 + arco(lim(v / .5), 170)); B(1.15); emPe(porra, 0, 105, 420, Math.sin(v * 8) * .1, -.15); porra.scale.setScalar(CURVA.mola(lim(v / .16)) * .68); q.tela(g => bandeira(g, 1)); orb(-.2 + v * .4, 1180 - v * 60, 230, 250, 40, 0, 200); tremor(camera, v, 0, 40, .45); return 0xffd23d; }],
      [51.84, (t, v) => { L(-120, 260, .2, 'surpreso'); B(.9); q.tela(g => term(g, [['$ git psuh', '#fff', 80], ['✗ errou', VERM, 80]], { fundo: '#2a0610', y0: -50 })); amplo(v, .18, 180); tremor(camera, v, .02, 22, .3); return RED; }],
      [52.45, (t, v) => { const k = lim(v / .27); deita(porra, 0, 260, bate(t, 52.72)); L(0, 200, 0, 'bravo', k < 1 ? mistura(420, 110, k * k) : 110 - bate(t, 52.72)); B(k < 1 ? 1.2 : .2); q.tela(g => term(g, [['$ git psuh', '#fff', 80], ['$ porra', AMAR, 80]], { y0: -50 })); filma(camera, [-330 + v * 120, 560, 1180 - v * 120], [0, 190, 180], 44); tremor(camera, t, 52.72, 40, .35); return 0xffd23d; }],
      [53.2, (t, v) => { L(0, 260, 0, 'feliz', arco((v % .4) / .4, 80)); B(1 + Math.sin(t * 24) * .25); q.tela(g => term(g, [['$ git push', '#fff', 84], ['✓ consertou', VERDE, 84]], { fundo: '#06230f', y0: -50 })); amplo(v, -.14, 80 + v * 100); return GRN; }],
      [54.02, (t, v) => { L(0, 200, 0, 'confiante'); B(-.85); p.cabeca.rotation.z = -.08; q.codigo(t); orb(.2 - v * .2, 800 - v * 120, 270, 245, 36, 0, 200); return LAR; }],
      [54.62, (t, v) => { const k = faixa(v, .1, .7); L(30, mistura(150, 330, k), 2.75, 'surpreso'); B(.4); q.tela(g => cara(g, t, 'bravo')); filma(camera, [mistura(380, 220, v / 1.5), 260 + v * 60, 1500 - v * 230], [0, 340, -300], 40); tremor(camera, t, 54.8, 16, 1); return RED; }],
      [56.12, (t, v) => { L(-120, 260, .3, v > .55 ? 'bravo' : 'confiante'); B(-.7, v > .55 ? .8 : -.7); q.tela(g => cara(g, t, v > .55 ? 'medo' : 'bravo')); amplo(v, .16, 150 + v * 70); poe(grito2, 125, 360, 330, CURVA.mola(lim((v - .55) / .2)), .72); tremor(camera, v, .6, 26, .35); return v > .55 ? LAR : RED; }],
      [57.7, (t, v) => { deita(enter, 0, 260, bate(t, 60.2, .3)); cai.forEach(k => { const u = lim((t - k.d[2]) / .24); if (u > 0) { emPe(k, k.d[0], (k.d[1] < 200 ? 128 : 78) + mistura(900, 0, u * u), k.d[1], 0, -.75); k.rotation.z = (k.d[0] > 0 ? -1 : 1) * .16; } });
        const salto = lim((t - 59.75) / .45), aperta = t > 60.2; L(0, 260, 0, aperta ? (t > 60.95 && t < 61.05 ? 'pisca' : 'feliz') : v > .5 ? 'confiante' : 'feliz', 110 + (salto < 1 ? arco(salto, 260) : -bate(t, 60.2, .3))); aperta ? B(.9 + Math.sin(t * 16) * .15) : B(-.6 + faixa(t, 59.7, 59.9) * 1.7, salto > 0 ? 1.1 : .55);
        q.tela(g => aperta ? term(g, [['$ pithon app.py', '#fff'], ['comando não', VERM, 62], ['encontrado', VERM, 62]], { fundo: '#2a0610' }) : term(g, [['no seu ~/.bashrc:', '#8f86ad', 46], ['eval "$(thefuck', '#fff', 58], ['  --alias porra)"', AMAR, 58]], { y0: -185 }));
        const e = faixa(t, 57.7, 61.7, 'sai'); filma(camera, [mistura(330, -45, e), 440 - e * 40, 2300 - e * 160], [0, 300, -300], 36); tremor(camera, t, 60.2, 32, .5); return aperta ? RED : LAR; }],
    ];
    const cortesT = PL.map(x => x[0]), soltos = [enter, misterio, porra, ...cai, bola, grito, grito2];
    window.CORTES = cortesT;
    return t => { fx.forEach(f => f(t)); soltos.forEach(o => { o.visible = false; }); [porra, misterio].forEach(k => k.scale.setScalar(1)); leo.visible = false; mdescansa(leo, t); leo.scale.set(1, 1, 1);
      const i = cortesT.findLastIndex(a => t >= a - 1e-6), v = t - cortesT[i]; const c = PL[i][1](t, v); q.anima(t, c, .35 * Math.exp(-v * 8)); };
  });
  T('ERROU?', 0, .86, 285, COR(216, '#fff')); T('XINGA.', .9, 2.04, 285, COR(216, AMAR)); T('É SÉRIO.', 2.1, 3.2, 300, TIT(190));
  T('EXISTE UM PROGRAMA', 3.26, 4.25, 300, TIT(90)); T('BEM BRASILEIRO', 9.0, 10, 300, COR(118, AMAR));
  const su = T('sudo', 12.32, 12.98, 330, `font:800 190px ${MONO};letter-spacing:-.06em;color:#fff`); anima(su, { y: [0, -330], rz: [0, -24], opacidade: [1, 0] }, 12.5, .45, 'entra');
  T('PERMISSÃO NEGADA', 13, 14.3, 300, COR(98, '#ff5468')); T('TODO SANTO DIA', 17.95, 19.5, 300, TIT(120));
  T('CUIDADO', 33.76, 34.42, 285, COR(208, '#ffc21a')); T('ELE CHUTA', 34.5, 35.58, 285, TIT(186));
  T('SEM CONFIRMAR', 39.45, 40.4, 300, COR(116, '#ff5468')); T('LÊ ANTES', 40.95, 42.26, 270, TIT(190)); T('DO ENTER', 41.72, 42.26, 420, COR(150, AMAR)); T('SEMPRE.', 42.32, 43.4, 290, TIT(216));
  T('VOCÊ ESCOLHE', 44.56, 45.7, 300, COR(128, AMAR)); T('CONSERTOU', 53.22, 54, 300, COR(152, '#5cf29b')); T('PRONTO.', 54.06, 54.62, 290, TIT(216));
  T('QUAL VAI SER', 58.24, DURACAO + 1, 215, TIT(142)); T('A SUA?', 58.62, DURACAO + 1, 350, COR(168, AMAR));
});

// ---- motion: os comandos ----------------------------------------------------------------------
const mono = (s, o) => texto(s, { mono: true, peso: 700, modo: 'estoura', atraso: Q * .5, ...o });
// Palavra em letras soltas. Devolve os nos; passo = largura da letra.
const letras = (s, x0, y, tam, o) => { const L = tam * .6; return [...s].map((c, i) => { const n = no(c, { x: x0 + (i + .5) * L, y, css: `font:700 ${tam}px ${MONO};white-space:pre`, ...o }); n.px = x0 + (i + .5) * L; return n; }); };

cena('escuro', 4.16, 5.3, { entra: 'desfoque', dur: .14 }, () => {      // o i errado cai, o y certo encaixa
  texto('conserta', { y: 600, tam: 165, ini: 4.2 }); texto('o seu erro', { y: 1290, tam: 88, peso: 400, ini: 4.62 });
  const w = letras('pithon', 1080 / 2 - 6 * 180 * .3, 930, 180, { ini: 4.16 }); w.forEach((n, i) => anima(n, { y: [60, 0], opacidade: [0, 1] }, 4.18 + i * .02, .2));
  w[1].dom.style.color = VERM; anima(w[1], { y: [0, 420], rz: [0, 70], opacidade: [1, 0] }, 4.62, .32, 'entra');
  const y = no('y', { x: w[1].px, y: 930, ini: 4.72, css: `font:700 180px ${MONO};color:${VERDE}` }); anima(y, { y: [-360, 0], opacidade: [0, 1] }, 4.72, .26, 'mola');
});
cena('claro', 6.62, 7.98, { entra: 'circulo', x: 540, y: 1000, r0: 40, dur: .32 }, () => {
  texto('no final', { y: 520, tam: 88, peso: 400, ini: 6.8 }); texto('você troca', { y: 640, tam: 160, ini: 7.1 });
  mundo(W, 1100, { y: 1120 }, ({ cena3 }) => { const k = tecla3('?', 330, 'branco'); cena3.add(k); return t => { const e = curva('vai', t, 7.66, .3); k.position.set(-425 * e, curva('mola', t, 6.72, .5, -760, 0) - 300 * e, 0); k.scale.setScalar(1 - .5 * e); k.rotation.set(curva('sai', t, 6.72, .8, -1.3, -.5), curva('linear', t, 6.7, 1.3, -.5, .25), .04); }; });
});
cena('escuro', 14.36, 17.86, { entra: 'painel', dur: .26 }, () => {
  mundo(W, 1000, { y: 1010, ini: 14.36, fim: 15.52 }, ({ cena3 }) => { const s = tecla3('↑', 360); cena3.add(s); return t => { const b = [14.92, 15.12, 15.3].reduce((a, x) => a + (t > x ? Math.exp(-(t - x) * 16) : 0), 0); s.position.y = curva('mola', t, 14.4, .4, -700, 0); s.position.z = -60 * b; s.rotation.set(-.62, curva('linear', t, 14.4, 1.2, -.45, .2), .05); }; });
  const a = texto('aperta', { y: 520, tam: 88, peso: 400, ini: 14.56, fim: 15.42 }); texto('a seta', { y: 640, tam: 170, ini: 14.95, fim: 15.42 });
  // linha de comando: cursor volta letra a letra e escreve sudo na frente
  texto('volta tudo', { y: 560, tam: 150, ini: 15.5, fim: 16.6 }); texto('digita de novo', { y: 560, tam: 128, ini: 16.72 });
  const TAM = 84, L = TAM * .6, cmd = 'pacman -S vim', pre = 'sudo ', x0 = 90; const bl = vidro(1000, 260, { x: 540, y: 960, r: 40, ini: 15.5 }); anima(bl, { opacidade: [0, 1], escala: [.9, 1] }, 15.5, .25); deriva(bl, 15.5, 17.9, { ry: [-5, 5], rx: [4, -2], rz: [-.6, .6] });
  const l = no('', { x: 500, y: 130, pai: bl, css: `font:700 ${TAM}px ${MONO};white-space:pre;letter-spacing:-.02em` });
  passo(t => { const n = Math.floor(lim((t - 16.78) / .62) * pre.length), pos = t < 16.76 ? Math.round(cmd.length * (1 - lim((t - 15.62) / .95))) : 0; const s = pre.slice(0, n) + cmd, c = t < 16.76 ? pos : n; const esc = 1 - .13 * lim(n / 5);
    l.dom.innerHTML = `<span style="display:inline-block;transform:scale(${esc})"><b style="color:${AMAR}">${s.slice(0, Math.min(n, 5))}</b><span>${s.slice(n, c)}</span><i style="display:inline-block;width:6px;height:${TAM}px;margin:0 -3px;background:#fff;vertical-align:middle"></i>${s.slice(Math.max(c, n))}</span>`; });
});
cena('claro', 20.86, 21.92, { entra: 'circulo', x: 540, y: 900, r0: 30, dur: .18 }, () => {
  const n = mono('fuck', { y: 860, tam: 370, ini: 20.9, peso: 800 }); destaque(n, 21.18, .3); deriva(n, 20.9, 22, { ry: [-10, 8], rx: [6, -3], rz: [-3, 1] });
});
cena('escuro', 21.78, 24.42, { entra: 'painel', dur: .24 }, () => {
  texto('lê o erro', { y: 520, tam: 160, ini: 21.95, fim: 22.7 }); texto('monta o', { y: 470, tam: 88, peso: 400, ini: 22.8 }); texto('comando certo', { y: 585, tam: 136, ini: 23.1 });
  const c = vidro(960, 300, { y: 900, r: 40, ini: 21.8, fim: 22.95 }); anima(c, { y: [120, 0], opacidade: [0, 1] }, 21.84, .25); deriva(c, 21.8, 23, { ry: [-6, 5] }); no('erro: permissão negada', { x: 480, y: 150, pai: c, css: `font:700 62px ${MONO};color:${VERM};white-space:pre;letter-spacing:-.03em` });
  const f = no('', { x: 480, y: 150, pai: c, css: 'width:14px;height:250px;border-radius:9px;background:#fff;box-shadow:0 0 50px 18px rgba(255,255,255,.5)' }); anima(f, { x: [-440, 440] }, 22.05, .6, 'vai'); some(c, 22.7);
  const b = solido(620, 170, 60, { x: 700, y: 950, r: 34, ini: 22.7, face: `<div style="position:absolute;inset:0;display:grid;place-items:center;font:700 72px ${MONO};letter-spacing:-.05em;color:#fff;white-space:pre">pacman -S vim</div>` }); anima(b, { x: [700, 0], ry: [40, -8] }, 22.76, .4); 
  const s = solido(300, 170, 60, { x: 225, y: 950, r: 34, tom: 'branco', ini: 23.3, face: `<div style="position:absolute;inset:0;display:grid;place-items:center;font:800 84px ${MONO};letter-spacing:-.05em;color:#0c0c0c">sudo</div>` }); anima(s, { x: [-620, 0], ry: [-60, -8] }, 23.36, .34, 'mola'); anima(b, { x: [0, 18] }, 23.55, .08); anima(b, { x: 0 }, 23.64, .3);
  brilho(b, 23.6, 24.4); texto('✓', { y: 1180, tam: 150, ini: 23.75, cor: VERDE, modo: 'estoura' });
});
cena('claro', 25.5, 27.2, { entra: 'circulo', x: 540, y: 1250, r0: 60, dur: .26 }, () => {
  texto('esqueceu o', { y: 500, tam: 88, peso: 400, ini: 25.56 }); const s = texto('sudo?', { y: 625, tam: 180, mono: true, ini: 25.8 });
  const c = solido(900, 240, 50, { y: 960, r: 44, tom: 'preto', ini: 25.5, face: `<div class="l" style="position:absolute;inset:0;display:grid;place-items:center;font:700 74px ${MONO};letter-spacing:-.05em;color:#fff;white-space:pre"></div>` }); anima(c, { y: [600, 0], rx: [-50, 0] }, 25.6, .4, 'mola'); deriva(c, 25.6, 27.3, { ry: [-10, 8], rx: undefined, rz: [-2, 1] }); delete c.faixas.rx;
  const d = c.dom.querySelector('.l'); passo(t => { const ok = t > 26.24, h = ok ? `<span><b style="color:${VERDE}">sudo</b> pacman -S vim</span>` : `<span><b style="color:${VERM}">____</b> pacman -S vim</span>`; if (d.dataset.h !== h) { d.dataset.h = h; d.innerHTML = h; } });
  texto('ele põe', { y: 1240, tam: 150, ini: 26.28 });
});
cena('escuro', 27.12, 28.2, { entra: 'painel', dur: .22 }, () => {
  texto('escreveu', { y: 560, tam: 88, peso: 400, ini: 27.22 }); letras('git brnch', 540 - 9 * 170 * .3, 880, 170, { ini: 27.12 }).forEach((n, i) => { const a = 27.36 + i * .085; anima(n, { opacidade: [0, 1], y: [i % 2 ? -70 : 70, i % 2 ? -14 : 16], rz: [i % 2 ? 30 : -30, i % 2 ? 9 : -8] }, a, .16, 'mola'); });
});
cena('claro', 29.26, 30.98, { entra: 'desfoque', dur: .12 }, () => {   // abre espaco e o "a" cai dentro
  texto('vira', { y: 540, tam: 88, peso: 400, ini: 29.36 }); const tam = 160, L = tam * .6, x0 = 540 - 10 * L / 2, w = letras('git brnch', x0 + L / 2, 860, tam, { ini: 29.26 });
  w.forEach((n, i) => anima(n, { x: [0, i < 6 ? -L / 2 : L / 2] }, 29.62, .24, 'mola'));
  const a = no('a', { x: x0 + 6.5 * L, y: 860, ini: 29.8, css: `font:800 ${tam}px ${MONO};color:#0a9b4b` }); anima(a, { y: [-620, 0], rz: [-50, 0] }, 29.8, .28, 'entra'); w.forEach((n, i) => { anima(n, { y: [0, -26] }, 30.08 + Math.abs(i - 6) * .015, .07); anima(n, { y: 0 }, 30.16 + Math.abs(i - 6) * .015, .25, 'mola'); });
  const v = no('<div style="width:800px;height:16px;border-radius:9px;background:#0a9b4b"></div>', { y: 1000, ini: 30.1 }); anima(v, { escala: [0, 1] }, 30.1, .3); texto('git branch ✓', { y: 1130, tam: 84, mono: true, peso: 500, ini: 30.3 });
});
cena('escuro', 30.9, 33.74, { entra: 'painel', dur: .26 }, () => {
  texto('a pasta', { y: 440, tam: 88, peso: 400, ini: 31.1, fim: 31.88 }); texto('não existe?', { y: 560, tam: 150, ini: 31.4, fim: 31.88 }); texto('cria o caminho', { y: 440, tam: 88, peso: 400, ini: 32.02 }); texto('inteiro', { y: 560, tam: 170, ini: 32.86 });
  const x = icone('lucide:folder-x', { tam: 330, y: 950, ini: 31.05, desenha: .35, cores: true }); some(x, 31.88); passo(t => { x.dom.style.color = VERM; });
  [['a', 230, 820], ['b', 540, 960], ['c', 850, 1100]].forEach(([s, px, py], i) => { const a = 32 + i * .32, g = no('', { x: px, y: py, ini: a, css: 'width:260px;height:260px' }); anima(g, { escala: [0, 1], rz: [-25, 0] }, a, .3, 'mola'); icone('lucide:folder', { tam: 250, x: 130, y: 130, pai: g }); no(s, { x: 130, y: 146, pai: g, css: `font:800 100px ${MONO}` }); anima(g, { y: [0, -14] }, a + .4, 1.6, 'suave'); });
  mono('mkdir -p a/b/c', { y: 1300, tam: 88, ini: 32.9 });
});
cena('escuro', 37.3, 39.38, { entra: 'desfoque', dur: .16 }, () => {
  texto('ele sugere', { y: 480, tam: 88, peso: 400, ini: 37.36, fim: 38.3 }); texto('apagar', { y: 600, tam: 170, ini: 37.7, fim: 38.3 }); texto('com tudo', { y: 480, tam: 88, peso: 400, ini: 38.34 }); texto('dentro', { y: 600, tam: 190, ini: 38.6 });
  const a = no('rm', { x: 300, y: 900, ini: 37.3, css: `font:700 150px ${MONO}` }), b = no('projetos', { x: 640, y: 900, ini: 37.3, css: `font:700 110px ${MONO};letter-spacing:-.05em` });
  anima(a, { x: [0, -170] }, 37.74, .22, 'mola'); anima(b, { x: [0, 130], escala: [1, .84] }, 37.74, .22, 'mola'); const r = no('-rf', { x: 370, y: 900, ini: 37.8, css: `font:800 170px ${MONO};color:${VERM};letter-spacing:-.06em;text-shadow:0 0 70px rgba(255,64,87,.7)` }); anima(r, { escala: [3.4, 1], opacidade: [0, 1] }, 37.8, .2, 'sai'); anima(r, { escala: 1.12 }, 38.05, 1.3, 'linear');
  const f = icone('lucide:folder', { tam: 260, y: 1200, ini: 38.2 }); anima(f, { escala: [.4, 1] }, 38.2, .22, 'mola'); anima(f, { escala: 0, rz: 200 }, 39.06, .3, 'entra');
  for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, n = icone('lucide:file-code', { tam: 110, x: 540 + d * (250 + (i >> 1) * 85), y: 1130 + (i % 3) * 80, ini: 38.24 }); anima(n, { escala: [0, 1] }, 38.24 + i * .03, .18, 'mola'); anima(n, { x: [0, -d * (250 + (i >> 1) * 85)], y: [0, 70 - (i % 3) * 80], escala: 0, rz: d * 220 }, 38.6 + i * .07, .34, 'entra'); }
});
cena('claro', 45.72, 47.8, { entra: 'circulo', x: 540, y: 1130, r0: 90, dur: .28 }, () => {
  texto('o programa se chama', { y: 560, tam: 82, peso: 400, ini: 45.86 }); const n = mono('thefuck', { y: 880, tam: 236, peso: 800, ini: 46.62 }); destaque(n, 47.05, .34); deriva(n, 46.6, 47.9, { ry: [-10, 7], rx: [5, -2], rz: [-2, 1] });
});
cena('escuro', 47.7, 50.36, { entra: 'painel', dur: .24 }, () => {
  texto('instala', { y: 450, tam: 150, ini: 47.86, fim: 48.36 }); texto('cria um apelido', { y: 440, tam: 118, ini: 48.42, fim: 49.2 }); texto('com a palavra', { y: 400, tam: 88, peso: 400, ini: 49.26 }); texto('que você quiser', { y: 510, tam: 118, ini: 49.6 });
  const c = (y, ini, h) => { const n = vidro(1000, h, { y, r: 40, ini }); anima(n, { y: [140, 0], opacidade: [0, 1] }, ini, .26, 'mola'); return n; }, F = `font:700 57px ${MONO};letter-spacing:-.04em;white-space:pre;text-align:left;width:920px`;
  const a = c(780, 47.84, 190), l = no('', { x: 500, y: 95, pai: a, css: F }); digita(l, '$ sudo pacman -S thefuck', 47.88, { cps: 60, ate: 48.4 });
  const b = c(1080, 48.4, 330); no('~/.bashrc', { x: 500, y: 62, pai: b, css: F + ';font-size:44px;color:#8a8a92' }); const m = no('', { x: 500, y: 142, pai: b, css: F }); digita(m, 'eval "$(thefuck', 48.46, { cps: 44, cursor: false }); const o = no('', { x: 500, y: 230, pai: b, css: F });
  passo(t => { const n = Math.floor(lim((t - 48.8) / .3) * 10), on = Math.floor(t * 6) % 2, h = '  --alias '.slice(0, n) + (n > 9 ? `<b style="background:${on ? AMAR : '#5a4a10'};color:#0c0c0c;border-radius:8px">  ?  </b>)"` : ''); if (o.dom.dataset.h !== h) { o.dom.dataset.h = h; o.dom.innerHTML = h; } });
});

// tecla misteriosa no canto, o video todo, ate ser revelada
const canto = mundo(260, 260, { x: 115, y: 1420, ini: 7.98, fim: 43.42 }, ({ cena3 }) => { const k = tecla3('?', 128, 'branco'); cena3.add(k); return t => { const pulo = [12.98, 20.9, 29.3, 37.8].reduce((a, x) => a + (t > x ? Math.exp(-(t - x) * 7) * Math.sin((t - x) * 26) : 0), 0); k.position.y = Math.sin(t * 2.6) * 7 + pulo * 14; k.rotation.set(-.45, Math.sin(t * 1.7) * .4, .08 + pulo * .25); }; });
canto.dom.style.zIndex = 25;

// legendas: so nos planos do estudio, uma ou duas palavras por vez; fora quando o titulo ja diz a mesma coisa
const MUDO = [[0, .84], [2.0, 3.2], [4.18, 5.3], [6.46, 7.96], [9.2, 9.9], [12.98, 14.36], [14.36, 19.6], [20.86, 24.4], [25.5, 28.2], [29.26, 34.4], [34.42, 35.55], [37.3, 40.4], [40.9, 42.28], [42.28, 43.42], [44.5, 51.8], [53.2, 54.6], [58.2, 62]], leg = [];
{ let g = null; const fecha = () => { if (g) leg.push(g); g = null; };
  for (const w of TEMPOS.palavras) { const s = w.t.toLowerCase().replace(/[.,]/g, ''), fora = MUDO.some(([a, b]) => w.ini >= a - .03 && w.ini < b); if (fora) { fecha(); continue; }
    if (g && w.ini - g[1] < .12 && (g[2] + ' ' + s).length <= 11 && !/[.,?!]$/.test(g.p)) { g[1] = w.fim; g[2] += ' ' + s; } else { fecha(); g = [w.ini, w.fim, s]; } g.p = w.t; }
  fecha(); }
for (const [a, b, s] of leg) legendaPalavra([[a, Math.max(b, a + .16), s.replaceAll(' ', '\u00a0')]], { y: 1500, tam: s.length > 9 ? 104 : 122 });
for (const [t, c] of [[.06, '#ff4057'], [12.98, '#ff4057'], [36.78, '#ff4057'], [51.22, '#ffd23d'], [53.2, '#3ddc84'], [60.2, '#ff4057']]) clarao(t, .13, c, .5);
rapido(24.52, 24.98); rapido(34.8, 35.2); rapido(52.45, 52.72);

// ---- sons -------------------------------------------------------------------------------------
som('enter', .05, 0); som('erro', .16, -8); som('pop', .98, -5); som('sopro', 2.04, -8); som('sopro', 3.2, -8); som('pop', 4.8, -7); for (let i = 0; i < 4; i++) som('tecla', 5.75 + i * .09, -9);
som('sopro', 6.66, -6); som('sopro', 7.8, -8); som('brilho', 7.98, -11); som('pop', 9, -10); som('sopro', 10, -8); som('digitacao', 10.72, -15); som('sopro', 12.55, -8); som('erro', 13, -7); som('impacto', 13.02, -14);
som('sopro', 14.4, -8); [14.92, 15.12, 15.3].forEach(t => som('tecla', t, -5)); for (let i = 0; i < 7; i++) som('tique', 15.65 + i * .13, -13); for (let i = 0; i < 5; i++) som('tecla', 16.8 + i * .125, -8); for (let i = 0; i < 7; i++) som('tique', 17.88 + i * .2, -10);
som('sopro', 19.55, -8); for (let i = 0; i < 4; i++) som('tecla', 20.56 + i * .09, -7); som('impacto', 21.18, -12); som('sopro', 21.84, -9); som('sopro_longo', 22.8, -14); som('clique', 23.54, -3); som('brilho', 23.75, -12);
som('pulo', 24.52, -11); som('enter', 24.98, 1); som('sucesso', 25.05, -8); som('sopro', 25.54, -9); som('pop', 26.26, -5); for (let i = 0; i < 8; i++) som('tecla', 27.38 + i * .085, -11); som('glitch', 28.8, -13);
som('sopro', 29.6, -10); som('pop', 30.08, -3); som('sopro', 30.94, -9); [32, 32.32, 32.64].forEach((t, i) => som('pop', t, -8 + i)); som('notificacao', 33.74, -10); som('impacto', 34.85, -13); som('sopro', 34.95, -7); som('digitacao', 35.7, -17); som('erro', 36.8, -9);
som('sopro', 37.3, -10); som('impacto', 37.84, -9); som('sopro_longo', 38.8, -12); som('glitch', 39.38, -15); som('sopro', 40.42, -9); som('pop', 41.5, -8); som('sopro', 42.28, -10); som('pop', 43.44, -6); som('sopro', 44.55, -9); som('sopro', 45.76, -9); som('pop', 46.64, -7);
som('sopro', 47.74, -10); som('digitacao', 47.9, -16); som('subida', 51.2, -9); som('impacto', 51.22, -8); som('brilho', 51.3, -9); som('erro', 51.9, -12); som('enter', 52.72, 1); som('sucesso', 53.24, -6); som('sopro', 54.02, -10); som('glitch', 54.7, -14); som('sopro', 56.12, -9); som('pop', 56.7, -6);
som('sopro', 57.7, -9); [0, 1, 2, 3].forEach(i => som('impacto', 58.09 + i * .27, -19)); som('pulo', 59.75, -9); som('enter', 60.2, 1); som('erro', 60.26, -9); som('sopro_longo', 60.3, -13);
