/* Personagens em blocos (modo 3D, estilo Roblox). Usar dentro de mundo(). Medidas em px; pes em y = 0, frente em z+.
   const p = boneco(LEO); cena3.add(p); p.partes.bracoD.rotation.x = -1; p.rosto('bravo') */
const azar = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const mat4 = (cor, o = {}) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: .62, metalness: 0, clearcoat: .12, clearcoatRoughness: .5, ...o });
const bloco = (w, h, d, r, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2, h / 2, d / 2)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
// Mecha: tubo que afina ate a ponta, seguindo os pontos.
function mecha(pts, r, m, chato = 1) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), N = 18, R = 9, g = new THREE.TubeGeometry(c, N, 1, R), a = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const k = i / N, s = r * (k < .4 ? .72 + .28 * Math.sin(k / .4 * Math.PI / 2) : Math.pow(Math.cos((k - .4) / .6 * Math.PI / 2), .75) + .03); c.getPointAt(k, q);
    for (let j = 0; j <= R; j++) { const n = i * (R + 1) + j; a.setXYZ(n, q.x + (a.getX(n) - q.x) * s, q.y + (a.getY(n) - q.y) * s * chato, q.z + (a.getZ(n) - q.z) * s); } }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
// Cabelo ondulado e volumoso: topo cheio, franja solta na testa, lateral curta.
function cabeloOndulado(W, H, D, cor) {
  const g = new THREE.Group(), m = mat4(cor, { roughness: .6, clearcoat: .16, clearcoatRoughness: .5 }), curto = mat4(cor, { roughness: .85 }), r = azar(11), topo = H / 2;
  g.add(bloco(W + 7, 48, D + 3, 13, m, 0, topo - 12, -3), bloco(W * .9, 20, D * .84, 10, m, 0, topo + 13, -3), bloco(W * .95, 24, 9, 4, curto, 0, 43, D / 2 + 1));
  g.add(bloco(W + 4, 46, D * .62, 9, curto, 0, topo - 40, -D * .19), bloco(W * .97, 60, 14, 7, curto, 0, topo - 44, -D / 2 + 4));
  const solta = (x, y, z, dx, dz, L, R, cai) => { const w = (r() - .5) * 24, sx = -dz, sz = dx;
    g.add(mecha([[x, y, z], [x + dx * L * .32 + sx * w, y + 6, z + dz * L * .32 + sz * w], [x + dx * L * .7 - sx * w * .7, y + 1 - cai * .3, z + dz * L * .7 - sz * w * .7], [x + dx * L + sx * w * .5, y - cai, z + dz * L + sz * w * .5]], R, m)); };
  for (const [n, raio, y] of [[8, 10, topo + 26], [15, 28, topo + 21], [22, 45, topo + 9]]) for (let i = 0; i < n; i++) {
    const a = (i + r() * .7) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); solta(c * raio, y, s * raio * .92 - 4, c * .92, s * .92, 27 + r() * 15, 7.4 + r() * 3.2, raio > 40 ? 15 + r() * 9 : 7 + r() * 6); }
  // franja: nasce no alto, projeta e cai em ondas ate perto da sobrancelha
  [-51, -43, -34, -26, -17, -8, 1, 10, 19, 28, 37, 45, 52].forEach((x, i) => { const o = i % 2 ? 1 : -1, fim = 4 + [29, 22, 27, 20, 28, 19, 25, 17, 24, 19, 27, 22, 30][i], z = D / 2;
    g.add(mecha([[x * .9, topo + 10, z - 16], [x + o * 3, topo + 8, z + 7], [x - o * 6, topo - 14, z + 11], [x + o * 4, fim + 6, z + 8], [x + o * 10, fim, z + 7]], 7.6 + (i % 3) * 1.3, m)); });
  for (const l of [-1, 1]) for (let i = 0; i < 4; i++) g.add(mecha([[l * (W / 2 - 6), topo + 8, 30 - i * 22], [l * (W / 2 + 7), topo + 2, 33 - i * 22], [l * (W / 2 + 6), topo - 16, 27 - i * 22], [l * (W / 2 + 3), topo - 28 - i % 2 * 5, 33 - i * 22]], 9.5, m));
  // nuca: mechas que descem em duas camadas e fecham sobre o corte curto
  for (const [y, n, L] of [[topo + 2, 9, 40], [topo - 14, 10, 38]]) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * (W - 6), w = (r() - .5) * 14, z = -D / 2;
    g.add(mecha([[x, y + 8, z + 6], [x + w * .6, y, z - 7], [x - w * .5, y - L * .5, z - 6], [x + w, y - L - r() * 9, z - 2]], 8 + r() * 2.5, m)); }
  return g;
}
const FACES = {   // abre: olhos 0..1.2, cai: palpebra, sob: [altura, inclinacao], boca
  neutro: { abre: .92, cai: .26, sob: [0, .06], boca: 'reta' }, confiante: { abre: .9, cai: .24, sob: [0, -.1], boca: 'canto', sobD: 5 },
  bravo: { abre: .86, cai: .2, sob: [-5, -.32], boca: 'brava' }, surpreso: { abre: 1.18, cai: 0, sob: [8, .12], boca: 'o' }, feliz: { abre: 1, cai: .06, sob: [4, .12], boca: 'riso' }, triste: { abre: .85, cai: .3, sob: [2, .36], boca: 'triste' }, pisca: { abre: 0, cai: 0, sob: [-1, .06], boca: 'reta' },
};
function pintaRosto(g, T, nome, f) {   // 1 unidade = 1% da largura; origem no centro, y para baixo
  const e = FACES[nome] ?? FACES.neutro; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, T, T); g.setTransform(T / 100, 0, 0, T / 100, T / 2, T / 2 + T * .015); g.lineCap = g.lineJoin = 'round';
  const el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  for (const l of [-1, 1]) {
    const x = l * 23, y = 3, h = 12.6 * e.abre;
    if (h > 1) {
      g.save(); g.beginPath(); g.ellipse(x, y, 10.4, h, 0, 0, 7); g.clip(); g.fillStyle = '#fbf7f2'; g.fillRect(x - 12, y - 14, 24, 28);
      el(x - l * .8, y + 1, 7.9, 10, '#24110a'); el(x - l * .8, y + 2.6, 6.2, 7.3, '#54290f'); el(x - l * .8, y + 5.4, 4.2, 3.6, '#8f5228'); el(x - l * .8, y + .8, 3.5, 4.6, '#100705');
      g.fillStyle = f.sombra; g.fillRect(x - 12, y - h - 1, 24, 2 * h * e.cai + 1); g.fillStyle = 'rgba(60,25,15,.28)'; g.fillRect(x - 12, y - h + 2 * h * e.cai, 24, 2.2);
      el(x - l * .8 - 2.7, y - 1.6, 2.3, 2.7, '#fff'); el(x - l * .8 + 2.8, y + 4.6, 1.2, 1.3, 'rgba(255,255,255,.8)'); g.restore();
      const yl = y - h + 2 * h * e.cai, m = Math.sqrt(Math.max(0, 1 - ((yl - y) / h) ** 2)) * 10.4; g.strokeStyle = '#170d0a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - m - (l < 0 ? 1.4 : 0), yl + (l < 0 ? 1 : .4)); g.quadraticCurveTo(x, yl - 2.2 * (1 - e.cai), x + m + (l > 0 ? 1.4 : 0), yl + (l > 0 ? 1 : .4)); g.stroke();
      if (!e.cai) { g.beginPath(); g.ellipse(x, y, 10.4, h, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    } else { g.strokeStyle = '#170d0a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 8, y + 1); g.quadraticCurveTo(x, y + 4.5, x + 8, y + 1); g.stroke(); }
    // sobrancelha grossa: cheia perto do nariz, afina para fora
    g.save(); g.translate(x + l * .5, -16.4 - e.sob[0] - (l > 0 ? e.sobD ?? 0 : 0)); g.rotate(l * e.sob[1]); g.scale(l, 1); g.fillStyle = f.pelo; g.beginPath(); g.moveTo(-13.5, 1.6); g.quadraticCurveTo(-13.8, -4, -10, -4.2); g.quadraticCurveTo(4, -6.8, 15, 2.2); g.quadraticCurveTo(4, .4, -11, 4.2); g.quadraticCurveTo(-13.4, 4.2, -13.5, 1.6); g.fill(); g.restore();
  }
  g.strokeStyle = f.sombra; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-3.8, 16.6); g.quadraticCurveTo(0, 19.4, 3.8, 16.6); g.stroke();   // nariz
  const by = 31, riso = e.boca === 'riso', o = e.boca === 'o';
  if (f.bigode) { g.fillStyle = f.pelo; for (const l of [-1, 1]) { g.save(); g.scale(l, 1); g.beginPath(); g.moveTo(.9, 23.4); g.quadraticCurveTo(8, 21.4, 16.4, riso ? 24.6 : 29.4); g.quadraticCurveTo(8.4, 26.6, .9, 26.8); g.closePath(); g.fill(); g.restore(); } }
  g.strokeStyle = '#7d3b33'; g.lineWidth = 2; g.beginPath();
  if (o) { el(0, by + 1.4, 3.6, 4.4, '#5a1f1d'); } else if (riso) { g.fillStyle = '#5a1f1d'; g.moveTo(-9.5, by - 1.6); g.quadraticCurveTo(0, by + 1, 9.5, by - 1.6); g.quadraticCurveTo(6, by + 6.4, 0, by + 6.4); g.quadraticCurveTo(-6, by + 6.4, -9.5, by - 1.6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-7.6, by - .7); g.quadraticCurveTo(0, by + 1.4, 7.6, by - .7); g.lineTo(6, by + 1.6); g.quadraticCurveTo(0, by + 3, -6, by + 1.6); g.fill(); }
  else { const c = { reta: [0, 0, 0], canto: [.8, 2.2, -2.6], brava: [1.4, -2.2, 1.4], triste: [2, -2.6, 2] }[e.boca]; g.moveTo(-7.4, by + c[0]); g.quadraticCurveTo(0, by + c[1], 7.4, by + c[2]); g.stroke(); g.strokeStyle = f.labio; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-4, by + 2.6 + c[1] / 2); g.quadraticCurveTo(0, by + 3.8 + c[1] / 2, 4, by + 2.6 + c[1] / 2); g.stroke(); }
  if (f.cavanhaque) { const cy = 41 + (riso || o ? 1.6 : 0); g.fillStyle = f.pelo; g.beginPath(); g.moveTo(-9, cy - 1.6); g.quadraticCurveTo(0, cy + .6, 9, cy - 1.6); g.quadraticCurveTo(8.4, cy + 4.6, 0, cy + 5.2); g.quadraticCurveTo(-8.4, cy + 4.6, -9, cy - 1.6); g.fill(); }
}
const LEO = { pele: 0xf0a77c, rosto: { pelo: '#1b1210', sombra: '#d08a62', labio: '#c4746a', bigode: true, cavanhaque: true }, cabelo: 0x17110f, roupa: 'ziper', calca: 0x25262b, tenis: 0xf0f0f0 };
function estampa(w, h, pinta) { const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * h / w); const g = c.getContext('2d'); g.scale(768 / w, 768 / w); g.translate(w / 2, h / 2); pinta(g); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })); p.receiveShadow = true; return p; }
function boneco(o) {
  const P = new THREE.Group(), G = (x, y, z = 0, pai = P) => { const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g); return g; };
  const pele = mat4(o.pele, { roughness: .55 }), pano = mat4(o.pano ?? 0x17171a, { roughness: .8, clearcoat: 0, sheen: .6, sheenRoughness: .5, sheenColor: new THREE.Color(0x55555f) }), pano2 = mat4(0x222227, { roughness: .85, clearcoat: 0 }), calca = mat4(o.calca, { roughness: .85, clearcoat: 0 }), prata = mat4(0xd0d0d6, { roughness: .3, metalness: .8 });
  const luz = neon(0xa94bff);
  const corpo = G(0, 104), tronco = G(0, 0, 0, corpo), pescoco = G(0, 112, 0, tronco), partes = { corpo, tronco, cabeca: pescoco };
  tronco.add(bloco(114, 112, 60, 9, pano, 0, 56, 0));
  // cabeca
  const W = 112, H = 104, Dp = 102, cab = G(0, 57, 0, pescoco); pescoco.add(bloco(42, 16, 38, 6, pele, 0, 3, 0));
  cab.add(bloco(W, H, Dp, 17, pele)); for (const l of [-1, 1]) cab.add(bloco(9, 25, 19, 4.5, pele, l * (W / 2 + 3), -6, -2));
  const T = 1024, cv = document.createElement('canvas'); cv.width = cv.height = T; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); face.position.set(0, 0, Dp / 2 + .4); face.receiveShadow = true; cab.add(face);
  let atual; P.rosto = n => { if (n !== atual) { atual = n; pintaRosto(cv.getContext('2d'), T, n, o.rosto); tx.needsUpdate = true; } return P; }; P.rosto(o.expressao ?? 'neutro');
  cab.add(cabeloOndulado(W, H, Dp, o.cabelo));
  // membros: o grupo gira no ombro e no quadril
  const curta = o.roupa === 'camiseta';
  for (const [n, l] of [['D', -1], ['E', 1]]) {
    const b = partes['braco' + n] = G(l * 83.5, 103, 0, tronco); b.rotation.z = l * .035;
    if (curta) b.add(bloco(53, 50, 57, 8, pano, 0, -17, 0), bloco(46, 78, 48, 9, pele, 0, -69, 0));
    else { b.add(bloco(53, 98, 57, 9, pano, 0, -41, 0), bloco(49, 12, 53, 5, pano2, 0, -90, 0), bloco(44, 20, 46, 8, pele, 0, -103, 0)); }
    if (o.roupa === 'moletom') { b.add(bloco(3, 58, 3, 1, luz, l * 10, -40, 28.4), bloco(20, 3, 3, 1, luz, l * 18, -70, 28.4), bloco(3, 3, 40, 1, luz, l * 26.4, -70, 8)); }
    const p = partes['perna' + n] = G(l * 29, 104, 0); p.add(bloco(55, 90, 57, 7, calca, 0, -43, 0));
    const pe = mat4(o.tenis, { roughness: .5 }); p.add(bloco(56, 17, 68, 7, pe, 0, -89, 5), bloco(58, 9, 72, 3, mat4(o.sola ?? 0xc9c9cf), 0, -99.5, 5), bloco(30, 4, 22, 2, mat4(0x9a9aa2), 0, -80.5, 24));
  }
  if (o.roupa === 'ziper') {
    // gola alta aberta em V, com ziper ate o peito
    for (const l of [-1, 1]) { const a = bloco(33, 24, 11, 5, pano, l * 24, 114, 26); a.rotation.set(-.12, l * .18, l * -.34); tronco.add(a, bloco(12, 24, 48, 5, pano, l * 36, 113, 0)); }
    tronco.add(bloco(76, 24, 11, 5, pano, 0, 114, -24), bloco(36, 13, 6, 3, mat4(0x0c0c0e), 0, 106, 27), bloco(3.4, 42, 3, 1.2, prata, 0, 80, 30.6), bloco(6.5, 11, 4, 2, prata, 0, 56, 32), bloco(116, 11, 62, 5, pano2, 0, 4, 0));
  } else if (o.roupa === 'camiseta') {
    const gola = new THREE.Mesh(new THREE.TorusGeometry(26, 4.5, 10, 40), pano2); gola.rotation.x = Math.PI / 2; gola.scale.y = .86; gola.position.y = 112; tronco.add(gola);
    const e = estampa(96, 50, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8364a'; g.font = '700 21px "JetBrains Mono"'; g.fillText('~/root', 5, 13);
      g.fillStyle = '#f4f4f4'; const p = ['.#####.', '#######', '#..#..#', '#..#..#', '###.###', '.#####.', '.#.#.#.']; p.forEach((l, y) => [...l].forEach((c, x) => c === '#' && g.fillRect(-39 + x * 3, -18 + y * 3, 3.1, 3.1))); }); e.position.set(0, 66, 30.4); tronco.add(e, bloco(115, 6, 61, 3, pano2, 0, 2, 0));
  } else if (o.roupa === 'moletom') {
    tronco.add(bloco(86, 34, 26, 13, pano, 0, 110, -30), bloco(20, 26, 44, 9, pano, -38, 112, -6), bloco(20, 26, 44, 9, pano, 38, 112, -6), bloco(60, 12, 12, 6, pano2, 0, 106, 24), bloco(70, 32, 7, 6, pano2, 0, 26, 30), bloco(116, 11, 62, 5, pano2, 0, 4, 0));
    for (const l of [-1, 1]) tronco.add(bloco(3.4, 30, 3.4, 1.6, mat4(0xf0f0f0), l * 14, 87, 32), bloco(5, 7, 5, 2, prata, l * 14, 71, 32));
    const e = estampa(60, 34, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b765ff'; g.font = '700 26px "JetBrains Mono"'; g.fillText('>_', 0, 0); }); e.material = new THREE.MeshBasicMaterial({ map: e.material.map, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); e.position.set(0, 56, 30.6); tronco.add(e);
  }
  P.partes = partes; return P;
}
// Luz propria sem passar pelo tom da camera: mantem a cor saturada em vez de estourar em branco.
function neon(cor) { return new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }); }
const chao3 = (cena3, op = .28) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShadowMaterial({ opacity: op })); c.rotation.x = -Math.PI / 2; c.receiveShadow = true; cena3.add(c); return c; };

