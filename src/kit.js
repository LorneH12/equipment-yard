/* Equipment Yard kit: materials, geometry helpers, the Unit/Part model (doors, explode, x-ray, highlight). Classic script: window.Y. */
(function () {
  const T = THREE, Y = (window.Y = window.Y || {});

  // Palette. Pad-mount green = Munsell 7GY 3.29/1.5.
  const PAL = {
    green: { c: 0x4e6b4c, r: 0.55, m: 0.25 }, greenIn: { c: 0x5d7a5a, r: 0.7, m: 0.1 }, greenDk: { c: 0x3c5439, r: 0.6, m: 0.2 },
    fiber: { c: 0x47704f, r: 0.65, m: 0.05 },
    steel: { c: 0x9aa3ab, r: 0.35, m: 0.85 }, galv: { c: 0xb7bcc0, r: 0.45, m: 0.8 }, dark: { c: 0x2a2e33, r: 0.6, m: 0.4 },
    copper: { c: 0xc8743c, r: 0.3, m: 1 }, tin: { c: 0xd3d6da, r: 0.28, m: 0.95 }, brass: { c: 0xb8963e, r: 0.35, m: 1 },
    rubber: { c: 0x1d1e20, r: 0.75, m: 0 }, cable: { c: 0x141516, r: 0.65, m: 0 }, epoxy: { c: 0x6b5a4a, r: 0.45, m: 0 },
    grey: { c: 0x8c9194, r: 0.5, m: 0 }, porcelain: { c: 0x6e3a22, r: 0.18, m: 0 }, white: { c: 0xeeeeea, r: 0.5, m: 0 },
    core: { c: 0x4d535b, r: 0.45, m: 0.7 }, hvcoil: { c: 0xd3a043, r: 0.45, m: 0.15 }, lvcoil: { c: 0xb86a35, r: 0.32, m: 0.9 },
    paper: { c: 0xd8c7a0, r: 0.8, m: 0 }, oil: { c: 0xe0a83a, r: 0.1, m: 0, o: 0.22 },
    concrete: { c: 0xb8b2a6, r: 0.95, m: 0 }, red: { c: 0xc8312b, r: 0.5, m: 0.1 }, yellow: { c: 0xf2c230, r: 0.5, m: 0.1 },
    orange: { c: 0xe87722, r: 0.5, m: 0.1 }, glass: { c: 0x223038, r: 0.05, m: 0.2, o: 0.45 }, fuse: { c: 0xcbb68a, r: 0.6, m: 0 },
    blk: { c: 0x26282b, r: 0.7, m: 0 }, redRub: { c: 0x8e2420, r: 0.7, m: 0 }, whiteRub: { c: 0xcfd0cc, r: 0.7, m: 0 },
  };
  Y.PAL = PAL;
  Y.mat = function (key) {
    const p = PAL[key] || PAL.grey;
    const m = new T.MeshStandardMaterial({ color: p.c, roughness: p.r, metalness: p.m });
    if (p.o != null) { m.transparent = true; m.opacity = p.o; m.depthWrite = false; }
    m.userData = { key, op: p.o != null ? p.o : 1, tr: p.o != null };
    return m;
  };

  // Geometry cache
  const G = {};
  const geo = (k, f) => G[k] || (G[k] = f());
  Y.box = (w, h, d) => geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
  Y.cyl = (rt, rb, h, s = 20, open = false) => geo(`c${rt},${rb},${h},${s},${open}`, () => new T.CylinderGeometry(rt, rb, h, s, 1, open));
  Y.tor = (r, t, s = 10) => geo(`t${r},${t}`, () => new T.TorusGeometry(r, t, 8, s * 2));
  Y.sph = (r) => geo(`s${r}`, () => new T.SphereGeometry(r, 16, 12));

  // Mesh into a part. rot = [rx,ry,rz]. One material per (part, key) so highlight/x-ray is per part.
  Y.add = function (p, g, key, x = 0, y = 0, z = 0, rot) {
    let m = p.matBy[key];
    if (!m) { m = p.matBy[key] = Y.mat(key); p.mats.push(m); }
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.part = p;
    p.g.add(mesh); p.meshes.push(mesh);
    return mesh;
  };
  // A cylinder between two points
  Y.rod = function (p, a, b, r, key, s = 10) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), len = A.distanceTo(B);
    const m = Y.add(p, Y.cyl(r, r, len, s), key, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return m;
  };
  // Text decal (canvas texture on a plane). Faces +z unless rotated.
  Y.decal = function (p, text, w, h, x, y, z, o = {}) {
    const c = document.createElement('canvas'), k = 256;
    c.width = k * Math.max(1, Math.round(w / h)); c.height = k;
    const g = c.getContext('2d');
    g.fillStyle = o.bg || '#f4f1e6'; g.fillRect(0, 0, c.width, c.height);
    if (o.band) { g.fillStyle = o.band; g.fillRect(0, 0, c.width, k * 0.34); }
    g.fillStyle = o.fg || '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = String(text).split('\n');
    const fs = o.fs || Math.min(k * 0.5, (k * 0.86) / lines.length);
    g.font = `${o.bold === false ? 500 : 800} ${fs}px Segoe UI, Arial, sans-serif`;
    lines.forEach((l, i) => {
      if (o.band && i === 0) { g.fillStyle = o.bandFg || '#111'; } else g.fillStyle = o.fg || '#1b1b1b';
      const yy = o.band ? (i === 0 ? k * 0.17 : k * 0.34 + ((k * 0.66) / (lines.length - 1)) * (i - 0.5)) : (k / lines.length) * (i + 0.5);
      g.fillText(l, c.width / 2, yy, c.width * 0.94);
    });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    m.userData = { key: 'decal', op: 1, tr: false };
    p.mats.push(m);
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); if (o.ry) mesh.rotation.y = o.ry; if (o.rx) mesh.rotation.x = o.rx;
    mesh.userData.part = p; p.g.add(mesh); p.meshes.push(mesh);
    return mesh;
  };

  /* ---------- standard fittings (all face +z from a wall at z) ---------- */
  // 200 A bushing well + load-break insert (IEEE 386). Returns z of insert tip.
  Y.hvWell = function (p, x, y, z) {
    Y.add(p, Y.cyl(0.06, 0.06, 0.012), 'steel', x, y, z + 0.006, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.cyl(0.038, 0.046, 0.09), 'epoxy', x, y, z + 0.055, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.cyl(0.03, 0.04, 0.06), 'grey', x, y, z + 0.13, [Math.PI / 2, 0, 0]);
    return z + 0.16;
  };
  // Load-break elbow on an insert tip. Returns the cable exit point [x, y, z].
  Y.hvElbow = function (p, x, y, z, drop = 0.26) {
    const zc = z + 0.1;
    Y.add(p, Y.cyl(0.044, 0.044, 0.16), 'rubber', x, y, z + 0.06, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.sph(0.046), 'rubber', x, y, zc + 0.04);
    Y.add(p, Y.tor(0.022, 0.006), 'steel', x, y, zc + 0.1, [0, 0, 0]);
    Y.add(p, Y.cyl(0.012, 0.012, 0.05), 'steel', x, y, zc + 0.07, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.cyl(0.02, 0.02, 0.03), 'grey', x, y + 0.05, zc + 0.01); // test point cap
    Y.add(p, Y.cyl(0.042, 0.03, drop), 'rubber', x, y - drop / 2, zc + 0.04);
    return [x, y - drop, zc + 0.04];
  };
  Y.hvCap = function (p, x, y, z) {
    Y.add(p, Y.cyl(0.042, 0.042, 0.1), 'yellow', x, y, z + 0.03, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.tor(0.018, 0.005), 'steel', x, y, z + 0.085);
  };
  // Bay-o-net fuse holder: flange + handle + hook eye.
  Y.bayonet = function (p, x, y, z) {
    Y.add(p, Y.cyl(0.05, 0.05, 0.03), 'steel', x, y, z + 0.015, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.cyl(0.028, 0.028, 0.1), 'dark', x, y, z + 0.08, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.tor(0.026, 0.008), 'orange', x, y, z + 0.155);
  };
  // LV bushing + spade. Returns cable exit [x, y, z].
  Y.lvSpade = function (p, x, y, z, h = 0.17) {
    Y.add(p, Y.cyl(0.05, 0.06, 0.08), 'epoxy', x, y, z + 0.04, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.cyl(0.018, 0.018, 0.05), 'tin', x, y, z + 0.1, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.box(0.075, h, 0.014), 'tin', x, y - h / 2 + 0.02, z + 0.125);
    for (let i = 0; i < 3; i++) Y.add(p, Y.cyl(0.008, 0.008, 0.016), 'dark', x, y - 0.02 - i * 0.045, z + 0.125, [Math.PI / 2, 0, 0]);
    Y.add(p, Y.box(0.05, 0.06, 0.03), 'copper', x, y - h + 0.04, z + 0.142);
    return [x, y - h + 0.01, z + 0.15];
  };
  // Porcelain cable terminator (switchgear), vertical from y0 to y1.
  Y.terminator = function (p, x, y0, y1, z) {
    const h = y1 - y0;
    Y.add(p, Y.cyl(0.03, 0.045, h), 'porcelain', x, y0 + h / 2, z);
    for (let i = 0; i < 5; i++) Y.add(p, Y.cyl(0.07, 0.07, 0.012, 22), 'porcelain', x, y0 + h * 0.25 + i * h * 0.13, z);
    Y.add(p, Y.cyl(0.025, 0.025, 0.05), 'tin', x, y1 + 0.02, z);
  };

  /* ---------- Unit ---------- */
  class Unit {
    constructor(id, name, kind) {
      Object.assign(this, { id, name, kind });
      this.root = new T.Group(); this.root.userData.unit = this; this.root.name = id;
      this.parts = []; this.byId = {}; this.ports = {};
      this.openT = 0; this.openGoal = 0; this.expT = 0; this.expGoal = 0; this.xray = false; this.hl = new Set();
      this.size = { w: 1, d: 1, h: 1 };
    }
    part(id, name, desc, o = {}) {
      const g = new T.Group(); g.name = id;
      const p = {
        id, name, desc, unit: this, g, mats: [], matBy: {}, meshes: [],
        base: new T.Vector3(...(o.at || [0, 0, 0])), dir: new T.Vector3(...(o.ex || [0, 0, 0])),
        shell: !!o.shell, door: o.door || null, hideEx: o.hideEx, xrayOnly: !!o.xrayOnly, label: o.label !== false,
        conn: o.conn || '', lc: new T.Vector3(),
      };
      g.position.copy(p.base); g.userData.part = p;
      this.root.add(g); this.parts.push(p); this.byId[id] = p;
      return p;
    }
    port(name, p, xyz) { const o = new T.Object3D(); o.position.set(...xyz); p.g.add(o); this.ports[name] = o; return o; }
    finish() {
      // Part-local label centres, measured at rest.
      this.root.updateMatrixWorld(true);
      const b = new T.Box3(), inv = new T.Matrix4();
      for (const p of this.parts) {
        b.setFromObject(p.g);
        if (b.isEmpty()) continue;
        inv.copy(p.g.matrixWorld).invert();
        p.lc.copy(b.getCenter(new T.Vector3()).applyMatrix4(inv));
        if (p.door && p.door.labelAt) p.lc.set(...p.door.labelAt);
        if (p.labelAt) p.lc.set(...p.labelAt);
      }
      for (const p of this.parts) if (p.xrayOnly) p.g.visible = false;
    }
    update(dt) {
      const k = 1 - Math.exp(-dt * 4.5);
      this.openT += (this.openGoal - this.openT) * k; if (Math.abs(this.openGoal - this.openT) < 1e-3) this.openT = this.openGoal;
      this.expT += (this.expGoal - this.expT) * k; if (Math.abs(this.expGoal - this.expT) < 1e-3) this.expT = this.expGoal;
      const e = this.expT;
      for (const p of this.parts) {
        p.g.position.copy(p.base).addScaledVector(p.dir, e);
        const d = p.door;
        if (d) {
          const o = Math.min(1, Math.max(0, (this.openT - (d.delay || 0)) / (1 - (d.delay || 0))));
          const s = o * o * (3 - 2 * o);
          if (d.type === 'y') p.g.rotation.y = d.angle * s;
          else if (d.type === 'x') p.g.rotation.x = d.angle * s;
          else if (d.type === 'lift') { p.g.position.y += d.lift * s; p.g.rotation.x = (d.tilt || 0) * s; p.g.position.x += (d.slide || 0) * s; }
        }
        if (p.hideEx) p.g.visible = e < p.hideEx && (!p.xrayOnly || this.xray);
        else if (p.xrayOnly) p.g.visible = this.xray;
      }
      if (this.onUpdate) this.onUpdate(dt);
    }
    setXray(on) {
      this.xray = on;
      for (const p of this.parts) for (const m of p.mats) {
        if (!p.shell) continue;
        m.transparent = on || m.userData.tr; m.opacity = on ? 0.13 : m.userData.op; m.depthWrite = !on && !m.userData.tr;
        m.needsUpdate = true;
      }
    }
    highlight(ids, color = 0xffa000, amt = 0.32) {
      const set = new Set(ids || []);
      for (const p of this.parts) {
        const on = set.has(p.id);
        for (const m of p.mats) { m.emissive.setHex(on ? color : 0x000000); m.emissiveIntensity = on ? amt : 1; }
      }
      this.hl = set;
    }
    worldCentre(p, out) { return out.copy(p.lc).applyMatrix4(p.g.matrixWorld); }
  }
  Y.Unit = Unit;
})();
