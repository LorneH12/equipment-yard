// Headless checks for the VR front-end (src/vr.js). No headset here: the controller actions run through
// window.yardVR.sim (the same functions the controllers call), and a fake navigator.xr checks the Enter VR button.
// A real headset pass (Quest browser) is still needed for tracking, comfort and frame rate.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright-core');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const url = 'file:///' + root.split(path.sep).join('/') + '/yard.html';
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ channel: 'msedge', args }));
const errors = [], checks = [];
const check = (name, ok, extra) => checks.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' (' + extra + ')' : ''));

// 1. A browser with no VR support: the button stays hidden.
let page = await browser.newPage({ viewport: { width: 1400, height: 860 } });
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => { Object.defineProperty(navigator, 'xr', { value: undefined, configurable: true }); });
await page.goto(url); await page.waitForTimeout(1800);
check('no WebXR: Enter VR stays hidden', await page.evaluate(() => document.getElementById('b-vr').hidden === true));
await page.close();

// 2. A browser that reports immersive-vr: the button shows.
page = await browser.newPage({ viewport: { width: 1400, height: 860 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  Object.defineProperty(navigator, 'xr', { configurable: true, value: { isSessionSupported: async (m) => m === 'immersive-vr', requestSession: async () => { throw new Error('fake headset'); }, addEventListener() {} } });
});
await page.goto(url); await page.waitForTimeout(2200);
check('headset present: Enter VR shows in the bar', await page.evaluate(() => !document.getElementById('b-vr').hidden));

const E = (fn, a) => page.evaluate(fn, a);
const settle = async () => { await E(() => yard.snap()); await page.waitForTimeout(250); };
const pos = (id) => E((i) => { const p = yard.units[i].root.position; return [p.x, p.z]; }, id);

// 3. Trigger: point straight down at the 3Ø transformer from above.
let [x, z] = await pos('tx3');
let r = await E(([x, z]) => yardVR.sim.trigger([x, 8, z], [0, -1, 0]), [x, z]);
check('trigger on a box selects it', (await E(() => yard.state().sel)) === 'tx3', JSON.stringify(r));
r = await E(([x, z]) => yardVR.sim.trigger([x + 0.2, 8, z + 0.3], [0, -1, 0]), [x, z]);
const card = await E(() => yard.card());
check('second trigger opens a part card', !!card && card.title.length > 0, card && card.title);

// 4. Wrist panel: buttons and what they do.
const labels = await E(() => yardVR.sim.draw());
check('wrist panel has step, close and tool buttons', ['‹ Step', 'Step ›', 'Close', 'Open', 'X-ray', 'Explode'].every((l) => labels.includes(l)), labels.join(','));
await E(() => yardVR.sim.press('Open')); await settle();
check('panel Open opens the cabinet', (await E(() => yard.state().units.tx3.open)) > 0.99);
await E(() => yardVR.sim.press('Explode')); await settle();
check('panel Explode explodes it', (await E(() => yard.state().units.tx3.exp)) > 0.99);
const s0 = await E(() => yard.state().step);
await E(() => yardVR.sim.press('Step ›'));
  await E(([x, z]) => yardVR.sim.trigger([x + 0.2, 8, z + 0.3], [0, -1, 0]), await pos('tx3'));
check('panel Step › advances the walkthrough', (await E(() => yard.state().step)) === s0 + 1, s0 + ' -> ' + (s0 + 1));
fs.writeFileSync(root + '/shots/16-vr-panel.png', Buffer.from((await E(() => yardVR.sim.image())).split(',')[1], 'base64'));

// 5. Grip: grab the 1Ø transformer and slide it 2 m along x; cables follow.
await E(() => yardVR.sim.press('Close'));
[x, z] = await pos('tx1');
const g = await E(([x, z]) => yardVR.sim.grip([x, 6, z], [0, -1, 0]), [x, z]);
check('grip on a box grabs it', g === 'tx1', g);
const moved = await E(([x, z]) => yardVR.sim.drag([x - 2, 6, z], [0, -1, 0]), [x, z]);
await E(() => yardVR.sim.release()); await settle();
const [x2] = await pos('tx1');
check('dragging the ray slides the box (snapped)', moved && Math.abs(x2 - (x - 2)) < 0.26, x + ' -> ' + x2);
const blocked = await E(() => { const p = yard.units.tx3.root.position; yardVR.sim.grip([yard.units.tx1.root.position.x, 6, yard.units.tx1.root.position.z], [0, -1, 0]); const ok = yardVR.sim.drag([p.x, 6, p.z], [0, -1, 0]); yardVR.sim.release(); return ok; });
check('cannot drop a box on another in VR either', blocked === false);

// 6. Trigger at the sky clears the selection.
await E(() => yardVR.sim.trigger([0, 5, 0], [0, 1, 0])); await E(() => yardVR.sim.trigger([0, 5, 0], [0, 1, 0]));
check('trigger at nothing clears the selection', (await E(() => yard.state().sel)) === null);

// 7. Idle panel shows the yard-wide buttons.
const idle = await E(() => yardVR.sim.draw());
check('idle panel offers Night, Trace power, Reset', ['Night', 'Trace power', 'Reset yard'].every((l) => idle.includes(l)), idle.join(','));
await E(() => yardVR.sim.press('Night')); await page.waitForTimeout(1500);
check('panel Night switches to night', (await E(() => yard.night())) > 0.5);

check('render loop runs through setAnimationLoop', (await E(() => yard.state().fps)) > 0, (await E(() => yard.state().fps)).toFixed(0) + ' fps');
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(checks.join('\n'));
console.log(checks.filter((c) => c.startsWith('PASS')).length + '/' + checks.length + ' PASS');
await browser.close();
