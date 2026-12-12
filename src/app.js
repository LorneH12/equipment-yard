/* Equipment Yard app: renderer, orbit camera, drag-to-move, selection, labels, walkthrough, live model. API: window.yard */
(function () {
  const T = THREE, Y = window.Y, $ = (id) => document.getElementById(id);
  const view = $('view');
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = T.SRGBColorSpace;
  view.appendChild(renderer.domElement);
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 300);
  const rig = new T.Group(); rig.add(camera); scene.add(rig);   // identity on desktop; moved by VR locomotion
  renderer.xr.enabled = true;
  const W = Y.buildWorld(scene, renderer);
  const model = new Y.Model();
  let S = model.solve();

  /* ---------- units ---------- */
  const units = { swgr: Y.buildSwgr(), tx3: Y.buildTx3(), tx1: Y.buildTx1(), ped: Y.buildPed() };
  const START = { swgr: [-6, -2, 0], tx3: [0, -5, 0], tx1: [-1.5, 2.5, 0], ped: [3.5, 4, 0] };
  const internal = { tx3: ['oil', 'core', 'yoke', 'lvCoils', 'hvCoils', 'leads', 'tap'], tx1: ['oil', 'coreL', 'coreR', 'lvCoil', 'hvCoil', 'leads'], swgr: [], ped: [] };
  for (const [id, u] of Object.entries(units)) {
    u.internal = new Set(internal[id]);
    u.root.position.set(START[id][0], 0, START[id][1]); u.root.rotation.y = START[id][2]; u.rotGoal = START[id][2];
    scene.add(u.root);
  }
  // Real-world examples (public photos, credited). The yard's boxes are generic; these show what the real thing looks like.
  const PHOTOS = {
    tx3: { src: 'photos/tx3-real.jpg', alt: 'A green two-door pad-mounted transformer on a concrete pad beside a lawn', cap: 'Real-world example: a pad-mount with two doors side by side, like the cabinet on this yard\'s three-phase unit.', author: 'Simon-says-elkay', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Pad-mounted_Transformer_Photo_2024.jpg' },
    tx1: { src: 'photos/tx1-real.jpg', alt: 'A small green single-phase minipad transformer with a clamshell hood on gravel', cap: 'Real-world example: a single-phase "minipad" with a one-piece clamshell hood.', author: 'Buidhe', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:PSE_minipad_transformer_in_Redondo_WA.jpg' },
    ped: { src: 'photos/tx-real-2.jpg', alt: 'A pad-mounted transformer in snow, with a small green dome-shaped utility access cover to its left', cap: 'Real-world example: a pad-mount transformer (right) beside a low green utility access cover over underground connections (left), the same family of low ground-level boxes as this pedestal.', author: 'Tessa Bury', lic: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Pad-mounted_electrical_transformer_and_utility_access_cover.jpg' },
  };
  const UNIT_SHORT = { swgr: 'Switchgear', tx3: '3Ø transformer', tx1: '1Ø transformer', ped: 'Pedestal' };

  /* ---------- cables ---------- */
  const cab = new Y.Cables(scene);
  const P = (u, n) => units[u].ports[n];
  const PH = ['A', 'B', 'C'];
  PH.forEach((ph, i) => {
    cab.add('src-' + ph, 'pri', W.markers.src.port, P('swgr', 'W1' + ph), i, `Feeder UN-21, phase ${ph}: substation → switchgear Way 1 (12.47 kV)`, ['src', 'swgr']).fn = () => S.feeder;
    cab.add('w2-' + ph, 'pri', P('swgr', 'W2' + ph), P('tx3', 'H' + (i + 1) + 'A'), i, `Way 2, phase ${ph} → 3Ø transformer H${i + 1}A (12.47 kV)`, ['swgr', 'tx3']).fn = () => S.tx3.pri[i];
    cab.add('loop3-' + ph, 'pri', P('tx3', 'H' + (i + 1) + 'B'), W.markers.loop3.port, i, `Loop cable, phase ${ph}: parked at H${i + 1}B (open point, dead)`, ['tx3', 'loop3']).fn = () => false;
    cab.add('w4-' + ph, 'pri', P('swgr', 'W4' + ph), W.markers.spare.port, i + 3, `Way 4, phase ${ph} → spare lateral (12.47 kV)`, ['swgr', 'spare']).fn = () => S.w4[i];
  });
  cab.add('w3-A', 'pri', P('swgr', 'W3A'), P('tx1', 'H1A'), 0, 'Way 3, phase A → 1Ø transformer H1A (7.2 kV to ground)', ['swgr', 'tx1']).fn = () => S.tx1.pri;
  cab.add('loop1', 'pri', P('tx1', 'H1B'), W.markers.loop1.port, 1, 'Loop cable parked at H1B (open point, dead)', ['tx1', 'loop1']).fn = () => false;
  [['X1', 0], ['X2', 1], ['X3', 2], ['X0', 3]].forEach(([x, i]) => {
    cab.add('tx3-' + x, 'sec', P('tx3', x), W.shop.port, i, `3Ø secondary ${x}${x === 'X0' ? ' (neutral)' : ''} → shop service (208Y/120 V)`, ['tx3', 'shop']).fn = () => (x === 'X0' ? S.tx3.sec.some(Boolean) : S.tx3.sec[i]);
  });
  [['X1', 'IN1', 0], ['X2', 'IN2', 1], ['X0', 'INN', 2]].forEach(([x, n, i]) => {
    cab.add('tx1-' + x, 'sec', P('tx1', x), P('ped', n), i, `1Ø secondary ${x}${x === 'X0' ? ' (neutral)' : ''} → pedestal block ${n === 'INN' ? 'N' : n.replace('IN', 'L')} (120/240 V)`, ['tx1', 'ped']).fn = () => S.tx1.sec;
  });
  W.houses.forEach((h, i) => { cab.add('svc-' + (i + 1), 'sec', P('ped', 'S' + (i + 1)), h.port, i, `Service cable → ${h.name} (120/240 V triplex)`, ['ped', h.id]).fn = () => S.tx1.sec; });

  const SRC = ['src-A', 'src-B', 'src-C'];
  const PATHS = {
    swgr: [...SRC, 'w2-A', 'w2-B', 'w2-C', 'w3-A', 'w4-A', 'w4-B', 'w4-C'],
    tx3: [...SRC, 'w2-A', 'w2-B', 'w2-C', 'tx3-X1', 'tx3-X2', 'tx3-X3', 'tx3-X0'],
    tx1: [...SRC, 'w3-A', 'tx1-X1', 'tx1-X2', 'tx1-X0'],
    ped: [...SRC, 'w3-A', 'tx1-X1', 'tx1-X2', 'tx1-X0', 'svc-1', 'svc-2', 'svc-3'],
    shop: [...SRC, 'w2-A', 'w2-B', 'w2-C', 'tx3-X1', 'tx3-X2', 'tx3-X3', 'tx3-X0'],
  };
  W.houses.forEach((h, i) => (PATHS[h.id] = [...SRC, 'w3-A', 'tx1-X1', 'tx1-X2', 'tx1-X0', 'svc-' + (i + 1)]));

  /* ---------- selection ring ---------- */
  const ring = new T.Mesh(new T.RingGeometry(1, 1.06, 64), new T.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.9, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.visible = false; ring.renderOrder = 5; scene.add(ring);

  /* ---------- camera / orbit ---------- */
  const HOME = [new T.Vector3(-1.5, 0.3, -1), 25, 0.45, 0.96];
  const cam = { tgt: HOME[0].clone(), r: HOME[1], th: HOME[2], ph: HOME[3] };
  const goal = { tgt: cam.tgt.clone(), r: cam.r, th: cam.th, ph: cam.ph };
  let viewOff = 0;
  function applyCam() {
    const s = Math.sin(cam.ph);
    camera.position.set(cam.tgt.x + cam.r * s * Math.sin(cam.th), cam.tgt.y + cam.r * Math.cos(cam.ph), cam.tgt.z + cam.r * s * Math.cos(cam.th));
    camera.lookAt(cam.tgt);
  }
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function focus(center, r, th, ph) {
    goal.tgt.copy(center); goal.r = r;
    if (th != null) goal.th = cam.th + wrap(th - cam.th);
    if (ph != null) goal.ph = ph;
  }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.clearViewOffset(); viewOff = -1; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  /* ---------- state ---------- */
  let sel = null, step = 0, showLabels = innerWidth > 760, under = true, trace = false, iso = false, hoverPart = null, cardPart = null, traceKey = null;
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function setNdc(e) { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  const visibleUp = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function pick(e, withCables = true) { setNdc(e); return pickHits(withCables); }
  function pickHits(withCables = true) {
    const objs = [...Object.values(units).filter((u) => u.root.visible).map((u) => u.root), ...W.houses.map((h) => h.g), W.shop.g];
    if (withCables) objs.push(cab.group);
    const hits = ray.intersectObjects(objs, true);
    for (const h of hits) {
      if (!visibleUp(h.object)) continue;
      const part = h.object.userData.part;
      if (part) {
        const u = part.unit;
        if (u.xray && part.shell) continue;
        if (part.door && u.openT > 0.6) continue;
        return { unit: u, part, point: h.point };
      }
      if (h.object.userData.cable) return { cable: h.object.userData.cable, point: h.point };
      for (let o = h.object; o; o = o.parent) {
        const hs = W.houses.find((x) => x.g === o); if (hs) return { house: hs, point: h.point };
        if (o === W.shop.g) return { shop: true, point: h.point };
      }
    }
    return null;
  }

  /* ---------- footprint / collisions ---------- */
  function rect(u, x, z, rot) {
    const q = Math.round(rot / (Math.PI / 2)) % 2 !== 0;
    const w = q ? u.size.d : u.size.w, d = q ? u.size.w : u.size.d;
    const cz = u.size.cz || 0, cx = Math.sin(rot) * cz, czr = Math.cos(rot) * cz;
    return { x0: x + cx - w / 2, x1: x + cx + w / 2, z0: z + czr - d / 2, z1: z + czr + d / 2 };
  }
  const STATIC = [{ x0: 6.3, x1: 13.7, z0: -0.6, z1: 14.6 }, { x0: -2.2, x1: 5.2, z0: 8.6, z1: 15.4 }, { x0: 2.8, x1: 13.2, z0: -12.2, z1: -5.8 }];
  function free(u, x, z, rot) {
    const a = rect(u, x, z, rot), m = 0.35;
    if (a.x0 < -17 || a.x1 > 17 || a.z0 < -15 || a.z1 > 14.5) return false;
    for (const o of Object.values(units)) {
      if (o === u) continue;
      const b = rect(o, o.root.position.x, o.root.position.z, o.rotGoal);
      if (a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m) return false;
    }
    for (const b of STATIC) if (a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0) return false;
    return true;
  }
  function moveUnit(u, x, z) {
    x = Math.round(x * 4) / 4; z = Math.round(z * 4) / 4;
    if (!free(u, x, z, u.rotGoal)) return false;
    u.root.position.x = x; u.root.position.z = z; return true;
  }
  function rotateUnit(u) {
    const r = u.rotGoal + Math.PI / 2;
    if (!free(u, u.root.position.x, u.root.position.z, r)) { toast('No room to turn it here. Move it to open ground first.', 'warn'); return false; }
    u.rotGoal = r; return true;
  }

  /* ---------- pointer ---------- */
  let ptr = null;
  const touches = new Map(); let pinch = null;
  const pinchInfo = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (tour) stopTour();
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) { if (ptr && ptr.drag) document.body.classList.remove('dragging'); ptr = null; pinch = pinchInfo(); return; }
      if (touches.size > 2) return;
    }
    canvas.setPointerCapture(e.pointerId); tip.hidden = true;
    const hit = e.button === 0 ? pick(e, false) : null;
    ptr = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, btn: e.button, hit, moved: false, drag: false };
    if (hit && hit.unit) {
      setNdc(e); const g = new T.Vector3(); ray.ray.intersectPlane(plane, g);
      ptr.off = hit.unit.root.position.clone().sub(g);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      touches.get(e.pointerId).x = e.clientX; touches.get(e.pointerId).y = e.clientY;
      if (pinch && touches.size === 2) {
        const p = pinchInfo();
        goal.r = Math.min(70, Math.max(1.6, goal.r * (pinch.d / Math.max(1, p.d))));
        const k = cam.r * 0.0016, right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0), fwd = new T.Vector3(-Math.sin(cam.th), 0, -Math.cos(cam.th));
        goal.tgt.addScaledVector(right, -(p.mx - pinch.mx) * k).addScaledVector(fwd, (p.my - pinch.my) * k);
        pinch = p; return;
      }
    }
    if (!ptr) { if (e.pointerType !== 'touch') hover(e); return; }
    const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly;
    ptr.lx = e.clientX; ptr.ly = e.clientY;
    if (!ptr.moved && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 5) { ptr.moved = true; if (ptr.hit && ptr.hit.unit && !iso) { ptr.drag = true; document.body.classList.add('dragging'); select(ptr.hit.unit.id, { keepCam: true }); } }
    if (!ptr.moved) return;
    if (ptr.drag) {
      setNdc(e); const g = new T.Vector3();
      if (ray.ray.intersectPlane(plane, g)) moveUnit(ptr.hit.unit, g.x + ptr.off.x, g.z + ptr.off.z);
    } else if (ptr.btn === 2 || e.shiftKey) {
      const k = cam.r * 0.0016, right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0), fwd = new T.Vector3(-Math.sin(cam.th), 0, -Math.cos(cam.th));
      goal.tgt.addScaledVector(right, -dx * k).addScaledVector(fwd, dy * k);
    } else {
      goal.th -= dx * 0.006; goal.ph = Math.min(1.5, Math.max(0.12, goal.ph - dy * 0.005));
    }
  });
  const endTouch = (e) => { if (e.pointerType === 'touch') { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; } };
  canvas.addEventListener('pointercancel', (e) => { endTouch(e); document.body.classList.remove('dragging'); ptr = null; });
  canvas.addEventListener('pointerup', (e) => {
    endTouch(e);
    if (!ptr) return;
    document.body.classList.remove('dragging');
    if (!ptr.moved && ptr.btn === 0) click(ptr.hit, e);
    ptr = null;
  });
  canvas.addEventListener('dblclick', (e) => { const h = pick(e, false); if (h && h.unit) { select(h.unit.id); focusUnit(h.unit); } });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); goal.r = Math.min(70, Math.max(1.6, goal.r * Math.exp(e.deltaY * 0.0012))); }, { passive: false });

  const tip = $('tip');
  let hoverT = 0;
  function hover(e) {
    const now = performance.now(); if (now - hoverT < 40) return; hoverT = now;
    const h = pick(e);
    let text = '';
    if (h && h.part) text = h.unit === sel ? h.part.name : `${h.unit.name}: ${h.part.name}`;
    else if (h && h.cable) text = h.cable.label + (h.cable.live ? '' : ' (dead)');
    else if (h && h.house) text = h.house.name;
    else if (h && h.shop) text = 'Shop (three-phase customer)';
    const np = h && h.part && h.unit === sel ? h.part : null;
    if (np !== hoverPart) { hoverPart = np; refreshHighlight(); }
    canvas.style.cursor = h && h.unit ? 'grab' : 'default';
    if (text) { tip.hidden = false; tip.textContent = text; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 12 + 'px'; } else tip.hidden = true;
  }
  canvas.addEventListener('pointerleave', () => (tip.hidden = true));

  function click(h) {
    if (!h) { if (cardPart) closeCard(); else select(null); return; }
    if (h.unit) {
      if (sel !== h.unit) { select(h.unit.id); return; }
      showCard(h.part);
    } else if (h.house) showInfo(h.house.name, 'House · 120/240 V service', `Fed from pedestal port ${h.house.id.slice(-1)}: one conductor from each of the L1, L2 and N blocks. ${S.tx1.sec ? `Drawing ${(S.load * Y.NUM.HOUSE_KW).toFixed(1)} kW now (about ${Math.round((S.load * Y.NUM.HOUSE_KW * 1000) / 0.95 / 240)} A per leg).` : 'No power: trace back to find out why.'}`, h.house.id);
    else if (h.shop) showInfo('Shop', 'Three-phase customer · 208Y/120 V', `Fed from the three-phase pad-mount: X1, X2 and X3 plus the X0 neutral. ${S.shop.state === 'on' ? `Drawing ${S.shop.kw.toFixed(0)} kW.` : S.shop.state === 'partial' ? 'SINGLE-PHASED: only ' + S.shop.phases + ' of 3 phases are live. Three-phase motors overheat this way, so their protection must trip them.' : 'No power.'}`, 'shop');
    else if (h.cable) showInfo(h.cable.label, h.cable.cls === 'pri' ? 'Primary cable · 12.47 kV class' : 'Secondary cable', h.cable.live ? 'Energized. Flow runs from source to load in the direction of the moving dashes.' : 'De-energized.', null);
  }

  /* ---------- UI: list ---------- */
  const list = $('list');
  const DESC = { swgr: '4-way, 12.47 kV', tx3: '150 kVA · 208Y/120 V', tx1: '50 kVA · 120/240 V', ped: '3 houses' };
  for (const id of ['swgr', 'tx3', 'tx1', 'ped']) {
    const b = document.createElement('button'); b.className = 'ucard'; b.dataset.id = id;
    b.innerHTML = `<b>${UNIT_SHORT[id]}</b><i class="st"></i><small>${DESC[id]}</small>`;
    b.onclick = () => { select(id); focusUnit(units[id]); };
    list.appendChild(b);
  }
  const leg = document.createElement('div'); leg.className = 'legend';
  leg.innerHTML = `<div><i style="background:var(--pri)"></i>Primary 12.47 kV (energized)</div><div><i style="background:var(--sec)"></i>Secondary 120–240 V (energized)</div><div><i style="background:#6b7177"></i>De-energized</div>`;
  list.appendChild(leg);

  /* ---------- UI: panel ---------- */
  const panel = $('panel');
  function select(id, o = {}) {
    const u = id ? units[id] : null;
    if (sel && sel !== u) { sel.highlight([]); }
    if (!u && iso) setIso(false);
    sel = u; cardPart = null; $('card').hidden = true;
    document.querySelectorAll('.ucard').forEach((b) => b.classList.toggle('sel', b.dataset.id === id));
    if (!u) { panel.hidden = true; ring.visible = false; traceKey = null; return; }
    traceKey = id;
    panel.hidden = false;
    $('p-kind').textContent = UNIT_SHORT[id];
    $('p-name').textContent = u.name; $('p-blurb').textContent = u.blurb;
    const ph = PHOTOS[id], fig = $('p-photo');
    fig.hidden = !ph;
    if (ph) { fig.querySelector('img').src = ph.src; fig.querySelector('img').alt = ph.alt; fig.querySelector('figcaption').innerHTML = `${ph.cap} Photo: <a href="${ph.page}" target="_blank" rel="noopener">${ph.author}</a>, ${ph.lic}, via Wikimedia Commons.`; }
    const parts = $('parts'); parts.innerHTML = '';
    for (const p of u.parts) { const b = document.createElement('button'); b.textContent = p.name; b.dataset.id = p.id; b.onclick = () => showCard(p, true); parts.appendChild(b); }
    const dots = $('step-dots'); dots.innerHTML = '';
    u.steps.forEach((_, i) => { const d = document.createElement('i'); d.onclick = () => goStep(i); dots.appendChild(d); });
    step = -1; showStep(0, false);
    buildActions(); updateReadouts(); syncTools();
    const s = Math.max(u.size.w, u.size.d) * 0.68; ring.geometry.dispose(); ring.geometry = new T.RingGeometry(s, s + 0.06, 64);
    ring.visible = true;
    if (!o.keepCam) focusUnit(u);
  }
  function syncTools() {
    if (!sel) return;
    document.querySelectorAll('.tools button').forEach((b) => {
      const k = b.dataset.k;
      b.classList.toggle('on', (k === 'open' && sel.openGoal > 0.5) || (k === 'xray' && sel.xray) || (k === 'iso' && iso));
    });
    $('exp').value = sel.expGoal; $('exp-v').textContent = Math.round(sel.expGoal * 100) + ' %';
  }
  function unitCentre(u, y = 0.6) { return new T.Vector3(u.root.position.x, y, u.root.position.z); }
  function focusUnit(u, opts = {}) {
    const back = opts.back ? Math.PI : 0;
    const tall = Math.min(1.75, Math.max(1, 0.95 / camera.aspect));
    const r = (Math.max(u.size.w, u.size.d) * (2.6 + u.expGoal * 1.7) + 1.2) * tall;
    focus(unitCentre(u, u.size.h * 0.5 + u.expGoal * 0.4), r, u.rotGoal + 0.55 + back, 1.05);
  }
  function showStep(i, cam = true) {
    const u = sel; if (!u) return;
    i = Math.max(0, Math.min(u.steps.length - 1, i)); step = i;
    const st = u.steps[i];
    u.openGoal = st.open || 0; u.expGoal = st.exp || 0; u.setXray(!!st.xray);
    $('step-n').textContent = `Step ${i + 1} of ${u.steps.length}`;
    $('step-t').textContent = st.t; $('step-x').textContent = st.x;
    [...$('step-dots').children].forEach((d, k) => d.classList.toggle('on', k === i));
    $('step-prev').disabled = i === 0; $('step-next').textContent = i === u.steps.length - 1 ? 'Start over' : 'Next ›';
    u.stepParts = st.parts || [];
    refreshHighlight(); syncTools();
    if (cam) focusUnit(u, { back: st.back });
  }
  const goStep = (i) => showStep(i);
  $('step-next').onclick = () => sel && showStep(step >= sel.steps.length - 1 ? 0 : step + 1);
  $('step-prev').onclick = () => sel && showStep(step - 1);
  $('p-close').onclick = () => select(null);
  $('exp').oninput = (e) => { if (!sel) return; sel.expGoal = +e.target.value; if (sel.expGoal > 0 && sel.openGoal < 1) sel.openGoal = 1; $('exp-v').textContent = Math.round(sel.expGoal * 100) + ' %'; syncTools(); };
  document.querySelectorAll('.tools button').forEach((b) => (b.onclick = () => tool(b.dataset.k)));
  function tool(k) {
    if (!sel) return;
    if (k === 'open') sel.openGoal = sel.openGoal > 0.5 ? 0 : 1, sel.openGoal === 0 && (sel.expGoal = 0);
    if (k === 'xray') sel.setXray(!sel.xray);
    if (k === 'iso') setIso(!iso);
    if (k === 'rot') rotateUnit(sel);
    if (k === 'focus') focusUnit(sel);
    if (k === 'exp') { sel.expGoal = sel.expGoal > 0.5 ? 0 : 1; if (sel.expGoal) sel.openGoal = 1; focusUnit(sel); }
    syncTools();
  }
  function setIso(on) {
    iso = on && !!sel;
    for (const u of Object.values(units)) u.root.visible = !iso || u === sel;
    W.props.visible = !iso;
    syncTools();
  }
  function refreshHighlight() {
    if (!sel) return;
    const ids = new Set(sel.stepParts || []);
    if (cardPart) ids.add(cardPart.id);
    if (hoverPart) ids.add(hoverPart.id);
    sel.highlight([...ids]);
    document.querySelectorAll('#parts button').forEach((b) => b.classList.toggle('on', ids.has(b.dataset.id)));
  }
  function showCard(p, fromList) {
    cardPart = p; const c = $('card'); c.hidden = false;
    $('card-u').textContent = UNIT_SHORT[p.unit.id]; $('card-t').textContent = p.name; $('card-d').textContent = p.desc;
    if (fromList && p.unit.internal.has(p.id) && !p.unit.xray && p.unit.expT < 0.3) p.unit.setXray(true), syncTools();
    if (fromList && p.door) p.unit.openGoal = 0;
    if (fromList && !p.door && !p.shell && p.unit.openGoal < 1 && p.id !== 'pad' && p.id !== 'base') p.unit.openGoal = 1;
    refreshHighlight();
  }
  function showInfo(title, sub, text, key) { cardPart = null; const c = $('card'); c.hidden = false; $('card-u').textContent = sub; $('card-t').textContent = title; $('card-d').textContent = text; if (key) { traceKey = key; } }
  function closeCard() { cardPart = null; $('card').hidden = true; traceKey = sel ? sel.id : null; refreshHighlight(); }
  $('card-x').onclick = closeCard;

  /* ---------- actions ---------- */
  function act(fn) { const msg = fn(); if (msg) toast(msg, model.log[model.log.length - 1].kind); S = model.solve(); buildActions(); updateReadouts(); }
  function buildActions() {
    const a = $('actions'); if (!sel) return; a.innerHTML = '';
    const B = (label, cls, fn) => { const b = document.createElement('button'); b.textContent = label; b.className = cls || ''; b.onclick = () => act(fn); a.appendChild(b); };
    const f = model.fuse; const w = document.createElement('div'); a.appendChild(w);
    const id = sel.id;
    if (id === 'swgr') {
      B(model.sw.w1 ? 'Open Way 1 (source)' : 'Close Way 1 (source)', model.sw.w1 ? 'bad' : 'ok', () => model.setSwitch('w1', !model.sw.w1));
      B(model.sw.w2 ? 'Open Way 2 (to 3Ø)' : 'Close Way 2 (to 3Ø)', model.sw.w2 ? 'bad' : 'ok', () => model.setSwitch('w2', !model.sw.w2));
      B('Cable fault on Way 3', 'bad', () => model.fault('w3'));
      B('Cable fault on Way 4', 'bad', () => model.fault('w4'));
      if (f.w3.some((x) => !x)) B('Replace Way 3 fuses', 'ok', () => model.replace('w3'));
      if (f.w4.some((x) => !x)) B('Replace Way 4 fuses', 'ok', () => model.replace('w4'));
    } else if (id === 'tx3' || id === 'tx1') {
      B('Fault on secondary', 'bad', () => model.fault(id));
      if ((id === 'tx3' ? f.bay3 : f.bay1).some((x) => !x)) B('Replace bay-o-net fuse', 'ok', () => model.replace(id));
    } else if (id === 'ped') {
      W.houses.forEach((h) => { const b = document.createElement('button'); b.textContent = 'Trace ' + h.name; b.onclick = () => { traceKey = h.id; setTrace(true); }; a.appendChild(b); });
    }
    const tb = document.createElement('button'); tb.textContent = trace ? 'Stop tracing' : 'Trace power to here'; tb.onclick = () => { traceKey = sel.id; setTrace(!trace); buildActions(); }; a.appendChild(tb);
  }
  const fmt = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  const rowV = (label, on, v) => `<span>${label}</span><b class="${on ? 'live' : 'dead'}">${on ? v : '0 V'}</b>`;
  function meter(pct) { const c = pct > 1.6 ? 'var(--bad)' : pct > 1 ? 'var(--warn)' : 'var(--ok)'; return `<div class="meter"><i style="width:${Math.min(100, pct * 62.5)}%;background:${c}"></i></div>`; }
  function updateReadouts() {
    document.querySelectorAll('.ucard').forEach((c) => { c.querySelector('.st').className = 'st ' + unitState(c.dataset.id); });
    if (!sel) return; const r = $('readouts'); const s = S; let h = '';
    const fs = (arr) => arr.map((x, i) => `<b class="${x ? 'live' : 'dead'}" style="display:inline">${PH[i]}${x ? '' : '✕'}</b>`).join(' ');
    if (sel.id === 'tx3') {
      const t = s.tx3, any = t.pri.some(Boolean);
      h = rowV('Primary in (H1A–H3A)', any, '12.47 kV (7.2 kV to ground)') + rowV('Secondary out', t.sec.some(Boolean), t.sec.every(Boolean) ? '208Y/120 V' : 'partial: ' + t.sec.filter(Boolean).length + ' of 3 phases')
        + `<span>Bay-o-net fuses</span><b>${fs(model.fuse.bay3)}</b>`
        + `<span>Load</span><b class="${t.pct > 1 ? 'warn' : ''}">${fmt(t.kva)} of ${t.rating} kVA (${fmt(t.pct * 100)} %)</b>${meter(t.pct)}`
        + `<span>Current, HV side</span><b>${fmt(t.ip, 1)} A / phase</b><span>Current, LV side</span><b>${fmt(t.is)} A / phase</b>`
        + `<span>Turns ratio</span><b>7,200 : 120 = 60 : 1</b>`;
    } else if (sel.id === 'tx1') {
      const t = s.tx1;
      h = rowV('Primary in (H1A)', t.pri, '7.2 kV to ground') + rowV('Secondary out', t.sec, '120/240 V') + `<span>Bay-o-net fuse</span><b>${fs(model.fuse.bay1)}</b>`
        + `<span>Load</span><b class="${t.pct > 1 ? 'warn' : ''}">${fmt(t.kva, 1)} of ${t.rating} kVA (${fmt(t.pct * 100)} %)</b>${meter(t.pct)}`
        + `<span>Current, HV side</span><b>${fmt(t.ip, 2)} A</b><span>Current, LV side</span><b>${fmt(t.is)} A</b><span>Turns ratio</span><b>7,200 : 240 = 30 : 1</b>`;
    } else if (sel.id === 'swgr') {
      const w = s.ways;
      h = rowV('Bus', s.bus, '12.47 kV') + `<span>Way 1 · source</span><b class="${model.sw.w1 ? 'live' : 'dead'}">${model.sw.w1 ? 'closed' : 'OPEN'} · ${fmt(Math.max(...w.w1))} A</b>`
        + `<span>Way 2 · to 3Ø</span><b class="${model.sw.w2 ? 'live' : 'dead'}">${model.sw.w2 ? 'closed' : 'OPEN'} · ${fmt(Math.max(...w.w2), 1)} A</b>`
        + `<span>Way 3 fuses · to 1Ø</span><b>${fs(model.fuse.w3)} · ${fmt(w.w3[0], 1)} A</b><span>Way 4 fuses · spare</span><b>${fs(model.fuse.w4)} · ${fmt(Math.max(...w.w4), 1)} A</b>`;
    } else if (sel.id === 'ped') {
      h = rowV('Service in (X1, X2, X0)', s.ped.live, '120/240 V');
      s.ped.houses.forEach((x, i) => (h += `<span>House ${i + 1}</span><b class="${x.live ? '' : 'dead'}">${x.live ? fmt(x.kw, 1) + ' kW · ' + fmt(x.amps) + ' A' : 'out'}</b>`));
    }
    r.innerHTML = `<div class="rd">${h}</div>`;
  }
  function unitState(id) {
    const s = S;
    if (id === 'swgr') return !s.bus ? 'dead' : (s.sw.w2 && s.fuse.w3[0] && s.fuse.w4.every(Boolean)) ? 'live' : 'part';
    if (id === 'tx3') return s.tx3.sec.every(Boolean) ? 'live' : s.tx3.sec.some(Boolean) ? 'part' : 'dead';
    if (id === 'tx1' || id === 'ped') return s.tx1.sec ? 'live' : 'dead';
    return '';
  }

  /* ---------- top bar ---------- */
  $('b-feeder').onclick = () => act(() => model.setFeeder(!model.feeder));
  function syncBar() {
    const f = $('b-feeder'); f.className = 'chip ' + (model.feeder ? 'on' : 'off'); f.querySelector('b').textContent = model.feeder ? 'ON' : 'OFF';
    $('b-under').classList.toggle('on', under); $('b-trace').classList.toggle('on', trace); $('b-labels').classList.toggle('on', showLabels);
  }
  const LOADS = [[0.5, 'Night'], [0.85, 'Morning'], [1.2, 'Typical'], [1.8, 'Summer peak'], [9, 'Overload!']];
  $('load').oninput = (e) => { model.load = +e.target.value; $('load-v').textContent = LOADS.find((l) => model.load <= l[0])[1]; S = model.solve(); updateReadouts(); };
  function setUnder(on) { under = on; W.ground.material.opacity = on ? 0.58 : 1; W.ground.material.depthWrite = !on; W.ground.material.needsUpdate = true; syncBar(); }
  function setTrace(on) { trace = on; syncBar(); if (sel) buildActions(); }
  $('b-under').onclick = () => setUnder(!under);
  $('b-trace').onclick = () => setTrace(!trace);
  $('b-labels').onclick = () => { showLabels = !showLabels; syncBar(); };
  $('b-reset').onclick = () => { if (tour) stopTour(true); resetYard(); };
  function resetYard(quiet) {
    model.reset(); S = model.solve(); $('load').value = 1; $('load-v').textContent = 'Typical';
    for (const [id, u] of Object.entries(units)) { u.root.position.set(START[id][0], 0, START[id][1]); u.rotGoal = u.root.rotation.y = START[id][2]; u.openGoal = 0; u.expGoal = 0; u.setXray(false); }
    setIso(false); setTrace(false); select(null); focus(HOME[0], HOME[1], HOME[2], HOME[3]);
    if (!quiet) toast('Yard reset: every box back in place, faults cleared, feeder on.', 'ok');
  }

  /* ---------- keys ---------- */
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (cardPart) closeCard(); else select(null); }
    if (k === 'u') setUnder(!under); if (k === 't') setTrace(!trace); if (k === 'l') { showLabels = !showLabels; syncBar(); }
    if (k === 'n') setNight(!night); if (k === 'g') (tour ? stopTour() : startTour());
    if (['1', '2', '3', '4'].includes(k)) { const id = ['swgr', 'tx3', 'tx1', 'ped'][+k - 1]; select(id); }
    if (!sel) return;
    if (k === 'o') tool('open'); if (k === 'x') tool('xray'); if (k === 'r') tool('rot'); if (k === 'e') tool('exp'); if (k === 'i') tool('iso'); if (k === 'f') tool('focus');
    if (k === 'h' || k === 'arrowright') showStep(step >= sel.steps.length - 1 ? 0 : step + 1);
    if (k === 'arrowleft') showStep(step - 1);
  });

  /* ---------- toasts ---------- */
  function toast(msg, kind = 'info') { if (tour) return;
    const log = $('log'); const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg; log.prepend(d);
    while (log.children.length > 3) log.lastChild.remove();
    setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 700); }, 9000);
  }

  /* ---------- labels & tags ---------- */
  const labelsEl = $('labels'), svg = $('leaders'), tagsEl = $('tags');
  const pool = [], lines = [], dots = [];
  const v3 = new T.Vector3();
  function project(p) { v3.copy(p).project(camera); return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight, ok: v3.z < 1 && v3.z > -1 }; }
  function labelVisible(u, p) {
    if (!p.g.visible || !p.label) return false;
    if (p.shell || p.id === 'pad' || p.id === 'base') return !u.xray || p.door;
    if (u.expT > 0.3 || u.xray) return true;
    return u.openT > 0.5 && !u.internal.has(p.id);
  }
  function drawLabels() {
    let n = 0, ln = 0;
    const u = sel;
    if (u && u.root.visible) {
      const items = [];
      const c = project(unitCentre(u, u.size.h * 0.5));
      for (const p of u.parts) {
        const hl = u.hl.has(p.id);
        if (!labelVisible(u, p) || (!showLabels && !hl)) continue;
        const s = project(u.worldCentre(p, new T.Vector3())); if (!s.ok) continue;
        items.push({ p, s, hl, left: s.x < c.x });
      }
      for (const side of [true, false]) {
        const arr = items.filter((i) => i.left === side).sort((a, b) => a.s.y - b.s.y);
        let lastY = -1e9;
        const colX = side ? Math.min(...arr.map((a) => a.s.x)) - 40 : Math.max(...arr.map((a) => a.s.x)) + 40;
        for (const it of arr) {
          const y = Math.max(it.s.y, lastY + 23); lastY = y;
          let el = pool[n]; if (!el) { el = document.createElement('div'); el.className = 'lbl'; el.onclick = () => showCard(el._p); labelsEl.appendChild(el); pool[n] = el; }
          el._p = it.p; el.textContent = it.p.name; el.style.display = '';
          el.className = 'lbl' + (it.hl ? ' hl' : '') + (side ? ' l' : '');
          const minX = innerWidth > 900 ? 262 : 8, maxX = innerWidth - (panel.hidden || innerWidth <= 760 ? 12 : 398);
          const lx = side ? Math.max(minX + 190, Math.min(maxX, colX)) : Math.min(maxX - 200, Math.max(minX, colX));
          el.style.transform = side ? `translate(${lx}px, ${y}px) translate(-100%, -50%)` : `translate(${lx}px, ${y}px) translate(0, -50%)`;
          let L = lines[ln]; if (!L) { L = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); svg.appendChild(L); lines[ln] = L; }
          L.setAttribute('points', `${it.s.x},${it.s.y} ${lx + (side ? 6 : -6)},${y} ${lx},${y}`);
          L.setAttribute('style', `fill:none;stroke:${it.hl ? '#ffb020' : 'rgba(255,255,255,.75)'};stroke-width:${it.hl ? 1.6 : 1}`);
          L.style.display = '';
          let D = dots[ln]; if (!D) { D = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); svg.appendChild(D); dots[ln] = D; }
          D.setAttribute('cx', it.s.x); D.setAttribute('cy', it.s.y); D.setAttribute('r', it.hl ? 3.5 : 2.5); D.setAttribute('fill', it.hl ? '#ffb020' : '#fff'); D.style.display = '';
          ln++; n++;
        }
      }
    }
    for (let i = n; i < pool.length; i++) pool[i].style.display = 'none';
    for (let i = ln; i < lines.length; i++) { lines[i].style.display = 'none'; dots[i].style.display = 'none'; }
  }
  const tags = [];
  const mkTag = (key, text, getPos, onClick, cls = '') => { const el = document.createElement('div'); el.className = 'tag ' + cls; el.innerHTML = `<i></i><span>${text}</span>`; el.onclick = onClick; tagsEl.appendChild(el); tags.push({ key, el, getPos }); };
  for (const id of Object.keys(units)) mkTag(id, UNIT_SHORT[id], () => unitCentre(units[id], units[id].size.h + 0.55 + units[id].openT * (id === 'ped' ? 1 : 0.3)), () => { select(id); });
  W.houses.forEach((h) => mkTag(h.id, h.name, () => h.tag, () => showInfo(h.name, 'House · 120/240 V service', 'Click the pedestal to trace its supply.', h.id)));
  mkTag('shop', 'Shop · 3Ø', () => W.shop.tag, () => showInfo('Shop', 'Three-phase customer · 208Y/120 V', 'Fed from the three-phase pad-mount transformer.', 'shop'));
  for (const m of Object.values(W.markers)) mkTag(m.id, m.name, () => m.tag, null, 'm');
  function tagState(k) {
    if (units[k]) return unitState(k);
    if (k.startsWith('house')) return S.tx1.sec ? 'live' : 'dead';
    if (k === 'shop') return S.shop.state === 'on' ? 'live' : S.shop.state === 'partial' ? 'part' : 'dead';
    if (k === 'src') return S.feeder ? 'live' : 'dead';
    if (k === 'spare') return S.w4.every(Boolean) ? 'live' : S.w4.some(Boolean) ? 'part' : 'dead';
    return '';
  }
  function drawTags() {
    for (const t of tags) {
      const hide = iso || (sel && t.key === sel.id && sel.openT > 0.05);
      const s = project(t.getPos());
      if (hide || !s.ok) { t.el.style.display = 'none'; continue; }
      t.el.style.display = ''; t.el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -100%)`;
      t.el.querySelector('i').className = tagState(t.key);
    }
  }

  /* ---------- glow & visual state ---------- */
  function glowPart(u, pid, suffix, on, hex, t) {
    const p = u.byId[pid]; if (!p || u.hl.has(pid)) return;
    for (const m of p.mats) if (m.userData.key.endsWith('#' + suffix)) { m.emissive.setHex(on ? hex : 0); m.emissiveIntensity = on ? 0.22 + 0.12 * Math.sin(t * 5) : 1; }
  }
  function applyVisuals(t, glow = 1) {
    const s = S;
    PH.forEach((ph, i) => { glowPart(units.tx3, 'hvCoils', ph, s.tx3.pri[i] && s.fuse.bay3[i], 0xff7a1a, t); glowPart(units.tx3, 'lvCoils', ph, s.tx3.sec[i], 0xffd23a, t); glowPart(units.swgr, 'bus', ph, s.bus, 0xff7a1a, t); });
    glowPart(units.tx1, 'hvCoil', 'A', s.tx1.sec, 0xff7a1a, t); glowPart(units.tx1, 'lvCoil', 'A', s.tx1.sec, 0xffd23a, t);
    units.swgr.sw_w1 = model.sw.w1; units.swgr.sw_w2 = model.sw.w2;
    units.swgr.blown.w3.forEach((m, i) => (m.visible = !model.fuse.w3[i])); units.swgr.blown.w4.forEach((m, i) => (m.visible = !model.fuse.w4[i]));
    for (const [u, pid, arr] of [[units.tx3, 'bayonets', model.fuse.bay3], [units.tx1, 'bayonet', model.fuse.bay1]]) {
      const m = u.byId[pid].matBy.orange; m.color.setHex(arr.every(Boolean) ? 0xe87722 : 0x8a1010);
    }
    W.houses.forEach((h) => (h.wm.emissiveIntensity = s.tx1.sec ? 0.9 * glow : 0));
    W.shop.win.emissiveIntensity = s.shop.state === 'on' ? 0.8 * glow : s.shop.state === 'partial' ? (Math.sin(t * 23) > 0.2 ? 0.5 : 0.1) : 0;
    W.shop.sign.emissiveIntensity = s.shop.state === 'on' ? 1.4 : 0;
  }

  /* ---------- camera views ---------- */
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const VIEWS = {
    yard: HOME,
    top: [V3(-1, 0, 0), 34, 0.0, 0.14],
    under: [V3(-2.5, -0.6, -2), 21, 0.95, 1.18],
    street: [V3(1.5, 1.2, 4), 13, 0.18, 1.36],
  };
  function setView(v) { const [c, r, th, ph] = VIEWS[v]; if (sel && v !== 'yard') select(null); focus(c, r, th, ph); if (v === 'under' && !under) setUnder(true); }
  document.querySelectorAll('#views button').forEach((b) => (b.onclick = () => { if (tour) stopTour(); setView(b.dataset.v); }));

  /* ---------- day / night ---------- */
  let night = false;
  const DAY = { bg: scene.background.clone(), fog: scene.fog.color.clone(), env: scene.environmentIntensity, sun: W.sun.intensity, sunC: W.sun.color.clone(), hemi: W.hemi.intensity, exp: renderer.toneMappingExposure };
  const NIGHT = { bg: new T.Color(0x0c1626), fog: new T.Color(0x0e1828), env: 0.08, sun: 0.35, sunC: new T.Color(0x9fb8ff), hemi: 0.32, exp: 1.2 };
  let nightT = 0;
  function setNight(on) { night = on; syncBar(); }
  function applyNight(dt) {
    nightT += ((night ? 1 : 0) - nightT) * Math.min(1, dt * 3);
    const f = nightT;
    scene.background.copy(DAY.bg).lerp(NIGHT.bg, f); scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog, f);
    scene.environmentIntensity = DAY.env + (NIGHT.env - DAY.env) * f;
    W.sun.intensity = DAY.sun + (NIGHT.sun - DAY.sun) * f; W.sun.color.copy(DAY.sunC).lerp(NIGHT.sunC, f);
    W.hemi.intensity = DAY.hemi + (NIGHT.hemi - DAY.hemi) * f; renderer.toneMappingExposure = DAY.exp + (NIGHT.exp - DAY.exp) * f;
    return 1 + f * 2.2; // window glow boost at night
  }
  $('b-night').onclick = () => setNight(!night);

  /* ---------- guided tour (about 60 s; also drives the recorded film) ---------- */
  let tour = null, tourT = 0;
  const cap = $('cap');
  const say = (t) => { cap.hidden = !t; cap.textContent = t || ''; };
  const stepIdx = (id, f) => Math.max(0, units[id].steps.findIndex(f));
  function unitBeats(t0, id, line) {
    const ex = stepIdx(id, (s) => (s.exp || 0) > 0.4), op = stepIdx(id, (s) => s.open && !s.exp && (s.parts || []).length);
    return [
      [t0, () => { select(id); say(line); }],
      [t0 + 2.2, () => { showStep(op); say(units[id].steps[op].t); }],
      [t0 + 6.4, () => { showStep(ex); say(units[id].steps[ex].t); }],
    ];
  }
  function tourScript() {
    return [
      [0, () => { resetYard(true); setNight(false); setView('yard'); say('Four boxes carry power from a 12.47 kV feeder to a shop and three homes.'); }],
      [4.5, () => { setView('under'); say('The cables run underground. Orange is primary (12.47 kV), yellow is secondary (120 to 240 V).'); }],
      [9, () => { traceKey = null; setTrace(true); say('Trace power: feeder, then switchgear, then transformers, then the pedestal, then homes.'); }],
      [13, () => setTrace(false)],
      ...unitBeats(13.5, 'swgr', 'Pad-mounted switchgear: where the feeder splits into ways.'),
      ...unitBeats(24, 'tx3', 'Three-phase pad-mount: 12.47 kV down to 208Y/120 V for the shop.'),
      ...unitBeats(34.5, 'tx1', 'Single-phase pad-mount: 7.2 kV down to 120/240 V for the homes.'),
      ...unitBeats(45, 'ped', 'Secondary pedestal: one service cable in, a drop out to each home.'),
      [55, () => { select(null); setView('yard'); setNight(true); say('Night: lit windows show which customers have power.'); }],
      [59.5, () => { act(() => model.setFeeder(false)); say('Feeder breaker opens: every customer goes dark.'); }],
      [63.5, () => { act(() => model.setFeeder(true)); say('Breaker closes: power is back to all four customers.'); }],
      [67.5, () => { setNight(false); setView('yard'); say('Your turn: tap any box to open it up.'); }],
      [71.5, () => stopTour(true)],
    ];
  }
  function startTour() { $('log').replaceChildren(); tour = tourScript(); tourT = 0; tour.i = 0; document.body.classList.add('touring'); syncBar(); }
  function stopTour(done) { tour = null; say(''); document.body.classList.remove('touring'); syncBar(); if (!done) toast('Tour stopped. Press Tour to watch it again.', 'info'); }
  function runTour(dt) { if (!tour) return; tourT += dt; while (tour && tour.i < tour.length && tour[tour.i][0] <= tourT) tour[tour.i++][1](); }
  $('b-tour').onclick = () => (tour ? stopTour() : startTour());
  const _syncBar = syncBar;
  syncBar = function () { _syncBar(); $('b-night').classList.toggle('on', night); $('b-tour').classList.toggle('on', !!tour); };

  /* ---------- loop ---------- */
  const clock = new T.Clock();
  const REC = /[?&]rec\b/.test(location.search);
  let recDt = 0, recT = 0;
  let readT = 0, frames = 0, fpsT = 0, fps = 60;
  function frame() {
    let raw = clock.getDelta(); if (REC) { raw = recDt; recT += recDt; }
    const dt = REC ? raw : Math.min(0.1, raw), t = REC ? recT : clock.elapsedTime;
    const rdt = REC ? dt : Math.min(1, raw);
    runTour(rdt);
    const glow = applyNight(rdt);
    const xr = renderer.xr.isPresenting;
    const sheet = !xr && innerWidth <= 760 && !panel.hidden ? 0.24 : 0;
    if (sheet !== viewOff) { viewOff = sheet; if (sheet) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * sheet, innerWidth, innerHeight); else camera.clearViewOffset(); }
    const k = 1 - Math.exp(-dt * 6);
    cam.tgt.lerp(goal.tgt, k); cam.r += (goal.r - cam.r) * k; cam.th += (goal.th - cam.th) * k; cam.ph += (goal.ph - cam.ph) * k;
    if (!xr) applyCam();
    if (window.yardVR) window.yardVR.tick(dt, t);
    for (const u of Object.values(units)) { u.root.rotation.y += (u.rotGoal - u.root.rotation.y) * Math.min(1, dt * 8); u.update(dt); }
    if (sel) { ring.position.x = sel.root.position.x; ring.position.z = sel.root.position.z; ring.material.opacity = 0.6 + 0.3 * Math.sin(t * 4); }
    if (model.tick(Math.min(0.5, raw))) { const l = model.log[model.log.length - 1]; toast(l.msg, l.kind); buildActions(); }
    S = model.solve();
    const fset = trace && traceKey && PATHS[traceKey] ? new Set(PATHS[traceKey]) : null;
    for (const c of cab.list) c.visible = !iso || (sel && c.ends.includes(sel.id));
    cab.update(dt, (c) => c.fn(), trace, fset);
    applyVisuals(t, glow);
    renderer.render(scene, camera);
    if (xr) { pool.forEach((e) => (e.style.display = 'none')); tags.forEach((g) => (g.el.style.display = 'none')); } else { drawLabels(); drawTags(); }
    readT += dt; if (readT > 0.25) { readT = 0; updateReadouts(); }
    frames++; fpsT += dt; if (fpsT > 1) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  setUnder(true); syncBar();
  applyCam();
  if (!REC) renderer.setAnimationLoop(frame);   // setAnimationLoop keeps running inside a WebXR session
  if (/[?&]night\b/.test(location.search)) setNight(true);
  if (/[?&]tour\b/.test(location.search)) setTimeout(startTour, REC ? 0 : 1200);
  if (!REC) setTimeout(() => toast('Welcome to the yard. Press Tour for a one-minute guided look, or tap any box to open it up. Drag a box to move it; the cables follow.', 'info'), 600);

  /* ---------- API (tests, future touch/VR front-ends) ---------- */
  window.yard = {
    units, model, cables: cab, camera, scene, renderer,
    state: () => ({
      sel: sel && sel.id, step, fps, iso, trace, under,
      units: Object.fromEntries(Object.entries(units).map(([id, u]) => [id, { x: u.root.position.x, z: u.root.position.z, rot: u.rotGoal, open: u.openT, exp: u.expT, xray: u.xray, hl: [...u.hl] }])),
      solve: model.solve(), labels: pool.filter((e) => e.style.display !== 'none').map((e) => e.textContent),
      live: cab.list.filter((c) => c.live).map((c) => c.id),
    }),
    select: (id) => select(id), step: (i) => showStep(i), tool, act: (fn) => act(() => fn(model)),
    move: (id, x, z) => moveUnit(units[id], x, z), rotate: (id) => rotateUnit(units[id]),
    setTrace, setUnder, reset: resetYard, focus: (x, y, z, r, th, ph) => focus(new T.Vector3(x, y, z), r, th, ph),
    snap: () => { cam.tgt.copy(goal.tgt); cam.r = goal.r; cam.th = goal.th; cam.ph = goal.ph; for (const u of Object.values(units)) { u.openT = u.openGoal; u.expT = u.expGoal; u.root.rotation.y = u.rotGoal; u.update(10); } },
    cableEnds: (id) => { const c = cab.list.find((x) => x.id === id); return [c.a.getWorldPosition(new T.Vector3()).toArray(), c.b.getWorldPosition(new T.Vector3()).toArray(), c.mesh.geometry.parameters.path.getPointAt(0).toArray(), c.mesh.geometry.parameters.path.getPointAt(1).toArray()]; },
    showCard: (uid, pid) => showCard(units[uid].byId[pid], true),
    setNight, setView, startTour, stopTour, tour: () => (tour ? { t: tourT, i: tour.i, n: tour.length } : null), night: () => nightT,
    rec: (dt) => { recDt = dt; frame(); },
    // VR front-end hooks (src/vr.js)
    rig, sel: () => sel, stepIndex: () => step, closeCard, click: (h) => click(h),
    pickRay: (o, d, withCables = true) => { ray.set(o, d); return pickHits(withCables); },
    card: () => ($('card').hidden ? null : { unit: $('card-u').textContent, title: $('card-t').textContent, text: $('card-d').textContent }),
    moveUnit: (u, x, z) => moveUnit(u, x, z), UNIT_SHORT, toast,
  };
})();