/* ---- mundo ---- */
const mistura = (a, b, k) => a + (b - a) * lim(k), faixa = (t, a, b, c = 'suave') => CURVA[c](lim((t - a) / (b - a)));
// Ceu pintado com nuvens. ceu.dia(0..1) leva do por do sol roxo ao azul da vitoria.
function ceu3(cena3, { alto = 0x4320b5, meio = 0xd12c9c, baixo = 0xff9d6e, nuvem = 0xffb48f } = {}) {
  const v = c => { const k = new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace); return { value: new THREE.Vector3(k.r, k.g, k.b) }; };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: v(alto), b: v(meio), c: v(baixo), n: v(nuvem), a2: v(0x2f7bff), b2: v(0x7cc4ff), c2: v(0xe6f6ff), n2: v(0xffffff), d: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 a,b,c,n,a2,b2,c2,n2;uniform float d,t;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float r(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float o(vec2 q){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*r(q);q=q*2.03+7.1;k*=.5;}return s;}
    void main(){float y=p.y;vec3 A=mix(a,a2,d),B=mix(b,b2,d),C=mix(c,c2,d),N=mix(n,n2,d);vec3 k=mix(C,B,smoothstep(-.02,.2,y));k=mix(k,A,smoothstep(.16,.72,y));vec2 q=p.xz/(abs(y)+.22)*1.5+vec2(t*.02,0.);float w=smoothstep(.5,.78,o(q))*smoothstep(.0,.16,y);k=mix(k,N,w*.72);gl_FragColor=vec4(k,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 32), m); s.renderOrder = -10; cena3.add(s);
  return { dia: k => { m.uniforms.d.value = k; }, tempo: t => { m.uniforms.t.value = t; } };
}
let _halo; // clarao aditivo: faz o neon brilhar sem pos-processamento
function halo(cor, tam, forca = 1) {
  if (!_halo) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createRadialGradient(128, 128, 0, 128, 128, 128); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.42)'); d.addColorStop(.6, 'rgba(255,255,255,.09)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256); _halo = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _halo, color: cor, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: forca, toneMapped: false, fog: false })); s.scale.setScalar(tam); return s;
}
// Cubinhos instanciados: f(o, i, r, t) posiciona cada um; r = 6 numeros fixos de 0 a 1; escala 0 esconde.
function cubos(pai, n, cor, f, mat = neon(cor)) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n), z = azar(n * 31 + cor), R = Array.from({ length: n }, () => Array.from({ length: 6 }, z)), o = new THREE.Object3D(); m.frustumCulled = false; pai.add(m);
  return t => { for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(0); f(o, i, R[i], t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
}
// Estouro de cubos em (x,y,z) no instante t0.
const estouro = (pai, n, cor, [x, y, z], t0, { forca = 700, tam = 16, dura = 1, g = 900, chao = 0, mat } = {}) => cubos(pai, n, cor, (o, i, r, t) => { const k = t - t0; if (k < 0 || k > dura) return; const a = r[0] * 6.283, u = r[1] * 1.5 - .25, v = forca * (.35 + r[2] * .65);
  o.position.set(x + Math.cos(a) * v * k, Math.max(chao + 4, y + u * v * k - g * k * k / 2), z + Math.sin(a) * v * k); o.rotation.set(r[3] * 9 * k + r[0] * 3, r[4] * 9 * k, 0); o.scale.setScalar(tam * (.35 + r[5]) * (1 - (k / dura) ** 3)); }, mat);
// Anel de choque no chao.
function anel(pai, cor, [x, y, z], t0, { raio = 500, dura = .55, grosso = .16 } = {}) { const m = new THREE.Mesh(new THREE.RingGeometry(1 - grosso, 1, 64), new THREE.MeshBasicMaterial({ color: cor, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 3, z); pai.add(m); return t => { const k = (t - t0) / dura; m.visible = k > 0 && k < 1; m.scale.setScalar(raio * CURVA.sai(lim(k)) + .1); m.material.opacity = 1 - lim(k) ** 2; }; }
// Raio de energia entre dois pontos.
function raio(pai, cor) {
  const g = new THREE.Group(), cil = (r, c, op) => { const q = new THREE.CylinderGeometry(r, r, 1, 20, 1, true); q.rotateX(Math.PI / 2); q.translate(0, 0, .5); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: op, blending: op < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: op === 1, fog: false })); g.add(m); return m; };
  cil(17, 0xf6e6ff, 1); cil(31, cor, .75); cil(56, cor, .28); pai.add(g); const gira = cubos(g, 40, cor, (o, i, r, t) => { const a = r[0] * 6.28 + t * 13, q = 46 + r[1] * 34; o.position.set(Math.cos(a) * q, Math.sin(a) * q, (r[2] + t * 2.4) % 1); o.scale.set(9 + r[3] * 12, 9 + r[3] * 12, .02); o.rotation.z = a; });
  return (de, ate, forca, t) => { g.visible = forca > .01; if (!g.visible) return; g.position.set(...de); g.lookAt(...ate); const L = Math.hypot(...de.map((v, i) => ate[i] - v)), p = 1 + Math.sin(t * 70) * .1; g.scale.set(forca * p, forca * p, L); gira(t); };
}
// Dentro do computador: placas no chao, trilhas de luz e torres com LEDs ao redor.
function placaMae(cena3, { trilha = 0x9a4dff, trilha2 = 0x35d6ff } = {}) {
  const r = azar(5), o = new THREE.Object3D(), c = new THREE.Color(), L = 26, tam = 150, geo = new RoundedBoxGeometry(143, 16, 143, 2, 4), m = new THREE.InstancedMesh(geo, mat4(0xffffff, { roughness: .9, clearcoat: 0 }), L * L); let i = 0;
  for (let x = 0; x < L; x++) for (let z = 0; z < L; z++) { o.position.set((x - L / 2) * tam, -8 - r() * 4, (z - L / 2 - 3) * tam); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i++, c.setHSL(.755 + r() * .02, .3, .13 + r() * .06)); } m.receiveShadow = true; cena3.add(m);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), mat4(0x1a1030, { roughness: 1 })); base.rotation.x = -Math.PI / 2; base.position.y = -17; cena3.add(base);
  const T = [], tr = (x, z, w, d, k) => T.push([x, z, w, d, k]);
  for (let k = 0; k < 34; k++) { let x = Math.round((r() - .5) * 22) * tam - tam / 2, z = Math.round((r() - .5) * 22 - 3) * tam - tam / 2; const q = k % 3 ? 0 : 1; for (let s = 0; s < 3; s++) { const n = (1 + Math.floor(r() * 4)) * tam, l = r() < .5 ? -1 : 1; if (s % 2) { tr(x + l * n / 2, z, n + 7, 7, q); x += l * n; } else { tr(x, z + l * n / 2, 7, n + 7, q); z += l * n; } } }
  for (const q of [0, 1]) { const l = T.filter(e => e[4] === q), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), neon(q ? trilha2 : trilha), l.length); l.forEach(([x, z, w, d], j) => { o.position.set(x, -2, z); o.scale.set(w, 5, d); o.updateMatrix(); im.setMatrixAt(j, o.matrix); }); cena3.add(im); }
  const leds = [], N = 46; for (let k = 0; k < N; k++) { const a = k / N * 6.283 + r() * .06, R = 2050 + r() * 1500, h = 300 + r() ** 2 * 1150, w = 190 + r() * 190, t = bloco(w, h, w * .8, 10, mat4(c.setHSL(.75 + r() * .03, .26, .17 + r() * .1).getHex(), { roughness: .9, clearcoat: 0 }), Math.cos(a) * R, h / 2, Math.sin(a) * R - 450); t.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); t.castShadow = false; cena3.add(t); t.updateMatrixWorld();
    for (let y = 60; y < h - 40; y += 74) for (let x = -1; x < 2; x++) if (r() < .55) { const v = new THREE.Vector3(x * w * .28, y - h / 2, w * .4 + 2).applyMatrix4(t.matrixWorld); leds.push([v, t.rotation.y, w * .17, r()]); } }
  const cores = [trilha, trilha2, 0xff4da6]; cores.forEach((cor, q) => { const l = leds.filter(e => Math.floor(e[3] * 3) === q), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), neon(cor), l.length); l.forEach(([v, a, w], j) => { o.position.copy(v); o.rotation.set(0, a, 0); o.scale.set(w, 13, 4); o.updateMatrix(); im.setMatrixAt(j, o.matrix); }); o.rotation.set(0, 0, 0); cena3.add(im); });
}
// Luz do modo: sol laranja baixo, sombra roxa e contorno magenta. siga(x, z) leva a sombra junto; dia(k) clareia.
function luzRoxa(cena3, sol) {
  const hemi = new THREE.HemisphereLight(0x8a4cff, 0x4a1a8a, 1.1), rim = new THREE.DirectionalLight(0xc04dff, 4), cor = (o, a, b, k) => o.color.set(a).lerp(new THREE.Color(b), k); cena3.add(hemi, rim, rim.target, sol.target); cena3.fog = new THREE.Fog(0xd24a9c, 1300, 5200);
  return { siga: (x, z) => { sol.position.set(x - 700, 950, z + 800); sol.target.position.set(x, 0, z); rim.position.set(x + 700, 520, z - 700); rim.target.position.set(x, 100, z); }, dia: k => { cor(sol, 0xffa06a, 0xfff1d6, k); sol.intensity = 3 + k * .8; cor(hemi, 0x8a4cff, 0xa8d8ff, k); hemi.intensity = 1.1 + k * .6; rim.intensity = 4 - k * 1.5; cena3.fog.color.set(0xd24a9c).lerp(new THREE.Color(0xa9d8ff), k); } };
}

