// Renders each pixel page frame by frame in headless Chrome and encodes lossless animated WebP into ../banner/.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'banner');
const tmp = path.join(here, '.frames');
const JOBS = [
  { page: 'hero.html', out: 'strip-hero.webp', fps: 24, secs: 9 },
  { page: 'snake.html', out: 'strip-snake.webp', fps: 24, secs: 20 },
  { page: 'contact.html?w=linkedin', out: 'strip-linkedin.webp', fps: 8, secs: 8 },
  { page: 'contact.html?w=discord', out: 'strip-discord.webp', fps: 8, secs: 8 },
  { page: 'about.html', out: 'strip-about.webp', fps: 12, secs: 8 },
  { page: 'project.html?i=-1', out: 'strip-projects.webp', fps: 8, secs: 8 },
  { page: 'project.html?i=0', out: 'strip-ovat.webp', fps: 12, secs: 8 },
  { page: 'project.html?i=1', out: 'strip-ovasearch.webp', fps: 12, secs: 8 },
  { page: 'project.html?i=2', out: 'strip-lisper.webp', fps: 12, secs: 8 },
  { page: 'merged.html', out: 'strip-merged.webp', fps: 8, secs: 8 },
  { page: 'tech.html', out: 'strip-tech.webp', fps: 12, secs: 8 },
  { page: 'badges.html', out: 'strip-badges.webp', fps: 4, secs: 4 },
];
const only = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(path.join(here, 'data.json'), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--no-sandbox', '--force-color-profile=srgb', '--allow-file-access-from-files'] });
fs.mkdirSync(outDir, { recursive: true });
for (const job of JOBS) {
  if (only.length && !only.some(o => job.page.startsWith(o))) continue;
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('pageerror', job.page, e.message); process.exitCode = 1; });
  await page.addInitScript(`window.DATA = ${JSON.stringify(data)};`);
  const [pg, qs] = job.page.split('?'); await page.goto(pathToFileURL(path.join(here, 'pages', pg)).href + (qs ? '?' + qs : ''));
  await page.waitForFunction('window.ready === true', null, { timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const n = job.fps * job.secs;
  for (let i = 0; i < n; i++) {
    const url = await page.evaluate(t => { window.renderAt(t); return document.getElementById('stage').toDataURL('image/png'); }, i / job.fps);
    fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  const files = fs.readdirSync(tmp).sort().map(f => path.join(tmp, f));
  execFileSync('img2webp', ['-loop', '0', '-lossless', '-d', String(Math.round(1000 / job.fps)), ...files, '-o', path.join(outDir, job.out)], { stdio: 'inherit' });
  console.log(job.out, (fs.statSync(path.join(outDir, job.out)).size / 1024).toFixed(0) + ' KB');
  await page.close();
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
