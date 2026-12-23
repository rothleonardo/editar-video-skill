// Teste do modo 3D: "o bug gigante". Seis planos em ~10 s.
const DURACAO = 10.2, C = [2, 3.7, 5.2, 6.7, 8.4];
cena('escuro', 0, DURACAO, {}, () => {
  mundo(W, H, { luz: .8 }, ({ cena3, camera, sol }) => {
    const ceu = ceu3(cena3), luz = luzRoxa(cena3, sol); placaMae(cena3);
    const leo = boneco(LEO), bug = inseto(); cena3.add(leo, bug);
    const ROXO = 0xb04dff, VERDE = 0x86ff3d, pedra = mat4(0x4a3a66, { roughness: 1 });
    const fx = [
      anel(cena3, ROXO, [0, 0, 0], .55, { raio: 620 }), estouro(cena3, 70, ROXO, [0, 10, 0], .55, { forca: 620, tam: 18, dura: .9 }),
      estouro(cena3, 60, 1, [0, 0, -850], 2.15, { forca: 900, tam: 90, dura: 1.3, g: 1500, mat: pedra }), estouro(cena3, 60, VERDE, [0, 60, -850], 2.2, { forca: 850, tam: 22, dura: 1.2 }), anel(cena3, VERDE, [0, 0, -850], 2.2, { raio: 1000, dura: .8 }),
      estouro(cena3, 40, 2, [-230, 0, 60], 4.45, { forca: 700, tam: 60, dura: .8, g: 1500, mat: pedra }), anel(cena3, VERDE, [-230, 0, 60], 4.45, { raio: 420 }),
      estouro(cena3, 170, VERDE, [0, 320, -800], 7.62, { forca: 1500, tam: 40, dura: 1.2, g: 700 }), estouro(cena3, 90, ROXO, [0, 320, -800], 7.62, { forca: 1700, tam: 30, dura: 1.1, g: 300 }), anel(cena3, ROXO, [0, 20, -800], 7.62, { raio: 1500, dura: .7 }),
      // poeira de luz no ar, em todos os planos
      cubos(cena3, 90, 0xe9b3ff, (o, i, r, t) => { o.position.set((r[0] - .5) * 2200, 40 + (r[1] * 1000 + t * 45 * (.4 + r[2])) % 1000, (r[3] - .6) * 2400); o.rotation.set(t + r[4] * 6, t * .7, 0); o.scale.setScalar(4 + r[5] * 7); }),
      // restos do bug caindo como confete no fim
      cubos(cena3, 90, 0x9dff5c, (o, i, r, t) => { if (t < C[4]) return; o.position.set((r[0] - .5) * 900, 900 - (r[1] * 900 + (t - C[4]) * 260) % 900, (r[2] - .6) * 800); o.rotation.set(t * 3 * r[3] + r[0] * 6, t * 4 * r[4], 0); o.scale.set(9 + r[5] * 9, 9 + r[5] * 9, 3); }),
      // energia puxada para a mao antes do disparo
      cubos(cena3, 60, 0xd58aff, (o, i, r, t) => { if (t < 6.72 || t > 7.2) return; const k = (r[0] + (t - 6.7) * 2.2) % 1, a = r[1] * 6.28, b = r[2] * 3.14, d = 260 * (1 - k); o.position.set(22 + Math.cos(a) * Math.sin(b) * d, 205 + Math.cos(b) * d, -125 + Math.sin(a) * Math.sin(b) * d); o.scale.setScalar(12 * k + 2); }),
    ];
    const portal = new THREE.Group(); for (const [q, w] of [[230, 14], [290, 7]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(q, w, 10, 60), neon(ROXO)); a.rotation.x = Math.PI / 2; portal.add(a); } const hp = halo(ROXO, 1100, .8); hp.position.z = -260; portal.add(hp); portal.position.set(0, 1050, 0); cena3.add(portal);
    const feixe = raio(cena3, ROXO), orbe = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, .14), neon(0xd58aff)), ho = halo(ROXO, 1, 1), hb = halo(ROXO, 1, 1); cena3.add(orbe, ho, hb); const pl = new THREE.PointLight(ROXO, 0, 1400); cena3.add(pl);
    // teclado de luz do plano 4
    const tec = new THREE.Group(); cena3.add(tec); const teclas = []; for (let l = 0; l < 3; l++) for (let c = 0; c < 9; c++) { const k = bloco(19, 5, 17, 2, neon(l === 1 && c > 6 ? 0x35d6ff : 0xa34dff), (c - 4) * 23 + l * 4, 0, l * 21); k.castShadow = k.receiveShadow = false; tec.add(k); teclas.push(k); } const ht = halo(ROXO, 430, .5); ht.position.set(0, -10, 20); tec.add(ht); tec.position.set(0, 150, 142); tec.rotation.x = .25;
    const pisca = t => [1.62, 5.5, 9.35].some(b => t > b && t < b + .12);

    return t => {
      ceu.tempo(t); fx.forEach(f => f(t)); const dia = faixa(t, 8.4, 9.1) * .92; ceu.dia(dia); luz.dia(dia);
      portal.visible = t < C[0];  portal.scale.setScalar(1 - faixa(t, .9, 1.4, 'entra')); tec.visible = t >= C[2] && t < C[3]; orbe.visible = ho.visible = false; hb.visible = false; pl.intensity = 0; feixe([0, 0, 0], [0, 0, 1], 0, t);
      bug.visible = t >= C[0] && t < C[4]; bug.scale.setScalar(1.3); bug.desmonta(0); bug.position.set(0, 0, -850); bug.rotation.set(0, 0, 0); bug.partes.corpo.rotation.set(0, 0, 0); bug.partes.corpo.position.y = 300; bug.partes.cab.rotation.set(0, 0, 0);
      leo.position.set(0, 0, 0); leo.rotation.y = 0;

      if (t < C[0]) {                                   // 1. cai do portal
        const k = lim(t / .55), y = 960 * (1 - k * k * .75 - k * .25), lev = faixa(t, .8, 1.25);
        const cai = { corpo: [-.15, 0, 0], bracoD: [-2.6 + Math.sin(t * 26) * .18, 0, -.35], bracoE: [-2.5 - Math.sin(t * 26) * .18, 0, .35], pernaD: [.35, 0, 0], pernaE: [-.45, 0, 0] };
        pose(leo, t < .55 ? cai : misturaPose(AGACHA, { ...respira(t), cabeca: [-.1 * faixa(t, 1.3, 1.6), Math.sin((t - 1.25) * 3) * .28 * faixa(t, 1.3, 1.5), 0] }, lev)); if (t < .55) leo.position.y = y; else noChao(leo);
        leo.rotation.y = -.12; leo.rosto(pisca(t) ? 'pisca' : t < .6 ? 'surpreso' : t < 1.3 ? 'bravo' : 'neutro');
        const h = t < .55 ? 150 + y * .88 : mistura(150, 190, faixa(t, .6, 1.1)); filma(camera, [-150 + t * 60, 110, 900 - t * 90], [0, h, 0], 42); tremor(camera, t, .55, 26, .45); luz.siga(0, 0);
      } else if (t < C[1]) {                            // 2. o bug sai do chao
        const u = t - C[0], s = faixa(t, 2.12, 2.85, 'mola'); bug.position.y = -1000 * (1 - s); bug.position.x = 60; const ruge = faixa(t, 2.85, 3.05) * (1 - faixa(t, 3.5, 3.7)); bug.boca(.25 + ruge * (.9 + Math.sin(t * 60) * .12)); bug.partes.cab.rotation.set(-.2 * ruge, Math.sin(t * 38) * .05 * ruge, 0); bug.partes.corpo.rotation.x = -.12 * ruge; bug.anda(t * 5, .3);
        leo.position.set(-72, 0, 60 + faixa(t, 2.9, 3.4) * 60); leo.rotation.y = Math.PI; pose(leo, { ...respira(t * 2), bracoD: [-.25 - .5 * faixa(t, 2.2, 2.5), 0, -.3], bracoE: [-.2 - .4 * faixa(t, 2.2, 2.5), 0, .3], cabeca: [-.22 * faixa(t, 2.2, 2.7), 0, 0], pernaD: [.18, 0, 0], pernaE: [-.18, 0, 0] }); noChao(leo); leo.rosto('surpreso');
        filma(camera, [150 - u * 40, 120, 860 - u * 50], [20, 335 + u * 20, -500], 47); tremor(camera, t, 2.12, 20, .8); tremor(camera, t, 2.9, 15, .8); luz.siga(0, -400);
      } else if (t < C[2]) {                            // 3. fuga
        const u = t - C[1], z = -420 + u * 640, f = u * 17, sal = lim((t - 4.5) / .5), pulo = sal > 0 && sal < 1 ? Math.sin(sal * Math.PI) * 120 : 0; leo.position.z = z; leo.position.x = 60 + Math.sin(u * 3) * 25;
        pose(leo, misturaPose(corrida(f), { corpo: [.35, 0, 0], bracoD: [-2.4, 0, -.4], bracoE: [-2.2, 0, .4], pernaD: [.9, 0, 0], pernaE: [-.8, 0, 0], cabeca: [-.2, 0, 0] }, pulo / 120)); noChao(leo, pulo + Math.abs(Math.cos(f)) * 14); leo.rosto('surpreso');
        bug.position.set(-70, Math.abs(Math.sin(u * 14)) * 16, z - 1060 + u * 40); bug.anda(u * 19); bug.boca(.4 + Math.sin(u * 22) * .4); bug.partes.corpo.rotation.set(.08, Math.sin(u * 9) * .07, Math.sin(u * 14) * .03);
        filma(camera, [-90 + u * 110, 90, z + 700 - u * 40], [20, 300, z - 200], 50); camera.position.y += Math.sin(u * 34) * 5; tremor(camera, t, 4.45, 30, .5); luz.siga(0, z - 200);
      } else if (t < C[3]) {                            // 4. o comando
        const u = t - C[2], e = t > 6.42, tq = n => Math.max(0, Math.sin(t * 27 + n)) * .16; pose(leo, { corpo: [.05, 0, 0], cabeca: [.1 - .16 * faixa(t, 6.4, 6.6), Math.sin(u * 2) * .05, 0], bracoD: [-1.12 + (e ? 0 : tq(0)), .42, 0], bracoE: [-1.12 + (e ? -.35 + faixa(t, 6.42, 6.5) * .5 : tq(3)), -.42, 0] });
        leo.rosto(pisca(t) ? 'pisca' : t > 6.35 ? 'confiante' : 'bravo'); teclas.forEach((k, i) => { k.position.y = -4 * Math.max(0, Math.sin(t * 24 + i * 2.4) - .7) * 3; k.scale.y = e ? 2 : 1; });
        pl.position.set(0, 190, 210); pl.intensity = 50000 + Math.sin(t * 40) * 9000 + (e ? 90000 : 0);
        bug.position.set(120, 0, -1150 + u * 170); bug.anda(t * 10); bug.boca(.5);
        filma(camera, [90 - u * 55, 285, 640 - u * 60], [0, 268, 0], 43); tremor(camera, t, 6.42, 9, .25); luz.siga(0, 0);
      } else if (t < C[4]) {                            // 5. o disparo
        const u = t - C[3], fogo = faixa(t, 7.12, 7.2) * (1 - faixa(t, 7.66, 7.8)), carga = faixa(t, 6.7, 7.1), mao = [22, 208, -128], ex = t - 7.62; leo.rotation.y = Math.PI + .0; const rec = fogo * .12;
        // de costas para a camera, o braco D fica na direita da tela
        pose(leo, { corpo: [-.08 - rec, 0, 0], bracoD: [-1.5 - Math.sin(t * 90) * .03 * fogo, 0, 0], bracoE: [.45, 0, .3], pernaD: [.42, 0, 0], pernaE: [-.32, 0, 0] }); noChao(leo); leo.position.x = -62; leo.position.z = fogo * 14;
        orbe.visible = ho.visible = ex < .2; orbe.position.set(...mao); orbe.scale.setScalar(12 + carga * 40 + fogo * 14); orbe.rotation.set(t * 9, t * 7, 0); ho.position.set(...mao); ho.scale.setScalar(160 + carga * 380 + fogo * 330); pl.position.set(22, 230, -170); pl.intensity = carga * 160000 + fogo * 400000;
        const alvo = [50, 370, -480]; feixe(mao, alvo, fogo * (1 + faixa(t, 7.4, 7.62) * .7), t); hb.visible = fogo > 0; hb.position.set(...alvo); hb.scale.setScalar(900 * fogo + 700 * faixa(t, 7.4, 7.62));
        bug.position.set(60 + fogo * Math.sin(t * 95) * 14, 0, -800 - fogo * 40); bug.anda(t * 12, 1 - fogo * .5); bug.boca(.4 + fogo * .8); bug.partes.corpo.rotation.x = -.16 * fogo; bug.partes.cab.rotation.x = -.25 * fogo; bug.desmonta(ex);
        filma(camera, [150 - u * 40, 130, 760 + u * 40], [20, 330, -480], 48); tremor(camera, t, 7.14, 14, .5); tremor(camera, t, 7.62, 42, .7); luz.siga(0, -350);
      } else {                                          // 6. vitoria
        const u = t - C[4], v = faixa(t, 8.65, 8.95, 'mola'); pose(leo, misturaPose(respira(t), { bracoD: [-2.95 + Math.sin(u * 5) * .06, 0, -.1], bracoE: [.1, 0, .22], cabeca: [-.1, .14, .05], corpo: [-.05, 0, 0], pernaD: [.1, 0, 0], pernaE: [-.1, 0, 0], sobe: Math.sin(u * 5) * 2 }, v)); noChao(leo, Math.sin(lim((t - 8.65) / .35) * Math.PI) * 46); leo.rotation.y = -.16;
        leo.rosto(pisca(t) ? 'pisca' : t < 9.4 ? 'feliz' : 'confiante'); filma(camera, [-90 + u * 70, 105, 900 - u * 70], [0, 262, 0], 40); luz.siga(0, 0);
      }
    };
  });
  legendaPalavra([[.12, 1.95, 'eu entrei no meu próprio computador'], [2.1, 3.62, 'e um bug gigante acordou'], [3.75, 5.12, 'corri o mais rápido que pude'], [5.28, 6.6, 'até lembrar do comando proibido'], [6.75, 7.15, 'um enter'], [7.2, 8.3, 'e ele virou pó'], [8.5, 9.95, 'o computador é meu de novo']]);
  placa('PROCESSO', 'BUG.EXE', 2.85, C[1], { cor: '#86ff3d' });
  const cmd = 'sudo kill -9 bug', term = placa('TERMINAL', ' ', 5.3, C[3], { codigo: true, largura: 690 }); passo(t => { const n = Math.floor(lim((t - 5.45) / .85) * cmd.length); term.valor.textContent = ('$ ' + cmd.slice(0, n) + (t * 4 % 1 < .6 ? '█' : ' ')).padEnd(cmd.length + 3); });
  placa('BUG', 'ELIMINADO', 8.75, DURACAO + 1, { cor: '#b765ff' });
  clarao(.55, .22, '#d9a6ff', .55); clarao(7.14, .18, '#e3b8ff', .5); clarao(7.62, .45, '#ffffff', .95);
});
rapido(.05, .75); rapido(2.12, 2.5); rapido(4.4, 5); rapido(7.1, 7.3); rapido(7.6, 8.1); rapido(8.6, 8.85);
som('sopro_longo', .3, 2); som('impacto', .55); som('pop', 2, -6); som('trovao', 2.15, -3); som('glitch', 2.95, 2); som('notificacao', 2.87, -5);
som('passos', 3.74, 3); som('sopro', 4.5); som('impacto', 4.45, -5); som('enter', 6.42, 4);
for (let i = 0; i < 9; i++) som('tecla', 5.45 + i * .094, 3); som('subida', 7.12, 3); som('sopro', 7.16, 3); som('glitch', 7.3); som('impacto', 7.62, 4); som('sopro', 8.62, -4); som('sucesso', 8.76, 1); som('brilho', 9.2);