/* ---- atuacao ---- */
// pose(p, {bracoD:[x,y,z], ...}): zera o que nao for citado, entao cada quadro parte do repouso.
function pose(p, o = {}) { const R = { bracoD: [0, 0, -.035], bracoE: [0, 0, .035] }; for (const k of ['corpo', 'cabeca', 'bracoD', 'bracoE', 'pernaD', 'pernaE']) p.partes[k].rotation.set(...(o[k] ?? R[k] ?? [0, 0, 0])); p.partes.corpo.position.y = 104 + (o.sobe ?? 0); return p; }
const misturaPose = (a, b, k) => { const o = {}; for (const n of ['corpo', 'cabeca', 'bracoD', 'bracoE', 'pernaD', 'pernaE']) { const R = n === 'bracoD' ? [0, 0, -.035] : n === 'bracoE' ? [0, 0, .035] : [0, 0, 0], x = a[n] ?? R, y = b[n] ?? R; o[n] = x.map((v, i) => v + (y[i] - v) * k); } o.sobe = (a.sobe ?? 0) + ((b.sobe ?? 0) - (a.sobe ?? 0)) * k; return o; };
const respira = t => ({ bracoD: [Math.sin(t * 2.2) * .04, 0, -.05], bracoE: [-Math.sin(t * 2.2) * .04, 0, .05], sobe: Math.sin(t * 2.6) * 1.6 });
const corrida = (f, amp = 1) => ({ corpo: [.2 * amp, Math.sin(f) * .09, 0], cabeca: [-.12 * amp, 0, 0], pernaD: [Math.sin(f) * 1.02 * amp, 0, 0], pernaE: [-Math.sin(f) * 1.02 * amp, 0, 0], bracoD: [-Math.sin(f) * 1.25 * amp - .15, 0, -.12], bracoE: [Math.sin(f) * 1.25 * amp - .15, 0, .12] });
const AGACHA = { corpo: [.5, 0, 0], cabeca: [-.1, 0, 0], pernaD: [-1.15, 0, 0], pernaE: [.95, 0, 0], bracoD: [-.75, 0, -.25], bracoE: [.5, 0, .5] };
// Mantem o pe mais baixo no chao quando as pernas abrem.
const noChao = (p, y = 0) => { p.position.y = y - 104 * (1 - Math.cos(Math.min(Math.abs(p.partes.pernaD.rotation.x), Math.abs(p.partes.pernaE.rotation.x)))); };
const tremor = (camera, t, t0, forca, dura = .5) => { const k = t - t0; if (k < 0 || k > dura) return; const a = forca * (1 - k / dura) ** 2; camera.position.x += Math.sin(k * 83) * a; camera.position.y += Math.sin(k * 97 + 1) * a; camera.rotation.z += Math.sin(k * 71) * a * .0006; };
const filma = (camera, pos, alvo, fov = 36) => { camera.position.set(...pos); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.lookAt(...alvo); };

