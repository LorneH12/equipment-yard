/* The yard: sky, light, ground (see-through for underground cables), houses, shop, off-yard markers, and the cable network. */
(function () {
  const T = THREE, Y = window.Y;

  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (rep) t.repeat.set(rep, rep); return t;
  }
  const noise = (g, w, h, base, spread, n) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (Math.random() - 0.5) * spread; g.fillStyle = `rgba(${v > 0 ? 255 : 40},${v > 0 ? 240 : 30},${v > 0 ? 220 : 20},${Math.abs(v)})`; const s = Math.random() * 2.5 + 0.5; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };

  Y.buildWorld = function (scene, renderer) {
    // Sky + image-based light
    scene.background = new T.Color(0xcfe0ee);
    scene.fog = new T.Fog(0xd9e4ea, 45, 120);
    const envScene = new T.Scene();
    const sky = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
    const col = [], pos = sky.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10; const c = new T.Color().lerpColors(new T.Color(0xb39b7d), new T.Color(0xe8f1fa), Math.min(1, Math.max(0, y * 1.4 + 0.5))); col.push(c.r, c.g, c.b); }
    sky.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    envScene.add(sky);
    const sunCard = new T.Mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ color: 0xffffff })); sunCard.position.set(5, 7, 4); sunCard.lookAt(0, 0, 0); envScene.add(sunCard);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0.03).texture; scene.environmentIntensity = 0.55;

    const hemi = new T.HemisphereLight(0xe6f0ff, 0x9a8366, 1.1); scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff1dc, 2.8); sun.position.set(14, 22, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    scene.add(sun); scene.add(sun.target);

    // Ground: decomposed granite yard inside a wider desert lot. Transparent when "underground" is on.
    const dgTex = canvasTex(512, 512, (g, w, h) => noise(g, w, h, '#c9b08e', 0.35, 9000), 24);
    const ground = new T.Mesh(new T.PlaneGeometry(140, 140), new T.MeshStandardMaterial({ map: dgTex, roughness: 1, transparent: true, opacity: 1, depthWrite: true }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.renderOrder = 2; scene.add(ground);
    const soil = new T.Mesh(new T.PlaneGeometry(140, 140), new T.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => noise(g, w, h, '#7d6450', 0.3, 4000), 30), roughness: 1 }));
    soil.rotation.x = -Math.PI / 2; soil.position.y = -1.3; soil.receiveShadow = true; scene.add(soil);
    const trenchMat = new T.MeshBasicMaterial({ color: 0x6d5a45, transparent: true, opacity: 0.0, depthWrite: false });
    // Street + curb along the houses
    const street = new T.Mesh(new T.PlaneGeometry(140, 7), new T.MeshStandardMaterial({ color: 0x4a4b4e, roughness: 0.95 }));
    street.rotation.x = -Math.PI / 2; street.position.set(0, 0.012, 20); street.receiveShadow = true; scene.add(street);
    const walk = new T.Mesh(new T.BoxGeometry(140, 0.12, 1.8), new T.MeshStandardMaterial({ color: 0xbdb7ac, roughness: 0.95 })); walk.position.set(0, 0.06, 15.9); walk.receiveShadow = true; scene.add(walk);

    const props = new T.Group(); scene.add(props);
    const M = (c, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const mesh = (g, m, x, y, z, parent = props) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

    // Houses: stucco, tile hip roof, windows that light when energized, meter on the side.
    const houses = [];
    const winMat = () => new T.MeshStandardMaterial({ color: 0x2c3a44, roughness: 0.2, metalness: 0.3, emissive: 0xffc677, emissiveIntensity: 0 });
    const houseSpecs = [{ x: 10, z: 3, ry: -Math.PI / 2, c: 0xd9c3a0 }, { x: 10, z: 11, ry: -Math.PI / 2, c: 0xcfb59a }, { x: 1.5, z: 12, ry: 0, c: 0xe0cdb0 }];
    houseSpecs.forEach((h, i) => {
      const g = new T.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = h.ry; props.add(g);
      mesh(new T.BoxGeometry(7, 3, 6), M(h.c, 0.95), 0, 1.5, 0, g);
      const roof = mesh(new T.ConeGeometry(5.3, 1.6, 4), M(0xa5553a, 0.8), 0, 3.8, 0, g); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.86);
      const wm = winMat();
      for (const x of [-2.2, 0.2, 2.2]) mesh(new T.BoxGeometry(1.1, 1.1, 0.06), wm, x, 1.7, 3.01, g);
      mesh(new T.BoxGeometry(1, 2.1, 0.06), M(0x6b4a33, 0.7), -0.9, 1.05, 3.01, g);
      mesh(new T.BoxGeometry(0.9, 0.7, 0.9), M(0xb8bcc0, 0.5, 0.4), -3.9, 0.35, -1.5, g); // A/C
      const meter = mesh(new T.BoxGeometry(0.3, 0.5, 0.15), M(0x9aa1a6, 0.4, 0.6), -3.58, 1.2, 1.2, g);
      const port = new T.Object3D(); port.position.set(-3.6, 0.9, 1.2); g.add(port);
      houses.push({ id: 'house' + (i + 1), name: 'House ' + (i + 1), g, wm, port, tag: new T.Vector3(h.x, 5.2, h.z) });
    });
    // Shop: three-phase customer
    const shop = new T.Group(); shop.position.set(8, 0, -9); props.add(shop);
    mesh(new T.BoxGeometry(10, 4.4, 6), M(0xd8d2c6, 0.95), 0, 2.2, 0, shop);
    mesh(new T.BoxGeometry(10.2, 0.5, 6.2), M(0xb7643f, 0.8), 0, 4.55, 0, shop);
    const shopWin = winMat(); mesh(new T.BoxGeometry(7, 2.4, 0.06), shopWin, 0.6, 1.4, 3.01, shop);
    const signMat = new T.MeshStandardMaterial({ color: 0x2b3d52, emissive: 0x5ec8ff, emissiveIntensity: 0 });
    mesh(new T.BoxGeometry(4.5, 0.8, 0.1), signMat, 0.6, 3.5, 3.05, shop);
    mesh(new T.BoxGeometry(0.8, 1.0, 0.25), M(0x9aa1a6, 0.4, 0.6), -5.1, 1.3, 1.5, shop); // service section
    const shopPort = new T.Object3D(); shopPort.position.set(-5.15, 0.8, 1.5); shop.add(shopPort);
    const rtu = mesh(new T.BoxGeometry(2, 1, 1.4), M(0xb8bcc0, 0.5, 0.4), 2.5, 5.3, -0.5, shop);

    // Desert planting: palo verde and a couple of saguaro
    const trunk = M(0x7f9a54, 0.8), leaf = M(0x8fa55a, 0.9), sag = M(0x4f7a46, 0.8);
    const tree = (x, z, s = 1) => { const t = new T.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); props.add(t); mesh(new T.CylinderGeometry(0.12, 0.18, 1.8, 8), trunk, 0, 0.9, 0, t); for (const [a, b, c, r] of [[0, 2.3, 0, 1.3], [0.9, 2.0, 0.3, 0.9], [-0.8, 2.1, -0.4, 1.0], [0.2, 2.0, -0.9, 0.8]]) mesh(new T.SphereGeometry(r, 10, 8), leaf, a, b, c, t); };
    const saguaro = (x, z, s = 1) => { const t = new T.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); props.add(t); mesh(new T.CylinderGeometry(0.28, 0.3, 4, 12), sag, 0, 2, 0, t); mesh(new T.SphereGeometry(0.28, 12, 8), sag, 0, 4, 0, t); mesh(new T.CylinderGeometry(0.18, 0.18, 1.4, 10), sag, 0.6, 2.6, 0, t); mesh(new T.CylinderGeometry(0.18, 0.18, 0.6, 10), sag, 0.33, 1.95, 0, t).rotation.z = Math.PI / 2; };
    tree(-9, 12, 1.1); tree(16, -2, 1.2); tree(-14, 4, 0.9); tree(4, -15, 1); saguaro(-11, -11, 1); saguaro(14, 15, 0.9);
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = 20 + Math.random() * 20; mesh(new T.DodecahedronGeometry(0.15 + Math.random() * 0.3, 0), M(0x9c8670, 0.95), Math.cos(a) * r, 0.05, Math.sin(a) * r); }

    // Off-yard ends: source and loop/spare continuations. Small marker posts with a sign.
    const markers = {};
    const marker = (id, name, x, z, color) => {
      const g = new T.Group(); g.position.set(x, 0, z); props.add(g);
      mesh(new T.CylinderGeometry(0.06, 0.06, 1.3, 8), M(color, 0.6), 0, 0.65, 0, g);
      mesh(new T.BoxGeometry(0.5, 0.2, 0.05), M(color, 0.6), 0, 1.25, 0, g);
      const port = new T.Object3D(); port.position.set(0, -0.2, 0); g.add(port);
      markers[id] = { id, name, g, port, tag: new T.Vector3(x, 1.8, z) };
    };
    marker('src', 'Feeder UN-21 (fictional) from the substation', -15, -2, 0xe87722);
    marker('loop3', 'Loop to the next 3Ø transformer (dead: open point)', 0, -15, 0x6d7a86);
    marker('loop1', 'Loop to the next 1Ø transformer (dead: open point)', -9, 8, 0x6d7a86);
    marker('spare', 'Spare lateral (Way 4) to other customers', -15, -10, 0xe87722);

    return { ground, trenchMat, props, houses, shop: { g: shop, port: shopPort, win: shopWin, sign: signMat, tag: new T.Vector3(8, 6.4, -9) }, markers, sun, hemi };
  };

  /* ---------- Cables ---------- */
  const DASH = canvasTex(128, 8, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.35, '#fff'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(0.62, '#000'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  DASH.colorSpace = T.NoColorSpace;

  function rounded(pts, r) {
    const P = [pts[0]];
    for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(P[P.length - 1]) > 1e-3) P.push(pts[i]);
    const path = new T.CurvePath();
    if (P.length < 2) { path.add(new T.LineCurve3(pts[0], pts[0].clone().add(new T.Vector3(0, 0.01, 0)))); return path; }
    let prev = P[0].clone();
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], p = P[i], b = P[i + 1];
      const rr = Math.min(r, p.distanceTo(a) / 2, p.distanceTo(b) / 2);
      const p1 = p.clone().addScaledVector(a.clone().sub(p).normalize(), rr), p2 = p.clone().addScaledVector(b.clone().sub(p).normalize(), rr);
      if (prev.distanceTo(p1) > 1e-4) path.add(new T.LineCurve3(prev, p1));
      path.add(new T.QuadraticBezierCurve3(p1, p.clone(), p2)); prev = p2;
    }
    path.add(new T.LineCurve3(prev, P[P.length - 1]));
    return path;
  }

  const COL = { pri: 0xff7a1a, sec: 0xffd23a };
  class Cables {
    constructor(scene) { this.scene = scene; this.list = []; this.group = new T.Group(); scene.add(this.group); this.t = 0; }
    add(id, cls, a, b, lane, label, ends) {
      const mat = new T.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6, emissive: COL[cls], emissiveIntensity: 0, emissiveMap: DASH.clone() });
      mat.emissiveMap.needsUpdate = true; mat.emissiveMap.wrapS = T.RepeatWrapping;
      const c = { id, cls, a, b, lane, label, mat, mesh: null, key: '', live: false, len: 1, ends: ends || [] };
      this.list.push(c); return c;
    }
    route(c) {
      const A = c.a.getWorldPosition(new T.Vector3()), B = c.b.getWorldPosition(new T.Vector3());
      const key = A.toArray().map((v) => v.toFixed(3)).join() + B.toArray().map((v) => v.toFixed(3)).join();
      if (key === c.key) return; c.key = key;
      const d = -0.55 - c.lane * 0.07;
      const pts = [A, new T.Vector3(A.x, Math.min(A.y - 0.15, 0.05), A.z), new T.Vector3(A.x, d, A.z), new T.Vector3(B.x, d, A.z), new T.Vector3(B.x, d, B.z), new T.Vector3(B.x, Math.min(B.y - 0.15, 0.05), B.z), B];
      const path = rounded(pts, 0.35);
      c.len = path.getLength();
      const geo = new T.TubeGeometry(path, Math.min(400, Math.max(24, Math.round(c.len * 10))), c.cls === 'pri' ? 0.028 : 0.022, 7, false);
      if (c.mesh) { c.mesh.geometry.dispose(); c.mesh.geometry = geo; }
      else { c.mesh = new T.Mesh(geo, c.mat); c.mesh.castShadow = true; c.mesh.userData.cable = c; this.group.add(c.mesh); }
      c.mat.emissiveMap.repeat.set(Math.max(1, c.len / 0.7), 1);
    }
    update(dt, live, trace, focus) {
      this.t += dt;
      for (const c of this.list) {
        this.route(c);
        c.live = !!live(c);
        const inFocus = !focus || focus.has(c.id);
        const base = c.live ? (trace ? 2.2 : 0.9) : 0;
        c.mat.emissiveIntensity = inFocus ? base : base * 0.12;
        c.mat.color.setHex(c.live ? 0x18191b : 0x3b3e42);
        c.mat.emissiveMap.offset.x = -this.t * (trace ? 1.6 : 0.6) / 0.7 * (c.cls === 'pri' ? 1 : 0.8);
        c.mesh.visible = c.visible !== false;
      }
    }
  }
  Y.Cables = Cables;
})();
