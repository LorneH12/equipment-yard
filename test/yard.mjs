// Headless checks for the Equipment Yard: load, select, walkthrough, open/explode/x-ray, drag-to-move with cables following,
// collisions, rotation, faults and protection, feeder off. Screenshots to shots/.
import { createRequire } from 'module';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'C:/Users/lorne/lemo-opuscar/node_modules/playwright-core');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const url = 'file:///' + root.split(path.sep).join('/') + '/yard.html';
const shot = (n) => root + '/shots/' + n + '.png';
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ channel: 'msedge', args }));
const errors = [], checks = [];
const check = (name, ok, extra) => { checks.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' (' + extra + ')' : '')); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForTimeout(2500);
const S = () => page.evaluate(() => yard.state());
const E = (fn, a) => page.evaluate(fn, a);
const raf = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
const settle = async (ms = 400) => { await E(() => yard.snap()); await page.waitForTimeout(ms); await raf(); await raf(); };

let s = await S();
check('page loads with four units', Object.keys(s.units).length === 4, Object.keys(s.units).join(','));
const n = await E(() => yard.cables.list.length);
check('cable network built (24 cables)', n === 24, n + ' cables');
check('everything energized except the two parked loops', s.live.length === 20 && !s.live.some((x) => x.startsWith('loop')), s.live.length + ' live');
await page.screenshot({ path: shot('01-overview') });

// Select + walkthrough on the three-phase transformer
await E(() => yard.select('tx3')); await settle(900);
s = await S();
check('selecting opens the panel at step 1', s.sel === 'tx3' && s.step === 0 && await page.isVisible('#panel'));
await E(() => yard.step(2)); await settle(900);
s = await S();
check('step 3 opens the doors and highlights the elbows', s.units.tx3.open > 0.99 && s.units.tx3.hl.includes('elbows'));
check('labels show for the open cabinet', s.labels.includes('Load-break elbows (A row)') && s.labels.includes('Bay-o-net fuses'), s.labels.length + ' labels');
const doorRot = await E(() => yard.units.tx3.byId.doorHV.g.rotation.y);
check('HV door swung open', doorRot < -1.8, doorRot.toFixed(2));
await page.screenshot({ path: shot('02-tx3-open') });
await E(() => yard.step(4)); await settle(900);
s = await S();
const tankOp = await E(() => yard.units.tx3.byId.tank.mats[0].opacity);
check('x-ray step turns the tank to glass and shows the core', s.units.tx3.xray && tankOp < 0.2 && s.labels.includes('Core (3-leg)'), 'opacity ' + tankOp);
await page.screenshot({ path: shot('03-tx3-xray') });
await E(() => yard.step(6)); await settle(1200);
const yoke = await E(() => yard.units.tx3.byId.yoke.g.position.y);
check('exploded view lifts the yoke', yoke > 1.7, yoke.toFixed(2));
await page.screenshot({ path: shot('04-tx3-exploded') });

// Part card
await E(() => yard.showCard('tx3', 'bayonets')); await page.waitForTimeout(200);
check('part card explains the bay-o-net fuse', (await page.textContent('#card-t')) === 'Bay-o-net fuses' && (await page.textContent('#card-d')).includes('sensing link'));