/* ---- inseto gigante: o "bug". Frente em z+, uns 620 de altura. ---- */
function inseto({ cor = 0x86ff3d, casco = 0x1d2b2a } = {}) {
  const P = new THREE.Group(), m = mat4(casco, { roughness: .45, clearcoat: .5 }), m2 = mat4(0x2f4540, { roughness: .6 }), osso = mat4(0xcfd8c4, { roughness: .6 }), luz = neon(cor), corpo = new THREE.Group(); corpo.position.y = 300; P.add(corpo);
  const barra = (a, b, e, mt) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), k = bloco(e, e, A.distanceTo(B) + e * .5, e * .18, mt); k.position.copy(A).add(B).multiplyScalar(.5); k.lookAt(B); return k; };
  corpo.add(bloco(330, 200, 640, 40, luz, 0, 10, -60));
  [[-300, 300, 190, 210], [-90, 420, 270, 215], [130, 390, 250, 205]].forEach(([z, w, h, d]) => { for (const l of [-1, 1]) { const c = bloco(w / 2 - 7, h, d - 12, 26, m, l * w / 4, 12, z); c.rotation.z = l * -.06; corpo.add(c, bloco(w / 4, 26, d * .55, 8, m2, l * w * .27, h / 2 + 20, z)); } corpo.add(bloco(34, 70, 70, 8, osso, 0, h / 2 + 30, z)); });
  const cab = new THREE.Group(); cab.position.set(0, -10, 260); corpo.add(cab); cab.add(bloco(290, 210, 200, 34, m, 0, 0, 90), bloco(250, 50, 60, 12, m2, 0, 96, 160));
  for (const l of [-1, 1]) { const s = bloco(82, 50, 26, 10, luz, l * 78, 34, 190); s.rotation.z = l * .34; cab.add(s, bloco(26, 22, 18, 5, luz, l * 30, -14, 193), bloco(22, 18, 18, 5, luz, l * 66, -30, 193)); const h = halo(cor, 330, .55); h.position.set(l * 78, 34, 220); cab.add(h); cab.add(barra([l * 70, 100, 100], [l * 150, 250, 190], 20, m2), barra([l * 150, 250, 190], [l * 215, 300, 330], 14, m2), bloco(30, 30, 30, 5, luz, l * 215, 300, 335)); }
  const mand = [-1, 1].map(l => { const g = new THREE.Group(); g.position.set(l * 100, -70, 170); g.add(barra([0, 0, 0], [l * 50, -30, 130], 50, m2), barra([l * 50, -30, 130], [l * -22, -50, 235], 36, osso), barra([l * 18, -46, 180], [l * -34, -60, 180], 18, osso)); cab.add(g); return g; });
  const pernas = []; for (const l of [-1, 1]) [230, 10, -220].forEach((z, i) => { const g = new THREE.Group(); g.position.set(l * 170, -30, z); const a = (i - 1) * -70; g.add(barra([0, 0, 0], [l * 230, 170, a], 62, m), barra([l * 230, 170, a], [l * 330, -262, a * 1.8], 46, m2), bloco(50, 26, 50, 8, luz, l * 230, 170, a), barra([l * 318, -190, a * 1.7], [l * 338, -268, a * 1.9], 28, osso)); corpo.add(g); pernas.push([g, l, i]); });
  const pecas = []; P.updateMatrixWorld(true); P.traverse(o => { if (o.isMesh || o.isSprite) pecas.push([o, o.position.clone(), o.rotation.clone(), o.scale.clone(), o.getWorldPosition(new THREE.Vector3())]); }); const z = azar(77), R = pecas.map(() => [z(), z(), z(), z()]);
  P.partes = { corpo, cab, mand, pernas };
  P.anda = (f, amp = 1) => pernas.forEach(([g, l, i]) => { const a = f + (i + (l > 0)) % 2 * Math.PI; g.rotation.set(0, Math.sin(a) * .34 * amp, l * Math.max(0, Math.cos(a)) * .3 * amp); });
  P.boca = k => mand.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * k * .55; });
  // desmonta(k): k segundos depois do estouro; 0 monta de volta
  P.desmonta = (k, forca = 900) => pecas.forEach(([o, p, r, s, w], i) => { o.position.copy(p); o.rotation.copy(r); o.scale.copy(s); if (k <= 0) return; if (o.isSprite) { o.scale.setScalar(.001); return; } const q = R[i], d = w.clone().sub(new THREE.Vector3(0, 230, 0)).normalize(), v = forca * (.5 + q[0] * .8); o.position.x += d.x * v * k + (q[1] - .5) * 300 * k; o.position.z += d.z * v * k + q[2] * 150 * k; o.position.y = Math.max(-w.y * .9 - (300 - 0) * 0 + p.y - w.y + 20, p.y + (d.y * .6 + .75) * v * k - 1000 * k * k); o.rotation.x += q[1] * 9 * k; o.rotation.y += q[2] * 9 * k; o.scale.multiplyScalar(Math.max(.001, 1 - (k / .75) ** 1.6)); });
  return P;
}

