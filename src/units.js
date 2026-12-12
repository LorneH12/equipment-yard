/* The four boxes. Local frame: metres, y up, the front (doors) faces +z, origin = pad centre on the ground.
   Dimensions are typical public-catalog values (reference/EQUIPMENT-REFERENCE.md), illustrative only. */
(function () {
  const T = THREE, Y = window.Y;
  const { add, box, cyl, rod, decal } = Y;
  const PI = Math.PI;

  const DANGER = ['DANGER\nHIGH VOLTAGE\nKEEP OUT', { band: '#c8312b', bandFg: '#fff', bg: '#f4f1e6' }];
  const WARN = ['WARNING\nELECTRIC EQUIPMENT\nCALL BEFORE YOU DIG', { band: '#f2c230', bandFg: '#111' }];

  /* ------------------------------------------------------------------ */
  /* 1. Three-phase pad-mount transformer, 150 kVA                       */
  /* ------------------------------------------------------------------ */
  Y.buildTx3 = function () {
    const u = new Y.Unit('tx3', 'Three-phase pad-mount transformer', 'tx3');
    u.size = { w: 2.1, d: 2.05, h: 1.35, cz: -0.1 };
    u.blurb = 'Steps the 12.47 kV primary down to 208Y/120 V for a small commercial building. Loop-feed, dead-front, 150 kVA.';
    const y0 = 0.15;

    let p = u.part('pad', 'Concrete pad', 'Reinforced pad the unit is bolted to. The opening under the front cabinet lets primary and secondary cables rise out of their conduits.');
    add(p, box(2.1, 0.15, 2.05), 'concrete', 0, 0.075, -0.1);
    add(p, box(1.7, 0.004, 0.5), 'dark', 0, 0.152, 0.55);

    p = u.part('tank', 'Tank', 'Sealed steel tank. It holds the core, windings and insulating fluid. Its front wall carries every bushing, fuse and handle you see in the cabinet.', { shell: true, ex: [0, 0, -1.45] });
    add(p, box(1.7, 1.1, 1.1), 'green', 0, y0 + 0.55, -0.3);
    add(p, box(1.66, 1.06, 0.004), 'greenIn', 0, y0 + 0.55, 0.252);
    decal(p, 'H1A', 0.07, 0.035, -0.72, 1.04, 0.256, { fs: 120 }); decal(p, 'H2A', 0.07, 0.035, -0.5, 1.04, 0.256, { fs: 120 }); decal(p, 'H3A', 0.07, 0.035, -0.28, 1.04, 0.256, { fs: 120 });
    decal(p, 'H1B', 0.07, 0.035, -0.72, 0.77, 0.256, { fs: 120 }); decal(p, 'H2B', 0.07, 0.035, -0.5, 0.77, 0.256, { fs: 120 }); decal(p, 'H3B', 0.07, 0.035, -0.28, 0.77, 0.256, { fs: 120 });

    p = u.part('cover', 'Tank cover', 'Welded lid over the tank. Only opened in a shop, never in the field.', { shell: true, ex: [0, 0.55, -1.45] });
    add(p, box(1.76, 0.04, 1.16), 'green', 0, 1.27, -0.3);
    add(p, cyl(0.04, 0.04, 0.03), 'steel', 0.6, 1.305, -0.6);

    p = u.part('fins', 'Cooling fins', 'Thin panels that add surface area. Warm fluid rises inside the tank, gives up heat through the fins and sinks again: natural circulation, no pump.', { ex: [0, 0, -2.0] });
    for (let i = 0; i < 11; i++) add(p, box(0.012, 0.8, 0.16), 'green', -0.6 + i * 0.12, 0.72, -0.93);
    add(p, box(1.28, 0.04, 0.04), 'green', 0, 1.1, -0.9); add(p, box(1.28, 0.04, 0.04), 'green', 0, 0.34, -0.9);

    p = u.part('oil', 'Insulating fluid', 'Mineral oil or natural-ester fluid. It insulates the windings from each other and from the tank, and carries heat out to the walls and fins. Shown only in x-ray.', { xrayOnly: true, hideEx: 0.05 });
    add(p, box(1.64, 1.0, 1.04), 'oil', 0, 0.66, -0.3);

    p = u.part('core', 'Core (3-leg)', 'Stacked sheets of grain-oriented silicon steel. The changing magnetic flux runs round this iron path and links the HV and LV windings of each phase. Iron is far easier for flux to travel through than air.', { tags: ['core'] });
    for (const x of [-0.5, 0, 0.5]) add(p, box(0.14, 0.74, 0.14), 'core', x, 0.66, -0.3);
    add(p, box(1.14, 0.14, 0.14), 'core', 0, 0.22, -0.3);
    add(p, box(1.22, 0.05, 0.03), 'steel', 0, 0.22, -0.2); add(p, box(1.22, 0.05, 0.03), 'steel', 0, 0.22, -0.4);
    p = u.part('yoke', 'Top yoke', 'Closes the magnetic circuit over the three legs. In the shop it is unstacked so the windings can slide off the legs.', { ex: [0, 1.75, 0] });
    add(p, box(1.14, 0.14, 0.14), 'core', 0, 1.1, -0.3);
    add(p, box(1.22, 0.05, 0.03), 'steel', 0, 1.1, -0.2); add(p, box(1.22, 0.05, 0.03), 'steel', 0, 1.1, -0.4);

    p = u.part('lvCoils', 'LV windings (inner)', 'Few turns of heavy copper, wound next to the core leg. Each phase makes 120 V to neutral, which is 208 V between phases.', { ex: [0, 0.62, 0] });
    ['A', 'B', 'C'].forEach((ph, i) => {
      const x = -0.5 + i * 0.5;
      add(p, cyl(0.13, 0.13, 0.62, 28), 'lvcoil#' + ph, x, 0.66, -0.3);
      for (let k = 0; k < 5; k++) add(p, cyl(0.133, 0.133, 0.012, 28), 'dark', x, 0.42 + k * 0.12, -0.3);
    });
    p = u.part('hvCoils', 'HV windings (outer)', 'Many turns of fine insulated wire around the LV winding. Each is connected from phase to ground on the 12.47 kV system, so it sees 7,200 V. 7,200 V in, 120 V out: a 60 : 1 turns ratio.', { ex: [0, 1.25, 0] });
    ['A', 'B', 'C'].forEach((ph, i) => {
      const x = -0.5 + i * 0.5;
      add(p, cyl(0.2, 0.2, 0.58, 32), 'hvcoil#' + ph, x, 0.66, -0.3);
      for (let k = 0; k < 4; k++) add(p, cyl(0.203, 0.203, 0.02, 32), 'paper', x, 0.45 + k * 0.14, -0.3);
    });
    p = u.part('leads', 'Internal leads', 'Insulated leads from the windings up to the fuses, the HV bushings and the LV spades.', { hideEx: 0.25 });
    [-0.72, -0.5, -0.28].forEach((xb, i) => { const x = -0.5 + i * 0.5; rod(p, [x + 0.08, 0.96, -0.2], [x + 0.08, 1.14, -0.05], 0.012, 'paper'); rod(p, [x + 0.08, 1.14, -0.05], [xb, 1.13, 0.24], 0.012, 'paper'); });
    [0.25, 0.5, 0.75].forEach((xs, i) => { const x = -0.5 + i * 0.5; rod(p, [x + 0.1, 0.97, -0.38], [x + 0.25, 1.18, -0.38], 0.02, 'copper'); rod(p, [x + 0.25, 1.18, -0.38], [xs, 1.0, 0.24], 0.02, 'copper'); });

    p = u.part('tap', 'Tap changer', 'Changes the HV turn count in 2.5 % steps (±5 %) to raise or lower the output voltage. Turned only when the unit is de-energized.', { ex: [0, 0.2, 0.55] });
    add(p, cyl(0.05, 0.05, 0.09), 'paper', -0.12, 0.75, 0.05, [PI / 2, 0, 0]);
    rod(p, [-0.12, 0.75, 0.1], [-0.12, 0.75, 0.3], 0.01, 'steel');
    add(p, box(0.12, 0.025, 0.02), 'yellow', -0.12, 0.75, 0.31);

    p = u.part('hvWells', 'HV bushing wells & inserts', 'Six 200 A load-break bushings. H1A–H3A take the feed in, and H1B–H3B carry the loop on to the next transformer.', { ex: [0, 0, 0.5] });
    for (const x of [-0.72, -0.5, -0.28]) { Y.hvWell(p, x, 0.95, 0.25); Y.hvWell(p, x, 0.68, 0.25); }
    p = u.part('elbows', 'Load-break elbows (A row)', 'Insulated, shielded cable connectors (IEEE 386). With a hot stick on the pulling eye they can be made or broken under load. The test point shows if the cable is energized.', { ex: [0, 0, 0.95] });
    ['1', '2', '3'].forEach((n, i) => { const e = Y.hvElbow(p, -0.72 + i * 0.22, 0.95, 0.41, 0.24); u.port('H' + n + 'A', p, e); });
    p = u.part('caps', 'Insulated caps (B row)', 'Cover the B-row bushings while their cables sit on the parking stand. A bare bushing is never left energized and open.', { ex: [0, 0, 0.75] });
    for (const x of [-0.72, -0.5, -0.28]) Y.hvCap(p, x, 0.68, 0.41);
    p = u.part('parking', 'Parking stand & parked elbows', 'The loop\'s open point. The B-row cables continue to the next transformer, but their elbows are parked here on insulated feed-through bushings, so no current flows on to the next unit.', { ex: [0, -0.05, 1.25] });
    add(p, box(0.72, 0.04, 0.04), 'steel', -0.4, 0.42, 0.27);
    ['1', '2', '3'].forEach((n, i) => { const x = -0.61 + i * 0.22; const tip = Y.hvWell(p, x, 0.42, 0.29); const e = Y.hvElbow(p, x, 0.42, tip, 0.2); u.port('H' + n + 'B', p, e); });
    p = u.part('bayonets', 'Bay-o-net fuses', 'One per phase, under oil. A sensing link melts on a secondary fault or overload. A current-limiting backup fuse inside the tank clears internal faults. Replaced from outside with a hot stick.', { ex: [0, 0.15, 0.6] });
    for (const x of [-0.72, -0.5, -0.28]) Y.bayonet(p, x, 1.14, 0.25);
    p = u.part('lbor', 'Load-break switch handle', 'Operates an internal switch to de-energize the windings without pulling the elbows (an option on many units).', { ex: [0, 0.1, 0.55] });
    add(p, cyl(0.035, 0.035, 0.03), 'steel', -0.1, 0.98, 0.265, [PI / 2, 0, 0]);
    add(p, box(0.03, 0.14, 0.025), 'yellow', -0.1, 0.98, 0.29);
    p = u.part('prv', 'Pressure-relief valve', 'Vents gas if a fault inside the tank raises the pressure.', { ex: [0, 0.2, 0.55] });
    add(p, cyl(0.025, 0.025, 0.05), 'brass', -0.1, 1.18, 0.275, [PI / 2, 0, 0]);
    add(p, Y.tor(0.02, 0.005), 'steel', -0.1, 1.18, 0.305);

    p = u.part('lvSpades', 'LV spade bushings', 'X1, X2 and X3 carry the three phases out at 208Y/120 V, and X0 is the neutral. Secondary cable lugs bolt to these flat spades.', { ex: [0, 0, 0.6] });
    [['X1', 0.25, 1.0], ['X2', 0.5, 1.0], ['X3', 0.75, 1.0], ['X0', 0.62, 0.72]].forEach(([n, x, y]) => { const e = Y.lvSpade(p, x, y, 0.25); u.port(n, p, e); });
    p = u.part('ground', 'Neutral-to-ground strap & pad', 'Bonds X0 and the tank to the ground grid. This gives fault current a path home, so a fault blows the fuse.', { ex: [0.1, 0, 0.8] });
    rod(p, [0.62, 0.6, 0.39], [0.82, 0.32, 0.29], 0.008, 'copper');
    add(p, box(0.12, 0.08, 0.02), 'copper', 0.82, 0.3, 0.26);
    rod(p, [0.82, 0.26, 0.28], [0.82, 0.14, 0.4], 0.006, 'copper');
    p = u.part('gauges', 'Liquid-level & temperature gauges', 'Show the fluid level and the top-oil temperature. A drag hand records the peak since it was last reset.', { ex: [0, 0, 0.7] });
    for (const x of [0.16, 0.34]) { add(p, cyl(0.055, 0.055, 0.03, 24), 'steel', x, 0.52, 0.265, [PI / 2, 0, 0]); add(p, cyl(0.045, 0.045, 0.004, 24), 'white', x, 0.52, 0.282, [PI / 2, 0, 0]); add(p, box(0.004, 0.035, 0.002), 'red', x, 0.53, 0.286); }
    p = u.part('drain', 'Drain valve & sampler', 'Used to take fluid samples for lab testing, and to drain the tank.', { ex: [0.15, 0, 0.6] });
    add(p, cyl(0.03, 0.03, 0.08), 'brass', 0.8, 0.22, 0.29, [PI / 2, 0, 0]); add(p, cyl(0.012, 0.012, 0.05), 'brass', 0.8, 0.2, 0.33);
    p = u.part('nameplate', 'Nameplate', 'kVA, voltages, impedance, taps, fluid and weight. Crews read it to confirm they have the right unit before they work on it.', { ex: [0, 0, 0.6] });
    decal(p, 'TRANSFORMER · 3 PHASE\n150 kVA   Z 2.1 %\n12470GrdY/7200 - 208Y/120\nILLUSTRATIVE ONLY', 0.24, 0.12, 0.55, 0.42, 0.256, { bg: '#d9dcd6', bold: false });

    p = u.part('barrier', 'Compartment barrier', 'A steel barrier between the HV and LV sides. Someone working in the LV side cannot reach primary parts.', { ex: [0, 0, 1.6], hideEx: 0.6 });
    add(p, box(0.015, 1.1, 0.6), 'greenIn', 0.0, 0.7, 0.55);
    p = u.part('hood', 'Cabinet hood & sides', 'Tamper-resistant steel enclosure. No exposed hinges or screws.', { shell: true, ex: [0, 1.0, 0.7] });
    add(p, box(0.025, 1.17, 0.62), 'green', -0.9, 0.735, 0.55); add(p, box(0.025, 1.17, 0.62), 'green', 0.9, 0.735, 0.55);
    add(p, box(1.84, 0.035, 0.66), 'green', 0, 1.33, 0.56);
    p = u.part('doorHV', 'HV door', 'Can only open after the LV door: a bolt behind the LV door holds it shut (IEEE C57.12.34 layout).', { shell: true, at: [-0.9, 0.15, 0.87], ex: [-0.3, 0, 1.0], door: { type: 'y', angle: -1.95, delay: 0.45 } });
    add(p, box(0.9, 1.14, 0.025), 'green', 0.45, 0.58, 0);
    decal(p, ...DANGER.slice(0, 1), 0.3, 0.2, 0.45, 0.85, 0.014, DANGER[1]);
    p = u.part('doorLV', 'LV door', 'Locked with a penta-head bolt and a padlock. It is opened first.', { shell: true, at: [0.9, 0.15, 0.87], ex: [0.3, 0, 1.0], door: { type: 'y', angle: 1.95 } });
    add(p, box(0.9, 1.14, 0.025), 'green', -0.45, 0.58, 0);
    add(p, cyl(0.025, 0.025, 0.03, 5), 'steel', -0.82, 0.6, 0.02, [PI / 2, 0, 0]);
    add(p, box(0.06, 0.1, 0.03), 'steel', -0.82, 0.45, 0.02);
    decal(p, WARN[0], 0.3, 0.2, -0.45, 0.85, 0.014, WARN[1]);

    u.finish();
    u.steps = [
      { t: 'Closed and locked', x: 'From outside, all you see is a green tamper-resistant box. Primary cables from switchgear Way 2 arrive under the pad, and secondary cables leave for the shop.', open: 0, exp: 0, xray: false, parts: [] },
      { t: 'LV door first', x: 'Opening order is set by the cabinet: the LV door (right) opens first, then the HV door (left), whose bolt sits behind the LV door.', open: 1, parts: ['doorLV', 'doorHV'] },
      { t: 'Power comes in: elbows', x: 'Three 12.47 kV cables end in load-break elbows on the A row (H1A–H3A). The B row is the loop out to the next transformer. Its elbows are parked: this is the open point.', open: 1, parts: ['elbows', 'hvWells', 'parking', 'caps'] },
      { t: 'Protection: bay-o-net fuses', x: 'Each phase passes a bay-o-net fuse in oil before reaching its winding. A secondary fault or overload melts it and takes only this transformer off. Try "Fault on secondary" below.', open: 1, parts: ['bayonets'] },
      { t: 'Inside the tank', x: 'In x-ray the tank turns glass. Three core legs each carry an HV winding outside an LV winding, all under insulating fluid.', open: 1, xray: true, parts: ['core', 'hvCoils', 'lvCoils', 'oil'] },
      { t: 'How it steps the voltage down', x: 'AC current in the HV winding makes a changing magnetic flux in the iron. The same flux passes through the LV winding and induces a voltage. 60 times more turns on the HV side means 7,200 V in and 120 V out.', open: 1, xray: true, parts: ['hvCoils', 'lvCoils', 'core'] },
      { t: 'Exploded', x: 'Pulled apart: tank and fins back, top yoke up, windings lifted off their legs, and every front-wall fitting forward of the tank.', open: 1, exp: 1, xray: false, parts: ['yoke', 'hvCoils', 'lvCoils'] },
      { t: 'Power goes out: spades', x: 'X1, X2 and X3 (phases) and X0 (neutral, bonded to ground) feed the shop at 208Y/120 V.', open: 1, exp: 0, parts: ['lvSpades', 'ground'] },
    ];
    return u;
  };

  /* ------------------------------------------------------------------ */
  /* 2. Single-phase pad-mount transformer, 50 kVA                       */
  /* ------------------------------------------------------------------ */
  Y.buildTx1 = function () {
    const u = new Y.Unit('tx1', 'Single-phase pad-mount transformer', 'tx1');
    u.size = { w: 1.2, d: 1.25, h: 0.95, cz: -0.02 };
    u.blurb = 'The neighbourhood transformer. It takes one 7.2 kV phase and makes 120/240 V for the houses on this pedestal. Loop feed, 50 kVA.';
    const y0 = 0.12;
    let p = u.part('pad', 'Concrete pad', 'Precast pad with a cable opening under the front compartment.');
    add(p, box(1.2, 0.12, 1.25), 'concrete', 0, 0.06, -0.02);
    add(p, box(0.85, 0.004, 0.36), 'dark', 0, 0.122, 0.28);

    p = u.part('tank', 'Tank', 'Steel tank with the core, coil and fluid. The front wall carries the bushings and fuse.', { shell: true, ex: [0, 0, -1.0] });
    add(p, box(0.9, 0.75, 0.55), 'green', 0, y0 + 0.375, -0.225);
    add(p, box(0.86, 0.72, 0.004), 'greenIn', 0, y0 + 0.375, 0.052);
    decal(p, 'H1A', 0.07, 0.035, -0.33, 0.69, 0.056, { fs: 120 }); decal(p, 'H1B', 0.07, 0.035, -0.13, 0.69, 0.056, { fs: 120 });
    decal(p, 'X1', 0.05, 0.035, 0.13, 0.76, 0.056, { fs: 120 }); decal(p, 'X0', 0.05, 0.035, 0.25, 0.6, 0.056, { fs: 120 }); decal(p, 'X2', 0.05, 0.035, 0.37, 0.76, 0.056, { fs: 120 });
    p = u.part('cover', 'Tank cover', 'Welded lid. Opened only in a shop.', { shell: true, ex: [0, 0.4, -1.0] });
    add(p, box(0.94, 0.03, 0.59), 'green', 0, 0.885, -0.225);
    p = u.part('oil', 'Insulating fluid', 'Insulates and cools the core and coil. Shown only in x-ray.', { xrayOnly: true, hideEx: 0.05 });
    add(p, box(0.86, 0.66, 0.51), 'oil', 0, 0.45, -0.225);

    const loop = (p, sx) => { // one wound-core loop, outer 0.24 x 0.44, bar 0.05
      add(p, box(0.24, 0.05, 0.14), 'core', sx * 0.12, 0.265, -0.25); add(p, box(0.24, 0.05, 0.14), 'core', sx * 0.12, 0.655, -0.25);
      add(p, box(0.05, 0.44, 0.14), 'core', sx * 0.215, 0.46, -0.25); add(p, box(0.05, 0.44, 0.14), 'core', sx * 0.025, 0.46, -0.25);
    };
    p = u.part('coreL', 'Wound core (left loop)', 'Grain-oriented steel strip wound into a loop, cut and laced through the coil. Two loops share the coil\'s centre, so the flux has two return paths.', { ex: [-0.5, 0, 0] }); loop(p, -1);
    p = u.part('coreR', 'Wound core (right loop)', 'The second core loop. Together the two loops make a "shell-form" magnetic path around the coil.', { ex: [0.5, 0, 0] }); loop(p, 1);
    p = u.part('lvCoil', 'LV winding (split)', 'Two 120 V halves in series. The centre tap is X0 (neutral), so X1–X0 = 120 V, X0–X2 = 120 V and X1–X2 = 240 V.', { ex: [0, 0.38, 0] });
    add(p, cyl(0.085, 0.085, 0.3, 28), 'lvcoil#A', 0, 0.46, -0.25);
    add(p, cyl(0.087, 0.087, 0.012, 28), 'dark', 0, 0.46, -0.25);
    p = u.part('hvCoil', 'HV winding', 'Connected from one phase of the 12.47 kV system to neutral: 7,200 V. 7,200 : 240 is a 30 : 1 turns ratio.', { ex: [0, 0.72, 0] });
    add(p, cyl(0.13, 0.13, 0.3, 32), 'hvcoil#A', 0, 0.46, -0.25);
    for (let k = 0; k < 3; k++) add(p, cyl(0.133, 0.133, 0.015, 32), 'paper', 0, 0.36 + k * 0.1, -0.25);
    p = u.part('leads', 'Internal leads', 'Leads from the coil to the fuse, the HV bushings and the LV spades.', { hideEx: 0.25 });
    rod(p, [-0.06, 0.62, -0.2], [-0.23, 0.78, 0.04], 0.01, 'paper');
    rod(p, [0.05, 0.6, -0.2], [0.13, 0.68, 0.04], 0.015, 'copper'); rod(p, [0.07, 0.58, -0.2], [0.37, 0.68, 0.04], 0.015, 'copper'); rod(p, [0.06, 0.46, -0.17], [0.25, 0.52, 0.04], 0.015, 'copper');

    p = u.part('hvWells', 'HV bushing wells & inserts', 'H1A is the feed in. H1B is the loop on to the next transformer.', { ex: [0, 0, 0.45] });
    Y.hvWell(p, -0.33, 0.6, 0.05); Y.hvWell(p, -0.13, 0.6, 0.05);
    p = u.part('elbow', 'Load-break elbow (H1A)', '200 A load-break elbow on the incoming 7.2 kV cable from switchgear Way 3.', { ex: [0, 0, 0.8] });
    u.port('H1A', p, Y.hvElbow(p, -0.33, 0.6, 0.21, 0.22));
    p = u.part('cap', 'Insulated cap (H1B)', 'Caps the H1B bushing while the loop cable is parked.', { ex: [0, 0, 0.7] });
    Y.hvCap(p, -0.13, 0.6, 0.21);
    p = u.part('parking', 'Parking stand & parked elbow', 'The open point of this loop. The cable to the next transformer is parked here, insulated and dead-ended.', { ex: [0, -0.05, 1.05] });
    add(p, box(0.32, 0.035, 0.035), 'steel', -0.22, 0.31, 0.07);
    { const tip = Y.hvWell(p, -0.22, 0.31, 0.09); u.port('H1B', p, Y.hvElbow(p, -0.22, 0.31, tip - 0.04, 0.16)); }
    p = u.part('bayonet', 'Bay-o-net fuse', 'The one fuse between the 7.2 kV cable and the winding. It melts on a secondary fault or a long overload, and only these houses lose power.', { ex: [0, 0.12, 0.55] });
    Y.bayonet(p, -0.23, 0.78, 0.05);
    p = u.part('lvSpades', 'LV spade bushings', 'X1 and X2 are the two 120 V legs. X0 is the neutral, bonded to ground and the tank.', { ex: [0, 0, 0.55] });
    [['X1', 0.13, 0.68], ['X2', 0.37, 0.68], ['X0', 0.25, 0.52]].forEach(([n, x, y]) => u.port(n, p, Y.lvSpade(p, x, y, 0.05, 0.15)));
    p = u.part('ground', 'Ground strap & pad', 'Bonds X0 to the tank and the ground rod.', { ex: [0.1, 0, 0.75] });
    rod(p, [0.25, 0.4, 0.19], [0.39, 0.26, 0.08], 0.007, 'copper'); add(p, box(0.1, 0.06, 0.02), 'copper', 0.39, 0.25, 0.06); rod(p, [0.39, 0.22, 0.08], [0.39, 0.12, 0.18], 0.005, 'copper');
    p = u.part('nameplate', 'Nameplate', 'Rating and voltages. Crews confirm them before they work on the unit.', { ex: [0, 0, 0.55] });
    decal(p, '1 PHASE  50 kVA\n7200 - 120/240 V\nILLUSTRATIVE', 0.16, 0.08, 0.32, 0.3, 0.056, { bg: '#d9dcd6', bold: false });
    p = u.part('barrier', 'HV/LV barrier', 'Insulating barrier between the primary and secondary sides of the compartment.', { ex: [0, 0, 1.1], hideEx: 0.6 });
    add(p, box(0.012, 0.66, 0.36), 'greenIn', 0.02, 0.45, 0.24);
    p = u.part('hood', 'Hood (clamshell lid)', 'One piece covering the top and front. Unlock the penta-head bolt and it lifts up and back on a hinge along the tank top.', { shell: true, at: [0, 0.9, 0.05], ex: [0, 0.75, 0.75], door: { type: 'x', angle: -1.85, labelAt: [0, -0.2, 0.47] } });
    add(p, box(0.95, 0.025, 0.47), 'green', 0, 0.0125, 0.235);
    add(p, box(0.95, 0.78, 0.025), 'green', 0, -0.39, 0.46);
    add(p, box(0.025, 0.78, 0.46), 'green', -0.4625, -0.39, 0.235); add(p, box(0.025, 0.78, 0.46), 'green', 0.4625, -0.39, 0.235);
    add(p, cyl(0.022, 0.022, 0.03, 5), 'steel', 0.36, -0.55, 0.475, [PI / 2, 0, 0]);
    decal(p, DANGER[0], 0.26, 0.17, 0, -0.3, 0.474, DANGER[1]);
    u.finish();
    u.steps = [
      { t: 'The neighbourhood transformer', x: 'This unit serves the three houses on the pedestal. One 7.2 kV phase comes in from switchgear Way 3. 120/240 V goes out to the pedestal.', open: 0, exp: 0, xray: false, parts: [] },
      { t: 'Lift the hood', x: 'The hood is one piece. Undo the penta-head bolt and it swings up and back. HV is on the left and LV on the right (IEEE C57.12.38).', open: 1, parts: ['hood'] },
      { t: 'HV side', x: 'The feed lands on H1A through a load-break elbow. H1B would continue the loop, but its cable is parked on the stand: this is the open point.', open: 1, parts: ['elbow', 'hvWells', 'parking', 'cap'] },
      { t: 'The fuse', x: 'A bay-o-net fuse sits between the cable and the winding. Use "Fault on secondary" and watch which houses go dark.', open: 1, parts: ['bayonet'] },
      { t: 'Core & coil', x: 'One coil (HV outside, LV inside) laced through two wound-steel core loops.', open: 1, xray: true, parts: ['coreL', 'coreR', 'hvCoil', 'lvCoil'] },
      { t: 'Where 120/240 comes from', x: 'The LV winding is split in two halves with the centre tap brought out as X0. Each half gives 120 V, and both in series give 240 V: lights on 120, A/C and range on 240.', open: 1, xray: true, parts: ['lvCoil', 'lvSpades'] },
      { t: 'Exploded', x: 'The core loops slide out sideways and the windings lift. Fittings move forward off the tank wall.', open: 1, exp: 1, xray: false, parts: ['coreL', 'coreR', 'hvCoil', 'lvCoil'] },
    ];
    return u;
  };

  /* ------------------------------------------------------------------ */
  /* 3. Pad-mounted switchgear, 4-way air-insulated live-front           */
  /* ------------------------------------------------------------------ */
  Y.buildSwgr = function () {
    const u = new Y.Unit('swgr', 'Pad-mounted switchgear (4-way)', 'swgr');
    u.size = { w: 2.1, d: 1.85, h: 1.5, cz: 0 };
    u.blurb = 'A switching and fusing hub on the underground feeder. Two switched ways (front) and two fused ways (back) share one three-phase bus.';
    u.blades = { w1: [], w2: [] }; u.blown = { w3: [], w4: [] }; u.handles = {};
    const PH = ['A', 'B', 'C'], busY = { A: 1.36, B: 1.28, C: 1.2 };
    const cols = (c) => [c - 0.25, c, c + 0.25];

    let p = u.part('pad', 'Concrete pad', 'Pad with a large window: all twelve cables rise through it.');
    add(p, box(2.1, 0.15, 1.85), 'concrete', 0, 0.075, 0);
    add(p, box(1.8, 0.004, 1.5), 'dark', 0, 0.152, 0);
    p = u.part('housing', 'Housing (roof & ends)', 'Tamper-resistant steel enclosure. Doors on both faces give access to each way.', { shell: true, ex: [0, 1.2, 0] });
    add(p, box(1.95, 0.04, 1.65), 'green', 0, 1.47, 0);
    add(p, box(0.03, 1.32, 1.62), 'green', -0.96, 0.81, 0); add(p, box(0.03, 1.32, 1.62), 'green', 0.96, 0.81, 0);
    p = u.part('barriers', 'Barriers', 'Insulating barriers between ways and between front and back. Only the way you have opened is within reach.', { ex: [0, 0, 0], hideEx: 0.35 });
    add(p, box(1.86, 1.0, 0.015), 'greenIn', 0, 0.65, 0);
    add(p, box(0.015, 1.15, 0.78), 'greenIn', 0, 0.72, 0.41); add(p, box(0.015, 1.15, 0.78), 'greenIn', 0, 0.72, -0.41);

    p = u.part('bus', 'Three-phase bus', 'Three copper bars, A, B and C, run the length of the gear. Every way connects to the same bus, so power from the source way can leave by any other way.', { ex: [0, 0.75, 0] });
    for (const ph of PH) add(p, box(1.74, 0.05, 0.03), 'copper#' + ph, 0, busY[ph], 0);
    for (const ph of PH) for (const x of [-0.7, 0, 0.7]) add(p, box(0.04, 0.06, 0.06), 'epoxy', x, busY[ph] - 0.05, 0.035);
    p = u.part('risers', 'Bus taps', 'Short copper connections from the bus down to each way\'s switch jaw or fuse clip.', { ex: [0, 0.38, 0] });
    for (const [c, z] of [[-0.475, 0.45], [0.475, 0.45], [-0.475, -0.45], [0.475, -0.45]])
      cols(c).forEach((x, i) => { const y = busY[PH[i]]; rod(p, [x, 1.06, z], [x, y, z], 0.014, 'copper'); rod(p, [x, y, z], [x, y, 0], 0.014, 'copper'); });

    p = u.part('term', 'Cable terminators', 'Porcelain terminators where each 12.47 kV cable ends. The sheds lengthen the surface path, so current can\'t creep across to ground.', { ex: [0, -0.15, 0] });
    for (const [c, z, w] of [[-0.475, 0.45, 'W1'], [0.475, 0.45, 'W2'], [-0.475, -0.45, 'W3'], [0.475, -0.45, 'W4']])
      cols(c).forEach((x, i) => { Y.terminator(p, x, 0.3, 0.62, z); u.port(w + PH[i], p, [x, 0.3, z]); });

    const swWay = (id, c, label) => {
      const q = u.part(id, label + ' load-interrupter switch', 'Three blades on one gang-operated shaft. They open and close together, and an interrupter at each jaw breaks the arc so the way can be switched under load.', { ex: [0, 0.1, 0.65] });
      cols(c).forEach((x) => {
        add(q, box(0.06, 0.06, 0.06), 'tin', x, 0.65, 0.45);
        add(q, box(0.05, 0.06, 0.08), 'tin', x, 1.04, 0.45);
        add(q, box(0.08, 0.12, 0.07), 'grey', x, 1.03, 0.39);
        const pv = new T.Group(); pv.position.set(x, 0.67, 0.45); q.g.add(pv);
        const b = add(q, box(0.022, 0.36, 0.05), 'copper', 0, 0.18, 0); pv.add(b);
        u.blades[id === 'sw1' ? 'w1' : 'w2'].push(pv);
      });
      rod(q, [c - 0.33, 0.8, 0.36], [c + 0.33, 0.8, 0.36], 0.016, 'paper');
      return q;
    };
    swWay('sw1', -0.475, 'Way 1'); swWay('sw2', 0.475, 'Way 2');
    const fuseWay = (id, c, label, key) => {
      const q = u.part(id, label + ' power fuses', 'Three power fuses in clips. A fault downstream melts the fuse of the faulted phase only, so the rest of the gear stays on. A red indicator pops out when a fuse has operated.', { ex: [0, 0.1, -0.65] });
      cols(c).forEach((x, i) => {
        add(q, box(0.06, 0.06, 0.06), 'tin', x, 0.66, -0.45); add(q, box(0.06, 0.06, 0.06), 'tin', x, 1.06, -0.45);
        add(q, cyl(0.045, 0.045, 0.3, 20), 'fuse', x, 0.86, -0.45);
        add(q, cyl(0.05, 0.05, 0.04, 20), 'tin', x, 0.72, -0.45); add(q, cyl(0.05, 0.05, 0.04, 20), 'tin', x, 1.0, -0.45);
        const ind = add(q, cyl(0.016, 0.016, 0.06, 12), 'red', x, 0.7, -0.5, [PI / 2, 0, 0]); ind.visible = false;
        u.blown[key].push(ind);
      });
      return q;
    };
    fuseWay('fu3', -0.475, 'Way 3', 'w3'); fuseWay('fu4', 0.475, 'Way 4', 'w4');
    p = u.part('gndbus', 'Ground bus', 'Bare copper bar along both faces. Cable shields and the enclosure bond to it, and crews clip grounding sets onto it.', { ex: [0, -0.2, 0] });
    add(p, box(1.7, 0.03, 0.012), 'copper', 0, 0.22, 0.74); add(p, box(1.7, 0.03, 0.012), 'copper', 0, 0.22, -0.74);
    for (const [hid, x, z] of [['w1', -0.98, 0.45], ['w2', 0.98, 0.45]]) {
      const q = u.part('handle' + hid.slice(1), 'Way ' + hid.slice(1) + ' operating handle', 'Outside the cabinet, on the end wall. The operator throws the switch from here with the doors closed. A padlock holds it open while a crew works downstream.', { ex: [x < 0 ? -0.6 : 0.6, 0, 0] });
      add(q, cyl(0.06, 0.06, 0.03, 20), 'steel', x, 0.95, z, [0, 0, PI / 2]);
      const pv = new T.Group(); pv.position.set(x + (x < 0 ? -0.03 : 0.03), 0.95, z); q.g.add(pv);
      const h = add(q, box(0.03, 0.3, 0.04), 'yellow', 0, -0.12, 0); pv.add(h);
      u.handles[hid] = pv;
      decal(q, 'WAY ' + hid.slice(1) + '\nO / C', 0.14, 0.09, x + (x < 0 ? -0.016 : 0.016), 1.16, z, { ry: x < 0 ? -PI / 2 : PI / 2, fs: 80 });
    }
    const door = (id, name, hx, hz, w, ang, front, text) => {
      const dir = hx < 0 ? 1 : -1;
      const q = u.part(id, name, 'Hinged access door, bolted and padlocked. Each way has its own door.', { shell: true, at: [hx, 0.15, hz], ex: [-dir * 0.2, 0, front ? 0.8 : -0.8], door: { type: 'y', angle: ang } });
      add(q, box(w, 1.28, 0.025), 'green', dir * w / 2, 0.64, 0);
      const zz = front ? 0.014 : -0.014, ry = front ? 0 : PI;
      decal(q, text, 0.32, 0.14, dir * w / 2, 1.05, zz, { ry, fs: 70, bg: '#f4f1e6' });
      decal(q, DANGER[0], 0.26, 0.17, dir * w / 2, 0.55, zz, Object.assign({ ry }, DANGER[1]));
      if (front) add(q, box(0.3, 0.12, 0.01), 'glass', dir * w / 2, 0.82, 0.016);
      return q;
    };
    door('door1', 'Way 1 door', -0.96, 0.82, 0.955, -1.9, true, 'WAY 1\nSOURCE · SWITCHED');
    door('door2', 'Way 2 door', 0.96, 0.82, 0.955, 1.9, true, 'WAY 2\nTO TX-3Ø · SWITCHED');
    door('door3', 'Way 3 door', -0.96, -0.82, 0.955, 1.9, false, 'WAY 3\nTO TX-1Ø · FUSED');
    door('door4', 'Way 4 door', 0.96, -0.82, 0.955, -1.9, false, 'WAY 4\nSPARE · FUSED');
    u.finish();
    u.setSwitch = (way, closed) => { u['sw_' + way] = closed; };
    u.onUpdate = (dt) => {
      for (const w of ['w1', 'w2']) {
        const goal = u['sw_' + w] === false ? 1 : 0;
        const pv = u.blades[w];
        const cur = pv[0].userData.t || 0, nt = cur + (goal - cur) * Math.min(1, dt * 7);
        pv.forEach((b) => { b.userData.t = nt; b.rotation.x = 1.05 * nt; });
        if (u.handles[w]) u.handles[w].rotation.z = (w === 'w1' ? -1 : 1) * 1.2 * nt;
      }
    };
    u.steps = [
      { t: 'A switching hub', x: 'Four "ways" share one bus. Way 1 brings the feeder in. Way 2 feeds the three-phase transformer. Ways 3 and 4 are fused taps.', open: 0, exp: 0, xray: false, parts: [] },
      { t: 'Doors on both faces', x: 'The front doors open onto the switched ways and the back doors onto the fused ways. Each way has its own door.', open: 1, parts: ['door1', 'door2', 'door3', 'door4'] },
      { t: 'Cables in', x: 'Every cable rises through the pad and ends on a porcelain terminator. The sheds lengthen the path across the surface.', open: 1, parts: ['term'] },
      { t: 'The bus ties it together', x: 'Three copper bars (A, B, C) run the length of the gear. Power enters on Way 1 and can leave by any way that is closed or fused.', open: 1, xray: true, parts: ['bus', 'risers'] },
      { t: 'Switched ways', x: 'Each switched way has three blades on one shaft, worked from a handle outside. Use the Way 1 / Way 2 switches below and watch the blades and what goes dark.', open: 1, xray: true, parts: ['sw1', 'sw2', 'handle1', 'handle2'] },
      { t: 'Fused ways', x: 'Ways 3 and 4 have a power fuse on each phase. A cable fault on Way 3 melts its fuse and drops only that lateral. Try "Cable fault on Way 3".', open: 1, xray: true, back: true, parts: ['fu3', 'fu4'] },
      { t: 'Exploded', x: 'The housing lifts off, the bus rises, and the switches and fuses come forward and back off the terminators.', open: 1, exp: 1, xray: false, parts: ['bus', 'sw1', 'sw2', 'fu3', 'fu4'] },
    ];
    return u;
  };

  /* ------------------------------------------------------------------ */
  /* 4. Secondary pedestal / junction box                                */
  /* ------------------------------------------------------------------ */
  Y.buildPed = function () {
    const u = new Y.Unit('ped', 'Secondary pedestal (junction box)', 'ped');
    u.size = { w: 0.6, d: 0.5, h: 0.9, cz: 0 };
    u.blurb = 'Where the 120/240 V service from the transformer splits to each house. No transformer inside: just insulated connector blocks.';
    let p = u.part('base', 'Base & ground sleeve', 'Buried sleeve with a flange at grade. Cables come up through the open bottom.');
    add(p, box(0.42, 0.05, 0.32), 'greenDk', 0, 0.025, 0);
    add(p, box(0.36, 0.2, 0.26), 'dark', 0, -0.08, 0);
    p = u.part('bracket', 'Mounting bracket', 'Galvanized channel that holds the connector blocks off the ground.', { ex: [0, 0, -0.35] });
    add(p, box(0.04, 0.72, 0.02), 'galv', 0, 0.4, -0.08);
    for (const y of [0.62, 0.48, 0.34]) add(p, box(0.3, 0.025, 0.02), 'galv', 0, y, -0.07);
    p = u.part('blocks', 'Connector blocks (L1, L2, N)', 'Insulated multi-port blocks (ANSI C119). Every conductor of one leg lands in the same block: black L1, red L2, white neutral. Set screws clamp each wire, and insulated caps cover any unused ports.', { ex: [0, 0, 0.4] });
    [['blk', 0.62, 'IN1'], ['redRub', 0.48, 'IN2'], ['whiteRub', 0.34, 'INN']].forEach(([k, y, port]) => {
      add(p, box(0.28, 0.07, 0.07), k, 0, y, -0.02);
      for (let i = 0; i < 6; i++) {
        const x = -0.11 + i * 0.044;
        add(p, cyl(0.014, 0.014, 0.05), k, x, y - 0.055, -0.02);
        add(p, cyl(0.008, 0.008, 0.02), 'tin', x, y + 0.045, -0.02);
      }
      u.port(port, p, [-0.11, y - 0.08, -0.02]);
    });
    p = u.part('taps', 'Service taps', 'Short leads from each block to the service cable of each house. Every house gets one conductor from L1, one from L2 and one from N.', { ex: [0, 0, 0.55] });
    [0, 1, 2].forEach((h) => {
      const x = -0.066 + h * 0.088;
      for (const [y, k] of [[0.62, 'blk'], [0.48, 'redRub'], [0.34, 'whiteRub']]) rod(p, [x, y - 0.08, -0.02], [x * 0.6 + 0.02 * (h - 1), 0.2, 0.04], 0.006, k);
      u.port('S' + (h + 1), p, [x * 0.6 + 0.02 * (h - 1), 0.2, 0.04]);
    });
    p = u.part('lid', 'Lid (cover)', 'Fiberglass cover that lifts straight off once the penta-head bolt is undone.', { shell: true, ex: [0, 1.0, 0], door: { type: 'lift', lift: 0.95, slide: 0.5, tilt: 0 } });
    add(p, box(0.36, 0.78, 0.018), 'fiber', 0, 0.44, 0.125); add(p, box(0.36, 0.78, 0.018), 'fiber', 0, 0.44, -0.125);
    add(p, box(0.018, 0.78, 0.26), 'fiber', -0.17, 0.44, 0); add(p, box(0.018, 0.78, 0.26), 'fiber', 0.17, 0.44, 0);
    const top = add(p, new T.CylinderGeometry(0.13, 0.13, 0.36, 20, 1, false, 0, PI), 'fiber', 0, 0.83, 0, [0, 0, PI / 2]); top.scale.set(1, 1, 1);
    decal(p, WARN[0], 0.24, 0.16, 0, 0.6, 0.135, WARN[1]);
    u.finish();
    u.steps = [
      { t: 'A junction, not a transformer', x: 'The service cable from the transformer (X1, X2, X0) comes up into this pedestal, and each house\'s service cable leaves from here.', open: 0, exp: 0, xray: false, parts: [] },
      { t: 'Lift the lid', x: 'Undo the bolt and the fiberglass lid lifts straight off.', open: 1, parts: ['lid'] },
      { t: 'One block per leg', x: 'L1 (black), L2 (red) and neutral (white) each land in their own insulated block. Every port on a block is the same conductor.', open: 1, parts: ['blocks'] },
      { t: 'Out to the houses', x: 'Each house takes one port from each block: two hot legs and a neutral, which is 120/240 V at the meter.', open: 1, parts: ['taps'] },
      { t: 'Exploded', x: 'Lid up, blocks forward off the bracket.', open: 1, exp: 1, parts: ['blocks', 'taps', 'bracket'] },
    ];
    return u;
  };
})();
