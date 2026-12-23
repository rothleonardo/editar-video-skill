// Motor de motion do canal. Tudo e funcao do tempo: `seek(t)` desenha qualquer instante, entao o
// render e deterministico e cada quadro sai identico. Tempos em segundos, medidas em px.
// As funcoes publicas estao documentadas em references/motion.md.
'use strict';
const W = innerWidth, H = innerHeight, Q = 1 / 30;
const PALCO = document.getElementById('palco');
const TOM = {
  escuro: { fundo: 'radial-gradient(circle at 50% 48%, #1b1b1b 0%, #131313 38%, #060606 100%)', tinta: '#f5f5f5', papel: '#0c0c0c' },
  claro: { fundo: 'radial-gradient(circle at 50% 48%, #ffffff 0%, #f6f6f6 45%, #e1e1e1 100%)', tinta: '#0c0c0c', papel: '#f5f5f5' },
};
const CURVA = {
  linear: k => k,
  sai: k => 1 - Math.pow(1 - k, 4),                                   // chega rapido e assenta
  entra: k => k * k * k,                                              // acelera para sumir
  vai: k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2,    // camera e barras
  suave: k => k * k * (3 - 2 * k),
  mola: k => { const c = 1.4; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, // passa e volta
};
const PADRAO = { x: 0, y: 0, z: 0, escala: 1, rx: 0, ry: 0, rz: 0, opacidade: 1, desfoque: 0 };
const nos = [], passos = [], sons = [], rapidos = [], telas = [];
let cenaAtual = null;

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const passo = f => (passos.push(f), f);          // f(t) roda em todo quadro
const som = (nome, t, db = 0, { fixo } = {}) => sons.push({ nome, t, db, fixo });
const rapido = (ini, fim) => rapidos.push([ini, fim]);   // trecho com desfoque de movimento

function no(html, { x = W / 2, y = H / 2, pai, css = '', ini, fim, ...props } = {}) {
  const d = document.createElement('div');
  d.className = 'no'; d.innerHTML = html;
  d.style.cssText += `;left:${x}px;top:${y}px;${css}`;
  (pai?.dom ?? pai ?? cenaAtual?.dom ?? PALCO).append(d);
  const n = { dom: d, base: { ...PADRAO, ...props }, faixas: {}, ini, fim, ox: x, oy: y, tom: pai?.tom ?? cenaAtual?.tom, display: d.style.display };
  nos.push(n);
  return n;
}

// anima(n, {y: [40, 0], opacidade: 1}, ini, dur, curva): um valor so parte de onde a faixa anterior parou
function anima(n, props, ini, dur, curva = 'sai') {
  for (const [p, v] of Object.entries(props)) {
    const f = n.faixas[p] ??= [];
    const de = Array.isArray(v) ? v[0] : f.length ? f.at(-1).ate : n.base[p];
    f.push({ ini, dur, de, ate: Array.isArray(v) ? v[1] : v, c: CURVA[curva] });
    f.sort((a, b) => a.ini - b.ini);
  }
  return n;
}
function valor(n, p, t) {
  const f = n.faixas[p];
  if (!f) return n.base[p];
  let a = null;
  for (const x of f) if (t >= x.ini) a = x;
  if (!a) return f[0].de;
  return a.de + (a.ate - a.de) * a.c(lim((t - a.ini) / a.dur));
}

// Balanco lento: nada fica 100% parado na tela.
function deriva(n, ini, fim, { ry = [-7, 7], rx = [3, -2], rz = [-1.2, 1.2], escala } = {}) {
  anima(n, { ry, rx, rz, ...(escala ? { escala } : {}) }, ini, fim - ini, 'linear');
  return n;
}
function some(n, t, { y = -70, desfoque = 16, dur = 9 * Q } = {}) {   // saida padrao
  const y0 = valor(n, 'y', t);
  anima(n, { y: [y0, y0 + y], desfoque: [0, desfoque], opacidade: [1, 0] }, t, dur, 'entra');
  n.fim = t + dur;
  return n;
}

// ---- cenas ------------------------------------------------------------------------------------
// entra: 'corte' | 'circulo' (nasce de x,y com raio r0) | 'painel' (diagonal) | 'desfoque'
function cena(tom, ini, fim, { entra = 'corte', x = W / 2, y = H / 2, r0 = 0, dur = .6 } = {}, monta) {
  const n = no('', { x: 0, y: 0, ini, fim, css: `width:${W}px;height:${H}px;transform-origin:50% 50%;background:${TOM[tom].fundo};color:${TOM[tom].tinta}` });
  n.dom.classList.add('cena'); n.tom = tom;
  if (entra === 'circulo') {
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 10;
    passo(t => { const k = CURVA.vai(lim((t - ini) / dur)); n.dom.style.clipPath = k < 1 ? `circle(${r0 + (R - r0) * k}px at ${x}px ${y}px)` : 'none'; });
    rapido(ini, ini + dur);
  } else if (entra === 'painel') {
    const inc = H * .16, fio = document.createElement('div');
    fio.className = 'fio'; PALCO.append(fio);
    passo(t => {
      const k = CURVA.vai(lim((t - ini) / dur)), b = -inc + (W + 2 * inc) * k, on = t >= ini && k < 1;
      n.dom.style.clipPath = on ? `polygon(0 0,${b + inc / 2}px 0,${b - inc / 2}px 100%,0 100%)` : 'none';
      fio.style.display = on ? '' : 'none';
      fio.style.clipPath = `polygon(${b + inc / 2}px 0,${b + inc / 2 + 26}px 0,${b - inc / 2 + 26}px 100%,${b - inc / 2}px 100%)`;
      n.fio = fio;
    });
    rapido(ini, ini + dur);
  } else if (entra === 'desfoque') anima(n, { opacidade: [0, 1], desfoque: [20, 0] }, ini, dur, 'sai');
  const antes = cenaAtual; cenaAtual = n; monta?.(n); cenaAtual = antes;
  if (n.dom.nextSibling?.className === 'fio') PALCO.append(n.dom.nextSibling);
  return n;
}

// ---- texto ------------------------------------------------------------------------------------
// modo: 'onda' (padrao) | 'estoura' (letras crescem) ; peso 400 para apoio, 800 para a palavra-chave
function texto(s, { ini = 0, fim, tam = 110, peso = 800, modo = 'onda', atraso = Q * 1.1, dur = 10 * Q, cor, mono = false, ...o } = {}) {
  const n = no('', { ini, ...o });
  n.dom.classList.add('texto'); if (mono) n.dom.classList.add('mono');
  n.dom.style.cssText += `;font-size:${tam}px;font-weight:${peso};${cor ? `color:${cor};` : ''}`;
  const letras = [];
  for (const [i, pal] of s.split(' ').entries()) {
    if (i) n.dom.append(' ');
    const w = document.createElement('span'); w.className = 'pal';
    for (const c of Array.from(pal)) { const l = document.createElement('span'); l.className = 'let'; l.textContent = c; w.append(l); letras.push(l); }
    n.dom.append(w);
  }
  n.letras = letras; n.tam = tam; n.texto = s;
  passo(t => {
    if (t < ini - Q || (n.pronto && t > n.pronto)) { if (n.pronto && !n.quieto) { letras.forEach(l => l.style.cssText = ''); n.quieto = true; } if (t >= ini - Q) return; }
    n.quieto = false;
    letras.forEach((l, i) => {
      const k = lim((t - ini - i * atraso) / dur), e = CURVA.sai(k);
      if (modo === 'estoura') { const m = CURVA.mola(k); l.style.transform = `translateY(${(1 - e) * .45}em) scale(${Math.max(m, 0)})`; l.style.opacity = k > 0 ? 1 : 0; return; }
      l.style.transform = `translateY(${(1 - e) * .72}em)`;
      l.style.opacity = lim(k * 2.2);
      l.style.filter = k < 1 ? `blur(${(1 - e) * tam * .045}px)` : '';
      l.style.clipPath = k < 1 ? `inset(-30% -20% ${(1 - e) * 62}% -20%)` : '';  // nasce de uma linha invisivel
    });
  });
  n.pronto = ini + letras.length * atraso + dur;
  if (fim !== undefined) some(n, fim);
  return n;
}
// Barra que varre a palavra e inverte a cor. So para a palavra que muda o sentido.
function destaque(n, ini, dur = 20 * Q) {
  const tom = TOM[n.tom ?? 'escuro'], c = document.createElement('div');
  c.className = 'marca'; c.textContent = n.texto; c.style.cssText = `background:${tom.tinta};color:${tom.papel}`;
  n.dom.append(c);
  passo(t => { const k = CURVA.vai(lim((t - ini) / dur)); c.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; });
  return n;
}
function risco(n, ini, { meio = false, dur = 14 * Q } = {}) {     // sublinhado ou riscado a mao
  const s = document.createElement('div'); s.className = 'risco' + (meio ? ' meio' : '');
  s.innerHTML = '<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M0 8 Q 50 -1 100 7 Q 50 4.5 0 8 Z"/></svg>';
  n.dom.append(s);
  passo(t => { const k = CURVA.vai(lim((t - ini) / dur)); s.style.clipPath = `inset(-200% ${(1 - k) * 100}% -200% -5%)`; });
  return n;
}
// Digitacao com cursor. tempos: segundos de cada tecla (opcional, para casar com a fala)
function digita(n, s, ini, { cps = 16, cursor = true, ate = Infinity } = {}) {
  const a = document.createElement('span'), b = document.createElement('i'); a.className = 'dig'; b.className = 'cursor';
  n.dom.append(a); if (cursor) n.dom.append(b);
  passo(t => { const q = Math.floor(lim((t - ini) * cps, 0, s.length)); a.textContent = s.slice(0, q);
    b.style.opacity = t > ate ? 0 : (q < s.length && t >= ini) || Math.floor(t * 2.2) % 2 === 0 ? 1 : 0; });
  return ini + s.length / cps;
}
function conta(n, de, ate, ini, dur) { passo(t => { n.dom.textContent = Math.round(de + (ate - de) * CURVA.vai(lim((t - ini) / dur))); }); return n; }

// ---- objetos ----------------------------------------------------------------------------------
function vidro(w, h, { r = 44, ...o } = {}) {       // cartao fino, translucido
  const n = no('', { ...o }); n.dom.classList.add('vidro', n.tom ?? 'escuro');
  n.dom.style.cssText += `;width:${w}px;height:${h}px;border-radius:${r}px`; Object.assign(n, { w, h, r });
  return n;
}
// Solido arredondado de verdade: fatias empilhadas em Z. `face` e o html da frente.
function solido(w, h, prof, { r = 56, face = '', tom = 'preto', ...o } = {}) {
  const n = no('', { ...o }); n.dom.classList.add('solido', tom);
  n.dom.style.cssText += `;width:${w}px;height:${h}px`; Object.assign(n, { w, h, r });
  n.corpo = document.createElement('div'); n.corpo.className = 'corpo'; n.dom.append(n.corpo);
  const q = Math.ceil(prof / 3);
  for (let i = 0; i <= q; i++) {
    const f = document.createElement('div'); f.className = 'fatia' + (i === q ? ' face' : '');
    f.style.cssText = `border-radius:${r}px;transform:translateZ(${i * prof / q - prof / 2}px)`;
    if (i === q) { f.innerHTML = face; n.face = f; } else f.style.filter = `brightness(${.55 + .5 * i / q})`;
    n.corpo.append(f);
  }
  return n;
}
// Reflexo que corre pela borda de um vidro ou solido (0 a 1 = volta completa).
function brilho(n, ini, fim, { de = .05, ate = .45, forca = 1 } = {}) {
  const g = document.createElement('div'); g.className = 'brilho'; (n.face ?? n.dom).append(g);
  passo(t => {
    const k = lim((t - ini) / (fim - ini)), on = t >= ini && t <= fim; g.style.display = on ? '' : 'none'; if (!on) return;
    const { w, h } = n, per = 2 * (w + h); let d = ((de + (ate - de) * CURVA.suave(k)) % 1) * per, x, y;
    if (d < w) [x, y] = [d, 0]; else if ((d -= w) < h) [x, y] = [w, d]; else if ((d -= h) < w) [x, y] = [w - d, h]; else [x, y] = [0, h - (d - w)];
    g.style.left = x + 'px'; g.style.top = y + 'px'; g.style.opacity = forca * Math.sin(Math.PI * k) ** .5;
  });
}
// ---- 3D (Three.js) ----------------------------------------------------------------------------
// mundo(w, h, {...}, (m) => (t) => {...}): cena 3D num canvas transparente. 1 unidade = 1 px no plano z=0,
// origem no centro, y para cima. `monta` devolve a funcao que posiciona tudo no tempo t.
function mundo(w, h, { fov = 26, luz = 1, ...o } = {}, monta) {
  const n = no('', { ...o }); n.dom.classList.add('mundo');
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(w, h); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = luz;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; n.dom.append(r.domElement);
  const cena3 = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, w / h, 10, 20000);
  camera.position.z = h / 2 / Math.tan(fov * Math.PI / 360);
  // Estudio: caixas de luz so em cinza, que viram os reflexos longos nas bordas.
  const est = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); est.background = new THREE.Color(.012, .012, .012);
  for (const [x, y, z, a, b, f] of [[0, 9, 2, 9, 2.2, 14], [-9, 2, 3, 1.2, 9, 9], [9, 0, 1, .7, 9, 12], [0, -8, 5, 8, 1, 1.5], [3, 4, 10, 4, .6, 7]]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); q.material.color.setScalar(f); q.position.set(x, y, z); q.lookAt(0, 0, 0); est.add(q);
  }
  cena3.environment = pm.fromScene(est, .03).texture;
  const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(-w * .5, h * .9, h * 1.1); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 9; sol.shadow.bias = -.0006; sol.shadow.normalBias = 2;
  Object.assign(sol.shadow.camera, { left: -w, right: w, top: h, bottom: -h, near: 1, far: h * 5 }); cena3.add(sol);
  const quadro = monta({ cena3, camera, sol, renderer: r, no: n });
  passo(t => { if (n.dom.style.display === 'none') return; quadro?.(t); r.render(cena3, camera); });
  return n;
}
const mat3 = (tom = 'preto', extra = {}) => new THREE.MeshPhysicalMaterial({
  preto: { color: 0x0b0b0b, roughness: .34, metalness: .1, clearcoat: .55, clearcoatRoughness: .28 },
  branco: { color: 0xe9e9e9, roughness: .42, metalness: 0, clearcoat: .3 },
  metal: { color: 0xd4d4d4, roughness: .36, metalness: .55, clearcoat: .6, clearcoatRoughness: .2 },
}[tom], extra) ;
const caixa3 = (w, h, d, raio, mat = mat3()) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 8, raio), mat); m.castShadow = m.receiveShadow = true; return m; };
// Texto ou desenho aplicado sobre uma face. pinta(ctx, tam) desenha em branco; a cor vem do material.
function rotulo3(tam, pinta, cor = 0xf5f5f5) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (typeof pinta === 'string') { g.font = '700 300px "JetBrains Mono"'; g.fillText(pinta, 256, 266); } else pinta(g, 512);
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.MeshBasicMaterial({ map: x, color: cor, transparent: true, depthWrite: false, toneMapped: false }));
}
// Tecla de teclado, com o topo mais estreito que a base. A frente (z+) e a face com a letra.
function tecla3(letra, tam = 250, tom = 'preto') {
  const g = new THREE.Group(), alt = tam * .52, c = caixa3(tam, tam, alt, tam * .13, mat3(tom)), p = c.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 - .2 * lim(p.getZ(i) / alt + .5); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  c.geometry.computeVertexNormals();
  const r = rotulo3(tam * .78, letra, tom === 'branco' ? 0x0c0c0c : 0xf5f5f5); r.position.z = alt / 2 + 1; g.add(c, r);
  return g;
}
const curva = (nome, t, ini, dur, de = 0, ate = 1) => de + (ate - de) * CURVA[nome](lim((t - ini) / dur));   // para usar dentro de mundo