/* ---- texto por cima ---- */
// Legenda de uma palavra por vez. frases: [[ini, fim, 'texto'], ...]; com narracao, use fala() e uma frase por palavra.
function legendaPalavra(frases, { y = H * .665, tam = 104 } = {}) {
  for (const [a, b, s] of frases) { const ps = s.split(' '), peso = ps.map(p => p.length + 2.5), tot = peso.reduce((x, v) => x + v); let t = a;
    ps.forEach((p, i) => { const f = t + (b - a) * peso[i] / tot, n = no(`<span style="font:900 ${tam}px Geist;letter-spacing:-.035em;color:#fff;-webkit-text-stroke:${tam * .2}px #0a0712;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(10,7,18,.55))">${p}</span>`, { y, ini: t, fim: f }); n.dom.style.zIndex = 50; anima(n, { escala: [.72, 1] }, t, 4 * Q, 'mola'); t = f; }); }
}
// Placa escura com borda de luz no alto da tela. codigo: true usa JetBrains Mono.
function placa(titulo, valor, ini, fim, { cor = '#a94bff', y = 300, codigo, largura } = {}) {
  const n = no(`<div style="position:relative;background:rgba(12,10,22,.94);border:5px solid ${cor};border-radius:16px;padding:26px 54px 30px;text-align:center;box-shadow:0 0 46px ${cor}77${largura ? `;width:${largura}px;box-sizing:border-box` : ''}"><div style="font:700 38px Geist;letter-spacing:.02em;color:${cor};padding-bottom:14px;border-bottom:3px solid ${cor}66">${titulo}</div><div class="valor" style="font:${codigo ? '700 50px &quot;JetBrains Mono&quot;' : '800 62px Geist'};letter-spacing:-.02em;color:#fff;padding-top:16px;white-space:pre">${valor}</div>${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => `<i style="position:absolute;width:16px;height:16px;background:${cor};${a ? 'right' : 'left'}:-10px;${b ? 'bottom' : 'top'}:-10px"></i>`).join('')}</div>`, { y, ini, fim });
  n.dom.style.zIndex = 40; anima(n, { escala: [.6, 1], opacidade: [0, 1] }, ini, 7 * Q, 'mola'); anima(n, { opacidade: 0, escala: .9 }, fim - 4 * Q, 4 * Q, 'entra'); n.valor = n.dom.querySelector('.valor'); return n;
}
const clarao = (t0, dura = .3, cor = '#fff', pico = .9) => { const n = no('', { ini: t0, fim: t0 + dura, css: `width:${W}px;height:${H}px;background:${cor}` }); n.dom.style.zIndex = 30; anima(n, { opacidade: [pico, 0] }, t0, dura, 'sai'); return n; };
// Encaixa uma cena pronta numa narracao: pares [tempo da cena, tempo da fala]. cena(T) da o tempo antigo; fala(t) o novo.
function ritmo(pares) {
  const liga = (de, para) => x => { let i = 1; while (i < pares.length - 1 && x > pares[i][de]) i++; const a = pares[i - 1], b = pares[i]; return a[para] + (x - a[de]) * (b[para] - a[para]) / (b[de] - a[de]); };
  return { cena: liga(1, 0), fala: liga(0, 1) };
}
