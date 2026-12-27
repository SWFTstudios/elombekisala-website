// Draws the still picture of every service world, and works out where the camera stands for each.
//   node src/icons/render.mjs <folder for PNGs> [slug ...]     needs Playwright, then:
//   python3 src/icons/pack.py <folder>                         needs Pillow; writes assets/services/*.webp
import { createServer } from 'node:http'; import { readFile, mkdir, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../../', import.meta.url).pathname, mt = { '.js': 'text/javascript', '.html': 'text/html' };
const [, , out, ...only] = process.argv; await mkdir(out, { recursive: true });
const sv = createServer(async (q, r) => { let u = q.url.split('?')[0]; if (u.endsWith('/')) u += 'index.html'; try { const d = await readFile(path.join(root, u)); r.writeHead(200, { 'content-type': mt[path.extname(u)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => sv.listen(0, k));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 960 } });
p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(`http://localhost:${sv.address().port}/src/icons/`); await p.waitForFunction(() => window.ready);
const all = await p.evaluate(() => window.ready), file = path.join(root, 'assets/js/dream/service-frames.js'), { FRAMES } = await import(file);
for (const s of only.length ? only : all) for (const m of ['dusk', 'dawn']) { const [png, f] = await p.evaluate(a => shoot(...a), [s, m, 1920, 1440]); FRAMES[s] = f; await writeFile(path.join(out, `${s}-${m}.png`), Buffer.from(png.split(',')[1], 'base64')); }
await writeFile(file, `// Written by src/icons/render.mjs: [look x, look y, distance] of the camera for each world.\nexport const FRAMES = ${JSON.stringify(FRAMES).replace(/\],/g, '],\n  ').replace('{', '{\n  ').replace(/}$/, '\n}')};\n`);
await b.close(); process.exit();
