#!/usr/bin/env node
/* Icones e logos pelo Iconify, sem baixar nada a mao.

  icones.mjs buscar docker          nomes que existem (marcas primeiro)
  icones.mjs baixar <pasta> <nome>  guarda em <pasta>/icones (o motion.mjs ja faz isso sozinho)

Ordem de preferencia: simple-icons (logos de uma cor), lucide (interface, traco), depois o resto. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const API = 'https://api.iconify.design', COLECOES = ['simple-icons', 'lucide', 'fa6-brands', 'devicon-plain', 'devicon', 'logos'];
const pega = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); return r.status === 404 ? null : r.ok ? r : Promise.reject(Error(`Iconify respondeu ${r.status}`)); };

export async function buscar(q) {
  const r = await pega(`${API}/search?query=${encodeURIComponent(q)}&limit=64&prefixes=${COLECOES.join(',')}`), l = (await r?.json())?.icons ?? [];
  return l.sort((a, b) => COLECOES.indexOf(a.split(':')[0]) - COLECOES.indexOf(b.split(':')[0]));
}
export async function baixar(pasta, nome) {
  if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(nome)) throw Error(`icone invalido: ${nome} (use colecao:nome)`);
  const arq = path.join(pasta, 'icones', nome.replace(':', '--') + '.svg');
  if (!fs.existsSync(arq)) {
    const r = await pega(`${API}/${nome.replace(':', '/')}.svg`), svg = r && await r.text();
    if (!svg?.startsWith('<svg')) { const s = await buscar(nome.split(':')[1]); throw Error(`icone ${nome} nao existe. ${s.length ? 'Parecidos: ' + s.slice(0, 8).join(', ') : 'Nada parecido: desenhe com no() ou peca o arquivo.'}`); }
    if (/<script|\son\w+=|javascript:|<foreignObject/i.test(svg)) throw Error(`icone ${nome} traz codigo; recusado`);
    fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, svg);
  }
  return fs.readFileSync(arq, 'utf8');
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  try {
    if (cmd === 'buscar' && a) console.log((await buscar(a)).slice(0, 25).join('\n') || 'nada encontrado');
    else if (cmd === 'baixar' && b) { await baixar(path.resolve(a), b); console.log('ok'); }
    else console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].slice(23));
  } catch (e) { console.error('erro: ' + e.message); process.exit(1); }
}
