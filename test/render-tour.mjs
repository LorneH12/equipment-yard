// Records the guided tour frame by frame (yard.html?rec&tour) into video/frames/, then ffmpeg makes video/yard-tour.mp4.
// Deterministic: the page only advances when we call yard.rec(dt), so slow software rendering doesn't matter.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'C:/Users/lorne/lemo-opuscar/node_modules/playwright-core');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const FPS = 25, SECONDS = +(process.env.SECONDS || 72), W = 1280, H = 720;
const out = path.join(root, 'video'), fr = path.join(out, 'frames');
fs.mkdirSync(fr, { recursive: true });
const start = +(process.env.START || 0);
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('file:///' + root.split(path.sep).join('/') + '/yard.html?rec&tour');
await page.waitForFunction(() => window.yard);
await page.evaluate(() => { yard.rec(0.001); });
await page.waitForTimeout(300);
const N = Math.round(SECONDS * FPS);
// fast-forward (without screenshots) when resuming
for (let i = 0; i < start; i++) await page.evaluate((dt) => yard.rec(dt), 1 / FPS);
for (let i = start; i < N; i++) {
  await page.evaluate((dt) => yard.rec(dt), 1 / FPS);
  await page.screenshot({ path: path.join(fr, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  if (i % 100 === 0) console.log('frame', i, '/', N, new Date().toLocaleTimeString());
}
await browser.close();
console.log('errors:', errors.length ? errors.slice(0, 3).join(' | ') : 'none');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(fr, '%05d.jpg'), '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'yard-tour-silent.mp4')]);
console.log('wrote video/yard-tour-silent.mp4');
