#!/usr/bin/env node
/* Renderiza uma animacao de motion (cenas.js) em video, com desfoque de movimento e efeitos sonoros.

  motion.mjs <pasta> [--formato short|longo] [--ini 0] [--fim s]    grava motion.mp4 e sons.wav
                                                    (com --ini/--fim: trecho.mp4 e trecho.wav)
  motion.mjs <pasta> --quadros 0.5,1.2,3                            so uma folha com esses instantes (rapido)
  motion.mjs <pasta> --tira 2.4,3.2                                 todos os quadros do intervalo, para ver a fluidez

A pasta tem cenas.js, que define DURACAO e usa as funcoes de assets/motion/motor.js.
Se existir tempos.json (gerado por `montar.py <pasta> cortes`), fala(i) e tela() ja vem sincronizados. */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { baixar } from './icones.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), MOTION = path.join(AQUI, '../assets/motion');
const args = process.argv.slice(2), op = n => { const i = args.indexOf('--' + n); return i < 0 ? undefined : args[i + 1]; };
if (!args[0] || args[0].startsWith('-')) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].slice(23)); process.exit(); }
const PASTA = path.resolve(args[0]), FPS = 30, SUB = 4;
// Cada navegador usa ~400 MB; com pouca memoria livre, dois bastam.
// No Mac, freemem() ignora a memoria que o sistema libera sob demanda: vale o total.
const MAC = process.platform === 'darwin';
const NAVES = os.availableParallelism() >= 8 && (MAC ? os.totalmem() > 12e9 : os.freemem() > 2.2e9) ? 3 : 2;
const [W, H] = op('formato') === 'longo' ? [1920, 1080] : [1080, 1920];
const morre = m => { console.error('erro: ' + m); process.exit(1); };

function chromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const base = path.join(os.homedir(), MAC ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base).filter(d => d.startsWith('chromium_headless_shell')).sort().reverse() : []) {
    for (const s of MAC ? ['mac-arm64', 'mac-x64'] : ['linux64', 'linux-arm64']) { const p = path.join(base, d, `chrome-headless-shell-${s}/chrome-headless-shell`); if (fs.existsSync(p)) return p; }
  }
  if (MAC) for (const n of ['Google Chrome', 'Chromium']) { const p = `/Applications/${n}.app/Contents/MacOS/${n}`; if (fs.existsSync(p)) return p; }
  for (const c of ['chromium', 'google-chrome-stable']) { const r = spawnSync('which', [c]); if (!r.status) return r.stdout.toString().trim(); }
  morre('nenhum Chromium. Instale com: npx playwright install chromium-headless-shell');
}

