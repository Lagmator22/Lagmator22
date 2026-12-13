// node preview.mjs <page.html> <out.png> t1,t2,...   (contact sheet for checking a page by eye)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [pg, out, ts] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(path.join(here, 'data.json'), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
page.on('pageerror', e => console.log('pageerror', e.message));
await page.addInitScript(`window.DATA = ${JSON.stringify(data)};`);
const [pf, qs] = pg.split('?'); await page.goto(pathToFileURL(path.join(here, 'pages', pf)).href + (qs ? '?' + qs : ''));
await page.waitForFunction('window.ready === true');
const files = [];
for (const [i, t] of ts.split(',').map(Number).entries()) {
  const url = await page.evaluate(t => { window.renderAt(t); return document.getElementById('stage').toDataURL('image/png'); }, t);
  const f = `/tmp/pv_${i}.png`; fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); files.push(f);
}
await browser.close();
if (files.length === 1) fs.copyFileSync(files[0], out); else execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex', `vstack=inputs=${files.length}`, out]);
