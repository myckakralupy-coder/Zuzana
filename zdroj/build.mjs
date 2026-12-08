// Sestavení aplikace do dist/: Příručka (kb.json), JS balík (esbuild), styly, fonty, ikony, service worker.
// Konfigurace serveru z proměnných prostředí: ZD_SUPABASE_URL, ZD_SUPABASE_KEY (publishable/anon klíč je veřejný).
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildKB } from './tools/build-kb.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(ROOT, process.env.OUT || 'dist');
const rel = (...p) => path.join(ROOT, ...p);

const { kb, problems } = buildKB();
if (problems.length) { console.error('Chyby v obsahu Příručky:\n' + problems.join('\n')); process.exit(1); }

const version = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
fs.writeFileSync(rel('src/config.js'), `// Vygenerováno build.mjs – needitovat ručně.\nexport const CONFIG = ${JSON.stringify({
  supabaseUrl: process.env.ZD_SUPABASE_URL || '', supabaseKey: process.env.ZD_SUPABASE_KEY || '', version,
}, null, 2)};\n`);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'kb.json'), JSON.stringify(kb));

await esbuild.build({
  entryPoints: { app: rel('src/main.js') }, bundle: true, splitting: true, format: 'esm', outdir: OUT,
  chunkNames: 'chunks/[name]-[hash]', minify: true, target: ['es2020', 'safari15'], legalComments: 'none', logLevel: 'warning',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else if (f !== 'sw.template.js') fs.copyFileSync(s, d);
  }
};
copyDir(rel('public'), OUT);
for (const sub of ['latin', 'latin-ext']) for (const w of [400, 600, 700, 800]) {
  fs.copyFileSync(rel(`node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-${sub}-${w}-normal.woff2`), path.join(OUT, 'fonts', `pjs-${sub}-${w}.woff2`));
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// service worker se seznamem všech souborů
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } };
walk(OUT);
const list = files.map((p) => './' + path.relative(OUT, p).split(path.sep).join('/')).filter((u) => !u.endsWith('.nojekyll') && !u.endsWith('sw.js')).sort();
const h = crypto.createHash('sha256');
for (const f of files.sort()) h.update(fs.readFileSync(f));
const swVersion = version + '-' + h.digest('hex').slice(0, 8);
const sw = fs.readFileSync(rel('public/sw.template.js'), 'utf8').replace('__VERSION__', swVersion).replace('__PRECACHE__', JSON.stringify(['./', ...list]));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);

const size = files.reduce((a, f) => a + fs.statSync(f).size, 0);
console.log(`Hotovo: ${OUT} · ${list.length} souborů · ${Math.round(size / 1024)} kB · verze ${swVersion}`);
console.log(`Příručka: ${kb.entries.length} hesel, slovník ${kb.glossary.length}, kontakty ${kb.contacts.length}, akademie ${kb.akademie.reduce((a, m) => a + m.q.length, 0)} otázek`);
console.log(`Server: ${process.env.ZD_SUPABASE_URL ? 'připojen' : 'žádný (režim jen v zařízení)'}`);