// Sem GPU utilizavel (ou com MOTION_CPU=1) desenha na CPU: mesmo resultado, uns 50% mais lento.
let SEM_GPU = !!process.env.MOTION_CPU;
async function abre(html) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-'));
  const proc = spawn(chromium(), ['--headless', '--remote-debugging-port=0', '--hide-scrollbars', '--allow-file-access-from-files',
    '--force-color-profile=srgb', ...(SEM_GPU ? [] : ['--use-gl=angle', ...(MAC ? ['--use-angle=metal'] : ['--use-angle=vulkan', '--enable-features=Vulkan']), '--ignore-gpu-blocklist', '--enable-gpu-rasterization']), `--user-data-dir=${perfil}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.on('exit', () => no(Error('Chromium nao abriu: ' + s))); });
  const ws = new WebSocket(url); await new Promise(r => ws.onopen = r);
  let n = 0, sessao; const espera = new Map(), erros = [];
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id) { const p = espera.get(m.id); espera.delete(m.id); m.error ? p[1](Error(m.error.message)) : p[0](m.result); }
    else if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
  const cdp = (method, params = {}) => new Promise((ok, no) => { espera.set(++n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params, sessionId: sessao })); });
  const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  sessao = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: pathToFileURL(html).href });
  for (let i = 0; i < 200 && !erros.length && !(await js('window.PRONTO===true').catch(() => 0)); i++) await new Promise(r => setTimeout(r, 25));
  if (erros.length) { proc.kill(); throw Error('em cenas.js: ' + erros[0]); }
  return { js, foto: async t => { await js(`seek(${t})`); return Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 97, optimizeForSpeed: true })).data, 'base64'); },
    fecha: async () => { ws.close(); await new Promise(r => { proc.on('exit', r); proc.kill(); }); fs.rmSync(perfil, { recursive: true, force: true }); } };
}

const ff = a => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a]); if (r.status) morre('ffmpeg: ' + r.stderr); };
const tempos = fs.existsSync(path.join(PASTA, 'tempos.json')) ? JSON.parse(fs.readFileSync(path.join(PASTA, 'tempos.json'))) : null;
const tmp = fs.mkdtempSync(path.join(PASTA, '.motion-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130));

const cenas = fs.readFileSync(path.join(PASTA, 'cenas.js'), 'utf8');
if (tempos?.fonte && /\btela\(/.test(cenas)) {   // a gravacao vira quadros, ja na ordem dos cortes
  fs.mkdirSync(path.join(tmp, 'q'));
  ff(['-i', tempos.fonte, '-vf', `fps=${FPS},scale='min(iw,2560)':-2`, '-q:v', '3', path.join(tmp, 'q/%06d.jpg')]);
}
// Todo 'colecao:nome' dentro de icone()/icone3() e buscado uma vez e fica em <pasta>/icones.
const icones = {};
for (const m of cenas.matchAll(/['"`]((?:simple-icons|lucide|fa6-brands|devicon-plain|devicon|logos):[a-z0-9-]+)['"`]/g))
  icones[m[1]] ??= await baixar(PASTA, m[1]).catch(e => morre(e.message));
const usa3d = /\bmundo\(/.test(cenas), TRES = pathToFileURL(path.join(MOTION, 'three/')).href;
const html = path.join(tmp, 'index.html');
fs.writeFileSync(html, fs.readFileSync(path.join(MOTION, 'base.html'), 'utf8')
  .replaceAll('../fontes/', pathToFileURL(path.join(AQUI, '../assets/fontes/')).href)
  .replace('<div id="palco">', `<base href="${pathToFileURL(PASTA + '/').href}"><div id="palco">`)
  .replace('</body>', () => `<script>
const g=document.getElementById('grao');g.width=${W};g.height=${H};{const c=g.getContext('2d'),d=c.createImageData(${W},${H});let s=7;for(let i=0;i<d.data.length;i+=4){s=s*1103515245+12345&2147483647;d.data[i]=d.data[i+1]=d.data[i+2]=s>>16&255;d.data[i+3]=255}c.putImageData(d,0,0)}
window.TEMPOS=${JSON.stringify(tempos)};window.ICONES=${JSON.stringify(icones).replaceAll('</', '<\\/')};
window.QUADRO=t=>{const v=TEMPOS?.trechos?.find(v=>t>=v.t&&t<v.t+v.fim-v.ini)??TEMPOS?.trechos?.at(-1);return v?${JSON.stringify(pathToFileURL(path.join(tmp, 'q/')).href)}+String(Math.max(1,Math.floor((v.ini+Math.max(0,Math.min(t-v.t,v.fim-v.ini-1e-3)))*${FPS}+1e-3)+1)).padStart(6,'0')+'.jpg':null};
</script><script src="${pathToFileURL(path.join(MOTION, 'motor.js')).href}"></script>${/\b(boneco|mascote)\(/.test(cenas) ? `<script src="${pathToFileURL(path.join(MOTION, 'roblox.js')).href}"></script>` : ''}${/\bmascote\(/.test(cenas) ? `<script src="${pathToFileURL(path.join(MOTION, 'mascotes.js')).href}"></script><script src="${pathToFileURL(path.join(MOTION, 'pessoa.js')).href}"></script>` : ''}
${usa3d ? `<script type="importmap">{"imports":{"three":"${TRES}three.module.js"}}</script>` : ''}<script type="module">
${usa3d ? `import * as THREE from 'three'; import { RoundedBoxGeometry } from '${TRES}RoundedBoxGeometry.js'; import { SVGLoader } from '${TRES}SVGLoader.js'; Object.assign(window, { THREE, RoundedBoxGeometry, SVGLoader });` : ''}
// As fontes vem antes das cenas: texturas e medidas de texto dependem delas.
await Promise.all(['400 40px Geist', '800 40px Geist', '400 40px "JetBrains Mono"', '700 40px "JetBrains Mono"'].map(f => document.fonts.load(f)));
const s = document.createElement('script'); s.textContent = ${JSON.stringify(cenas + '\n').replaceAll('</', '<\\/')} + ';window.INFO={DURACAO,sons,rapidos};window.PRONTO=true'; document.body.append(s);
</script></body>`));


try {
  const a = await abre(html).catch(e => { if (SEM_GPU || !/Chromium nao abriu/.test(e.message)) throw e; SEM_GPU = true; return abre(html); }), info = await a.js('INFO');
  const folha = op('quadros')?.split(',').map(Number);
  const tira = op('tira')?.split(',').map(Number);
  if (folha || tira) {
    const ts = folha ?? Array.from({ length: Math.round((tira[1] - tira[0]) * FPS) }, (_, i) => tira[0] + i / FPS);
    for (const [i, t] of ts.entries()) fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), await a.foto(t));
    const cols = Math.min(ts.length, tira ? 8 : 5), larg = Math.round(1900 / cols), nome = path.join(PASTA, 'folha.png');
    ff(['-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${Math.min(larg, W)}:-2,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=4:color=red`, '-frames:v', '1', nome]);
    await a.fecha(); console.log(nome);
  } else {
    const soSom = args.includes('--so-som');   // refaz apenas os efeitos sonoros
    const q0 = Math.round((op('ini') ?? 0) * FPS), q1 = Math.round((op('fim') ?? info.DURACAO) * FPS), t0 = Date.now(), nome = op('ini') || op('fim') ? 'trecho' : 'motion', wav = nome === 'motion' ? 'sons.wav' : 'trecho.wav';
    // Blocos pequenos numa fila comum: os trechos rapidos custam 4x e desequilibrariam metades fixas.
    const blocos = []; for (let q = q0; q < q1 && !soSom; q += 15) blocos.push([q, Math.min(q + 15, q1)]);
    const naves = [a, ...await Promise.all(Array.from({ length: soSom ? 0 : (process.env.NAVES ?? NAVES) - 1 }, () => abre(html)))]; let prox = 0;
    await Promise.all(naves.map(async nav => {
      for (let b; (b = prox++) < blocos.length;) {
        const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS * SUB), '-i', '-', '-vf', `tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/${FPS}/TB,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+bicubic,format=yuv420p`,
          '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-threads', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', path.join(tmp, `b${String(b).padStart(4, '0')}.mp4`)], { stdio: ['pipe', 'ignore', 'inherit'] });
        const fim = new Promise((ok, no) => enc.on('exit', c => c ? no(Error('ffmpeg falhou')) : ok()));
        for (let q = blocos[b][0]; q < blocos[b][1]; q++) {
          const t = q / FPS, r = info.rapidos.some(([i, f]) => t > i - 1 / FPS && t < f); let img;
          for (let s = 0; s < SUB; s++) { if (!s || r) img = await nav.foto(t + s * .6 / SUB / FPS); if (!enc.stdin.write(img)) await new Promise(k => enc.stdin.once('drain', k)); }
        }
        enc.stdin.end(); await fim;
      }
    }));
    await Promise.all(naves.map(n => n.fecha()));
    fs.writeFileSync(path.join(tmp, 'l.txt'), blocos.map((_, i) => `file b${String(i).padStart(4, '0')}.mp4`).join('\n'));
    if (!soSom) ff(['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(PASTA, nome + '.mp4')]);
    fs.writeFileSync(path.join(tmp, 'sons.json'), JSON.stringify({ ini: q0 / FPS, dur: (q1 - q0) / FPS, sons: info.sons }));
    const r = spawnSync('python3', [path.join(AQUI, 'sons.py'), path.join(tmp, 'sons.json'), path.join(PASTA, wav)]); if (r.status) morre(r.stderr);
    if (fs.existsSync(path.join(PASTA, 'transcricao.json')) && fs.existsSync(path.join(PASTA, 'voz.wav'))) {   // com narracao, os efeitos baixam enquanto ela fala
      const cru = path.join(tmp, 'cru.wav'), est = 'aresample=48000,aformat=channel_layouts=stereo'; fs.copyFileSync(path.join(PASTA, wav), cru);
      const cortada = path.join(tmp, 'voz.wav');
      const tr = tempos?.trechos?.length ? tempos.trechos : [{ ini: 0, fim: 1e5 }];     // a voz como fica na timeline, ja com os cortes
      ff(['-i', path.join(PASTA, 'voz.wav'), '-filter_complex', tr.map((x, i) => `[0]atrim=${x.ini}:${x.fim},asetpts=PTS-STARTPTS[a${i}]`).join(';').replace(/^/, tr.length > 1 ? `[0]asplit=${tr.length}${tr.map((_, i) => `[i${i}]`).join('')};` : '').replace(/\[0\]atrim/g, (() => { let i = 0; return () => tr.length > 1 ? `[i${i++}]atrim` : '[0]atrim'; })()) + `;${tr.map((_, i) => `[a${i}]`).join('')}concat=n=${tr.length}:v=0:a=1,atrim=start=${q0 / FPS},asetpts=PTS-STARTPTS[o]`, '-map', '[o]', '-ac', '1', cortada]);
      ff(['-i', cru, '-i', cortada, '-filter_complex', `[0]${est}[s];[1]${est},apad[v];[s][v]sidechaincompress=threshold=0.03:ratio=2.3:attack=8:release=220,apad[o]`, '-map', '[o]', '-t', String((q1 - q0) / FPS), path.join(PASTA, wav)]);
    }
    console.log(`${soSom ? wav + ' refeito' : nome + '.mp4'} ${((q1 - q0) / FPS).toFixed(2)}s, ${info.sons.length} sons, renderizado em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} catch (e) { morre(e.message); }
process.exit(0);