// Move with the mouse: drag the single-phase transformer, cables follow
await E(() => { yard.step(0); yard.select('tx1'); yard.step(0); yard.focus(0, 0.5, 2, 18, 0.4, 0.9); }); await settle(700);
const before = await E(() => [yard.units.tx1.root.position.x, yard.units.tx1.root.position.z]);
const scr = await E(() => { const v = yard.units.tx1.root.position.clone(); v.y = 0.6; v.project(yard.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; });
await page.mouse.move(scr[0], scr[1]); await page.mouse.down();
for (let i = 1; i <= 12; i++) await page.mouse.move(scr[0] - i * 12, scr[1] + i * 6);
await page.mouse.up(); await page.waitForTimeout(300);
const after = await E(() => [yard.units.tx1.root.position.x, yard.units.tx1.root.position.z]);
check('mouse drag moves the box (snapped to 0.25 m)', (after[0] !== before[0] || after[1] !== before[1]) && after.every((v) => Math.abs(v * 4 - Math.round(v * 4)) < 1e-6), before.join(',') + ' → ' + after.join(','));
await page.waitForTimeout(200);
const ends = await E(() => yard.cableEnds('w3-A'));
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
check('cable re-routes to the moved elbow', d(ends[1], ends[3]) < 0.02 && d(ends[0], ends[2]) < 0.02, 'gap ' + d(ends[1], ends[3]).toFixed(3) + ' m');
const blocked = await E(() => yard.move('tx1', 0, -5));
check('cannot drop a box on top of another', blocked === false);
const rot = await E(() => yard.rotate('ped'));
await settle(500); s = await S();
check('rotate 90°', rot && Math.abs(s.units.ped.rot - Math.PI / 2) < 1e-6);
await page.screenshot({ path: shot('05-moved') });

// Protection: secondary fault on the 1Ø transformer
await E(() => yard.act((m) => m.fault('tx1'))); await page.waitForTimeout(300); s = await S();
check('1Ø secondary fault melts its bay-o-net: 3 houses out, shop still on', !s.solve.tx1.sec && s.solve.housesLit === 0 && s.solve.shop.state === 'on' && s.solve.fuse.w3[0]);
await E(() => yard.act((m) => m.replace('tx1'))); s = await S();
check('replace fuse restores the houses', s.solve.housesLit === 3);
// Switchgear: open Way 2, fault Way 3
await E(() => { yard.select('swgr'); yard.step(4); }); await settle(400);
await E(() => yard.act((m) => m.setSwitch('w2', false))); await page.waitForTimeout(300); await settle(300);
await until(() => yard.units.swgr.blades.w2[0].rotation.x > 0.9, 5000);
s = await S();
const blade = await E(() => yard.units.swgr.blades.w2[0].rotation.x);
check('opening Way 2 drops the shop and swings the blades', s.solve.shop.state === 'off' && blade > 0.9 && !s.live.includes('w2-A'), 'blade ' + blade.toFixed(2));
await page.screenshot({ path: shot('06-swgr-way2-open') });
await E(() => yard.act((m) => m.fault('w3'))); await raf(); s = await S();
const ind = await E(() => yard.units.swgr.blown.w3[0].visible);
check('Way 3 cable fault: fuse indicator out, houses out, Way 4 still live', ind && s.solve.housesLit === 0 && s.live.includes('w4-A'));
await E(() => { yard.step(5); }); await settle(700);
await page.screenshot({ path: shot('07-swgr-fuses') });
await E(() => yard.act((m) => m.fault('w3'))); s = await S();
check('a fault on an already-dead lateral does nothing', s.solve.fuse.w3[0] === false && (await E(() => yard.model.log.at(-1).msg)).startsWith('Nothing happens'));
// Overload melts the 1Ø fuse after a while
await E(() => { yard.reset(); yard.model.load = 3; }); const t0 = Date.now(); await until(() => !yard.model.fuse.bay1[0]); const took = (Date.now() - t0) / 1000; s = await S();
check('overview frame rate', true, Math.round(s.fps) + ' fps swiftshader');
check('sustained overload melts the 1Ø bay-o-net', !s.solve.fuse.bay1[0], 'tx1 ' + Math.round(s.solve.tx1.pct * 100) + ' %, melted after ' + took.toFixed(1) + ' s');
await E(() => { yard.reset(); }); await page.waitForTimeout(300);
// Feeder off
await E(() => yard.act((m) => m.setFeeder(false))); await page.waitForTimeout(1000); s = await S();
check('feeder off: nothing live', s.live.length === 0 && s.solve.customersOut === 4, s.live.join(',') + ' out ' + s.solve.customersOut);
await E(() => yard.act((m) => m.setFeeder(true)));
// Pedestal + trace
await E(() => { yard.select('ped'); yard.step(2); yard.setTrace(true); }); await settle(900);
await page.screenshot({ path: shot('08-ped-trace') });
await E(() => { yard.select(null); yard.focus(-2, 0, 0, 26, 0.9, 1.1); }); await settle(700);
await page.screenshot({ path: shot('09-underground-trace') });
await E(() => { yard.select('swgr'); yard.step(6); }); await settle(1200);
await page.screenshot({ path: shot('10-swgr-exploded') });
await E(() => { yard.select('tx1'); yard.step(6); }); await settle(1200);
await page.screenshot({ path: shot('11-tx1-exploded') });
s = await S();
check('frame rate measured', s.fps > 0, Math.round(s.fps) + ' fps (swiftshader)');

// Night, views, tour
await E(() => { yard.select(null); yard.setTrace(false); yard.setNight(true); }); await page.waitForTimeout(2500);
const nt = await E(() => yard.night()); const bg = await E(() => yard.scene.background.getHex());
check('night mode darkens the sky', nt > 0.9 && bg < 0x303030, 'blend ' + nt.toFixed(2) + ' bg #' + bg.toString(16));
await E(() => yard.setView('top')); await settle(500);
await page.screenshot({ path: shot('12-night-top') });
await E(() => yard.setNight(false)); await page.waitForTimeout(1500);
await E(() => yard.setView('street')); await settle(300);
const ph = await E(() => yard.camera.position.y);
check('street view drops the camera low', ph < 4, 'camera y ' + ph.toFixed(1));
await page.click('#b-tour'); await until(() => !document.getElementById('cap').hidden, 10000);
let tr = await E(() => yard.tour());
check('Tour button starts the tour with a caption', tr && await page.isVisible('#cap'), await page.textContent('#cap'));
await until(() => yard.tour() && yard.tour().t > 16 && yard.state().units.swgr.open > 0.5, 60000); s = await S();
check('tour opens the switchgear', s.sel === 'swgr' && s.units.swgr.open > 0.5, 'sel ' + s.sel);
await page.mouse.click(800, 450); await page.waitForTimeout(300);
check('touching the scene stops the tour', !(await E(() => yard.tour())) && !(await page.isVisible('#cap')));
await E(() => yard.reset());

// Phone layout + touch pinch
await page.goto('about:blank');
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const mp = await ctx.newPage(); mp.on('pageerror', (e) => errors.push('mobile: ' + e.message));
await mp.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await mp.waitForFunction(() => window.yard, null, { timeout: 90000 }); await mp.waitForTimeout(2500);
await mp.screenshot({ path: shot('13-phone-overview') });
await mp.evaluate(() => { yard.select('tx3'); yard.step(4); yard.snap(); }); await mp.waitForTimeout(800);
await mp.screenshot({ path: shot('14-phone-tx3') });
const pb = await mp.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { top: r.top, h: r.height, w: r.width }; });
check('phone: panel is a bottom sheet', pb.w > 360 && pb.top > 844 * 0.4, JSON.stringify(pb));
await mp.evaluate(() => { yard.select(null); yard.snap(); });
const r0 = await mp.evaluate(() => yard.camera.position.length());
const cdp = await ctx.newCDPSession(mp);
const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
await tp('touchStart', [[150, 450], [240, 450]]);
for (let i = 1; i <= 8; i++) await tp('touchMove', [[150 - i * 12, 450], [240 + i * 12, 450]]);
await tp('touchEnd', []); await mp.waitForTimeout(1500);
const r1 = await mp.evaluate(() => yard.camera.position.length());
check('phone: pinch out zooms in', r1 < r0 * 0.85, r0.toFixed(1) + ' -> ' + r1.toFixed(1));
await mp.evaluate(() => { yard.startTour(); }); await mp.waitForTimeout(1000);
await mp.screenshot({ path: shot('15-phone-tour') });
await ctx.close();

check('no page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
console.log(checks.join('\n'));
console.log(checks.filter((c) => c.startsWith('PASS')).length + '/' + checks.length + ' PASS');
await browser.close();
