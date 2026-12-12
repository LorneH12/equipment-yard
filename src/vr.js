/* Equipment Yard VR front-end (WebXR, Quest-class headsets). Loads after app.js and drives window.yard.
   Right hand: ray. Trigger = pick (a box, then a part card) or press a wrist-panel button. Grip = grab a box and slide it.
               A = next step, B = explode on/off, stick left/right = snap turn 30°.
   Left hand:  wrist panel (box, step, part card, buttons). Stick = walk.
   The same actions run without a headset through window.yardVR.sim, which the headless tests use. */
(function () {
  const T = THREE, Y = window.yard, $ = (id) => document.getElementById(id);
  if (!Y) return;
  const { renderer, scene, rig, camera, units } = Y;

  /* ---------- wrist panel ---------- */
  const PW = 1024, PH = 760;
  const pc = document.createElement('canvas'); pc.width = PW; pc.height = PH;
  const px = pc.getContext('2d');
  const ptex = new T.CanvasTexture(pc); ptex.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(new T.PlaneGeometry(0.34, 0.34 * PH / PW), new T.MeshBasicMaterial({ map: ptex, transparent: true, depthTest: false }));
  panel.renderOrder = 20; panel.visible = false;
  let hits = [], sig = '';
  function wrapText(t, maxW) {
    const out = []; let line = '';
    for (const w of String(t || '').split(/\s+/)) { const s = line ? line + ' ' + w : w; if (px.measureText(s).width > maxW && line) { out.push(line); line = w; } else line = s; }
    if (line) out.push(line); return out;
  }
  function buttons(list, y) {
    const n = list.length, gap = 14, w = (PW - 96 - gap * (n - 1)) / n, h = 74;
    list.forEach(([label, fn, on], i) => {
      const x = 48 + i * (w + gap);
      px.fillStyle = on ? '#f2a33a' : '#18324a'; px.strokeStyle = '#3c6488'; px.lineWidth = 3;
      px.beginPath(); px.roundRect(x, y, w, h, 14); px.fill(); px.stroke();
      px.fillStyle = on ? '#14202b' : '#eef4f8'; px.font = 'bold 30px Segoe UI, sans-serif'; px.textAlign = 'center';
      px.fillText(label, x + w / 2, y + 48); px.textAlign = 'left';
      hits.push({ x, y, w, h, label, fn });
    });
    return y + h + 16;
  }
  function draw() {
    const u = Y.sel(), st = Y.state(), card = Y.card();
    hits = [];
    px.clearRect(0, 0, PW, PH);
    px.fillStyle = 'rgba(10,22,34,0.94)'; px.strokeStyle = '#2b4d6e'; px.lineWidth = 4;
    px.beginPath(); px.roundRect(4, 4, PW - 8, PH - 8, 26); px.fill(); px.stroke();
    let y = 64;
    const para = (t, font, color, lh, max = 99) => { px.font = font; px.fillStyle = color; wrapText(t, PW - 96).slice(0, max).forEach((l) => { px.fillText(l, 48, y); y += lh; }); };
    if (!u) {
      para('EQUIPMENT YARD', 'bold 28px Segoe UI, sans-serif', '#f2a33a', 44);
      para('Point at a box and pull the trigger to open it up. Squeeze the grip on a box to slide it; the cables follow.', '30px Segoe UI, sans-serif', '#e8eef4', 40);
      y += 8;
      para('Left stick: walk. Right stick: turn. A: next step. B: explode.', '26px Segoe UI, sans-serif', '#9fb3c6', 34);
      y = Math.max(y + 20, PH - 200);
      buttons([['Night', () => Y.setNight(!Y.night || Y.night() < 0.5), Y.night && Y.night() > 0.5], ['Trace power', () => Y.setTrace(!st.trace), st.trace], ['Reset yard', () => Y.reset()]], y);
    } else {
      para(Y.UNIT_SHORT[u.id].toUpperCase(), 'bold 26px Segoe UI, sans-serif', '#f2a33a', 38);
      para(u.name, 'bold 34px Segoe UI, sans-serif', '#ffffff', 42, 2);
      const s = u.steps[st.step] || u.steps[0];
      para(`Step ${st.step + 1} of ${u.steps.length}: ${s.t}`, 'bold 27px Segoe UI, sans-serif', '#7cc7f0', 36, 2);
      para(s.x, '26px Segoe UI, sans-serif', '#e8eef4', 33, card ? 3 : 6);
      if (card) { y += 10; para('PART: ' + card.title, 'bold 25px Segoe UI, sans-serif', '#f2a33a', 33, 1); para(card.text, '25px Segoe UI, sans-serif', '#d6e2ea', 32, 3); }
      y = PH - 196;
      buttons([['‹ Step', () => Y.step(st.step - 1)], ['Step ›', () => Y.step(st.step >= u.steps.length - 1 ? 0 : st.step + 1)], ['Close', () => Y.select(null)]], y);
      buttons([['Open', () => Y.tool('open'), u.openGoal > 0.5], ['X-ray', () => Y.tool('xray'), u.xray], ['Explode', () => Y.tool('exp'), u.expGoal > 0.5]], y + 90);
    }
    ptex.needsUpdate = true;
  }
  function panelSig() { const u = Y.sel(), c = Y.card(), st = Y.state(); return [u && u.id, st.step, c && c.title, u && u.openGoal, u && u.xray, u && u.expGoal, st.trace, Y.night && Y.night() > 0.5].join('|'); }
  function press(px_, py_) { const h = hits.find((r) => px_ >= r.x && px_ <= r.x + r.w && py_ >= r.y && py_ <= r.y + r.h); if (h) { h.fn(); draw(); sig = panelSig(); } return h ? h.label : null; }

  /* ---------- actions (shared by controllers and tests) ---------- */
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0), gp = new T.Vector3();
  let grab = null;
  function trigger(ray) {
    if (panel.visible) { const h = ray.intersectObject(panel)[0]; if (h && h.uv) return { panel: press(h.uv.x * PW, (1 - h.uv.y) * PH) }; }
    const hit = Y.pickRay(ray.ray.origin, ray.ray.direction);
    Y.click(hit);
    return { hit: hit && (hit.part ? hit.unit.id + ':' + hit.part.id : hit.unit ? hit.unit.id : hit.house ? 'house' : hit.shop ? 'shop' : hit.cable ? 'cable' : '?') };
  }
  function gripStart(ray) {
    const hit = Y.pickRay(ray.ray.origin, ray.ray.direction, false);
    if (!hit || !hit.unit) return null;
    if (!ray.ray.intersectPlane(ground, gp)) return null;
    const u = hit.unit; if (Y.sel() !== u) Y.select(u.id);
    grab = { u, dx: u.root.position.x - gp.x, dz: u.root.position.z - gp.z };
    return u.id;
  }
  function gripMove(ray) {
    if (!grab || !ray.ray.intersectPlane(ground, gp)) return false;
    return Y.moveUnit(grab.u, gp.x + grab.dx, gp.z + grab.dz);
  }
  function gripEnd() { grab = null; }

  /* ---------- controllers ---------- */
  const rayLen = 6, rays = [], ctl = { left: null, right: null }, rc = new T.Raycaster(), m4 = new T.Matrix4();
  for (const i of [0, 1]) {
    const c = renderer.xr.getController(i);
    const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -rayLen)]), new T.LineBasicMaterial({ color: 0x7cc7f0 }));
    line.visible = false; c.add(line); rig.add(c);
    const g = renderer.xr.getControllerGrip(i);
    g.add(new T.Mesh(new T.BoxGeometry(0.04, 0.03, 0.12), new T.MeshStandardMaterial({ color: 0x333a40, roughness: 0.6 })));
    rig.add(g);
    const rec = { c, g, line, hand: null, gamepad: null, prev: [] };
    rays.push(rec);
    c.addEventListener('connected', (e) => {
      rec.hand = e.data.handedness; rec.gamepad = e.data.gamepad || null; ctl[rec.hand] = rec;
      line.visible = rec.hand !== 'left';
      if (rec.hand === 'left') { g.add(panel); panel.position.set(0, 0.07, -0.06); panel.rotation.set(-0.9, 0, 0); }
    });
    c.addEventListener('disconnected', () => { if (ctl[rec.hand] === rec) ctl[rec.hand] = null; rec.hand = null; });
    const toRay = () => { m4.identity().extractRotation(c.matrixWorld); rc.ray.origin.setFromMatrixPosition(c.matrixWorld); rc.ray.direction.set(0, 0, -1).applyMatrix4(m4); return rc; };
    c.addEventListener('select', () => { if (rec.hand !== 'left') trigger(toRay()); });
    c.addEventListener('squeezestart', () => { if (rec.hand !== 'left') gripStart(toRay()); });
    c.addEventListener('squeezeend', gripEnd);
    rec.toRay = toRay;
  }

  /* ---------- enter / exit ---------- */
  const btn = document.createElement('button');
  btn.id = 'b-vr'; btn.className = 'chip vr'; btn.hidden = true; btn.title = 'View the yard in a VR headset';
  btn.innerHTML = '<i></i>Enter VR';
  const bar = document.querySelector('.bar-ctl'); bar.insertBefore(btn, $('b-reset'));
  let saved = null;
  async function enter() {
    if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    renderer.xr.setReferenceSpaceType('local-floor');
    saved = { p: rig.position.clone(), r: rig.rotation.y };
    rig.position.set(0, 0, 9.5); rig.rotation.set(0, 0, 0);     // standing at the yard's south edge, looking north over the boxes
    await renderer.xr.setSession(s);
    btn.innerHTML = '<i></i>Exit VR'; document.body.classList.add('in-vr');
    panel.visible = true; draw(); sig = panelSig();
    s.addEventListener('end', () => {
      btn.innerHTML = '<i></i>Enter VR'; document.body.classList.remove('in-vr'); panel.visible = false;
      rig.position.copy(saved.p); rig.rotation.set(0, saved.r, 0); camera.position.set(0, 0, 0); grab = null;
    });
  }
  btn.onclick = () => enter().catch((e) => Y.toast('VR could not start: ' + e.message, 'warn'));
  if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then((ok) => { btn.hidden = !ok; }).catch(() => {});

  /* ---------- per frame (called from app.js) ---------- */
  const fwd = new T.Vector3(), side = new T.Vector3(), head = new T.Vector3();
  let snap = false;
  const edge = (rec, i) => { const b = rec.gamepad && rec.gamepad.buttons[i]; const on = !!(b && b.pressed); const was = rec.prev[i]; rec.prev[i] = on; return on && !was; };
  function tick(dt) {
    if (!renderer.xr.isPresenting) return;
    const s = renderer.xr.getSession();
    for (const src of s.inputSources) { const r = ctl[src.handedness]; if (r) r.gamepad = src.gamepad || r.gamepad; }
    const L = ctl.left, R = ctl.right;
    if (L && L.gamepad && L.gamepad.axes.length >= 4) {
      const ax = L.gamepad.axes[2], az = L.gamepad.axes[3];
      if (Math.hypot(ax, az) > 0.15) {
        camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); side.set(-fwd.z, 0, fwd.x);
        const sp = 2.2 * dt;
        rig.position.addScaledVector(fwd, -az * sp).addScaledVector(side, ax * sp);
        rig.position.x = Math.max(-22, Math.min(22, rig.position.x)); rig.position.z = Math.max(-20, Math.min(20, rig.position.z));
      }
    }
    if (R && R.gamepad) {
      const a = R.gamepad.axes.length >= 4 ? R.gamepad.axes[2] : 0;
      if (Math.abs(a) > 0.7 && !snap) {
        // turn around the head, not the rig origin
        camera.getWorldPosition(head); const ang = -Math.sign(a) * Math.PI / 6;
        rig.position.sub(head).applyAxisAngle(new T.Vector3(0, 1, 0), ang).add(head); rig.rotation.y += ang; snap = true;
      }
      if (Math.abs(a) < 0.3) snap = false;
      const u = Y.sel();
      if (edge(R, 4) && u) Y.step(Y.stepIndex() >= u.steps.length - 1 ? 0 : Y.stepIndex() + 1);
      if (edge(R, 5) && u) Y.tool('exp');
      if (grab) gripMove(R.toRay());
      else {
        const hit = Y.pickRay(R.toRay().ray.origin, rc.ray.direction, false);
        R.line.material.color.setHex(hit && hit.unit ? 0xf2a33a : 0x7cc7f0);
      }
    }
    const now = panelSig(); if (now !== sig) { sig = now; draw(); }
  }

  /* ---------- test hooks: same actions, no headset ---------- */
  const mk = (o, d) => { const r = new T.Raycaster(); r.ray.origin.set(...o); r.ray.direction.set(...d).normalize(); return r; };
  window.yardVR = {
    tick, panel,
    sim: {
      trigger: (o, d) => trigger(mk(o, d)),
      grip: (o, d) => gripStart(mk(o, d)),
      drag: (o, d) => gripMove(mk(o, d)),
      release: gripEnd,
      draw: () => { draw(); return hits.map((h) => h.label); },
      press: (label) => { draw(); const h = hits.find((x) => x.label === label); return h ? press(h.x + 2, h.y + 2) : null; },
      image: () => pc.toDataURL('image/png'),
    },
  };
})();