// Icone do Iconify: icone('simple-icons:docker', {tam: 200, x, y, ini}). Os de traco (lucide) podem se
// desenhar: {desenha: segundos}. Logos coloridos saem em cinza; {cores: true} mantem as cores.
const svgDe = nome => window.ICONES?.[nome] ?? (() => { throw Error(`icone ${nome}: escreva o nome por extenso no codigo, como 'simple-icons:docker'`); })();
function icone(nome, { tam = 200, cor, desenha, cores, ini = 0, ...o } = {}) {
  const n = no(svgDe(nome), { ini, ...o }), s = n.dom.querySelector('svg'); n.dom.classList.add('icone');
  s.setAttribute('width', tam); s.setAttribute('height', tam); if (cor) n.dom.style.color = cor;
  if (!cores) s.style.filter = 'grayscale(1)';
  if (desenha) {
    const p = [...s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')]; p.forEach(e => e.setAttribute('pathLength', 1));
    passo(t => p.forEach((e, i) => { const k = CURVA.vai(lim((t - ini - i * desenha * .15) / desenha)); e.style.strokeDasharray = k < 1 ? '1 1' : ''; e.style.strokeDashoffset = 1 - k; e.style.opacity = k > 0 ? 1 : 0; }));
  }
  return n;
}
// O mesmo logo com volume, para usar dentro de mundo(). So logos de forma cheia (simple-icons, fa6-brands).
function icone3(nome, tam = 400, prof = 70, mat = mat3('metal')) {
  const d = new SVGLoader().parse(svgDe(nome).replaceAll('currentColor', '#fff')), g = new THREE.Group(), cheios = d.paths.filter(p => p.userData.style.fill !== 'none');
  if (!cheios.length) throw Error(`${nome} e feito de tracos e nao tem volume; use um logo de simple-icons`);
  const caixa = d.xml.viewBox.baseVal, e = tam / Math.max(caixa.width, caixa.height), ch = tam * .012;
  for (const p of cheios) for (const f of SVGLoader.createShapes(p)) {
    const geo = new THREE.ExtrudeGeometry(f, { depth: (prof - 2 * ch) / e, bevelEnabled: true, bevelSize: ch / e * .6, bevelOffset: -ch / e * .6, bevelThickness: ch / e, bevelSegments: 4, curveSegments: 20 });
    geo.translate(-caixa.x - caixa.width / 2, -caixa.y - caixa.height / 2, -(prof / 2 - ch) / e);
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  g.scale.set(e, -e, e);           // no SVG o y cresce para baixo
  const fora = new THREE.Group(); fora.add(g); return fora;
}
function ponteiro(o = {}) {
  return no('<svg width="92" height="92" viewBox="0 0 24 24"><path d="M4 2 L20 12.2 L12.9 13.6 L16.6 20.8 L13.6 22.3 L10 15 L4.9 19.6 Z" fill="#f5f5f5" stroke="#0c0c0c" stroke-width="1.1" stroke-linejoin="round"/></svg>', o);
}
// Gravacao de tela dentro de um cartao. foco: {x, y, escala} como no plano, com `enquadra` ao longo do tempo.
function tela(w, h, { foco = {}, ...o } = {}) {
  const n = vidro(w, h, o); n.dom.classList.add('tela');
  const i = new Image(), cam = { base: { x: .5, y: .5, escala: 1, ...foco }, faixas: {} }; n.dom.append(i);
  n.enquadra = (f, ini, dur = .55) => (anima(cam, f, ini, dur, 'vai'), rapido(ini, ini + dur), n);
  telas.push(async t => {
    if (n.dom.style.display === 'none') return;
    const url = window.QUADRO?.(t); if (url && i.src !== url) { i.src = url; await i.decode(); }
    const s = valor(cam, 'escala', t), iw = w * s, ih = iw * (i.naturalHeight || 9) / (i.naturalWidth || 16);
    const px = lim(w / 2 - valor(cam, 'x', t) * iw, w - iw, 0), py = ih <= h ? (h - ih) / 2 : lim(h / 2 - valor(cam, 'y', t) * ih, h - ih, 0);
    i.style.cssText = `width:${iw}px;height:${ih}px;left:${px}px;top:${py}px`;
  });
  return n;
}

// Instante, na timeline, em que a palavra i comeca (ou termina, com fala(i, 1)).
const fala = (i, fim = 0) => { const p = (window.TEMPOS?.palavras ?? []).find(p => p.i === i); if (!p) throw Error(`palavra ${i} foi cortada ou nao existe`); return fim ? p.fim : p.ini; };

window.seek = async t => {
  for (const n of nos) {
    const on = (n.ini === undefined || t >= n.ini - 1e-6) && (n.fim === undefined || t < n.fim - 1e-6);
    n.dom.style.display = on ? n.display : 'none';
    if (!on) continue;
    const v = p => valor(n, p, t), b = v('desfoque'), cen = n.dom.classList.contains('cena') ? '' : 'translate(-50%,-50%) ';
    const giro = `translateZ(${v('z')}px) rotateX(${v('rx')}deg) rotateY(${v('ry')}deg) rotateZ(${v('rz')}deg) scale3d(${v('escala')},${v('escala')},${v('escala')})`;
    n.dom.style.transform = `${cen}translate(${v('x')}px,${v('y')}px) ${n.corpo ? '' : giro}`;
    if (n.corpo) n.corpo.style.transform = giro;
    n.dom.style.opacity = v('opacidade'); n.dom.style.filter = b > .05 ? `blur(${b}px)` : '';
  }
  for (const f of passos) f(t);
  for (const f of telas) await f(t);
};
