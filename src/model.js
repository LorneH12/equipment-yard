/* The yard's electrical model: one source of truth for what is energized and every number on screen.
   Illustrative values (EQUIPMENT-REFERENCE.md). Pure: no three.js. Works in the page (window.Y) and in node (module.exports). */
(function (root) {
  const Y = root.Y = root.Y || {};
  const S3 = Math.sqrt(3);
  const KV = 12.47, VPG = 7200;
  const HOUSE_KW = 9, HOUSE_PF = 0.95, SHOP_KW = 70, SHOP_PF = 0.9, SPARE_KVA = 300;
  const TX1_KVA = 50, TX3_KVA = 150;

  class Model {
    constructor() { this.reset(); }
    reset() {
      this.feeder = true;
      this.sw = { w1: true, w2: true };
      this.fuse = { w3: [true, true, true], w4: [true, true, true], bay3: [true, true, true], bay1: [true] };
      this.load = 1;
      this.over = { tx1: 0, tx3: 0 };
      this.log = [];
    }
    note(msg, kind = 'info') { this.log.push({ msg, kind, t: Date.now() }); return msg; }
    solve() {
      const f = this.fuse, L = this.load;
      const bus = this.feeder && this.sw.w1;
      const tx3P = [0, 1, 2].map(() => bus && this.sw.w2);
      const tx3S = tx3P.map((e, i) => e && f.bay3[i]);
      const tx1P = bus && f.w3[0];
      const tx1S = tx1P && f.bay1[0];
      const w4 = [0, 1, 2].map((i) => bus && f.w4[i]);
      const n3 = tx3S.filter(Boolean).length;
      const shop = n3 === 3 ? 'on' : n3 === 0 ? 'off' : 'partial';

      const houseKw = tx1S ? HOUSE_KW * L : 0;
      const tx1Kva = (3 * houseKw) / HOUSE_PF;
      const shopKw = shop === 'on' ? SHOP_KW * L : shop === 'partial' ? SHOP_KW * L * (n3 / 3) * 0.6 : 0;
      const tx3Kva = shopKw / SHOP_PF;
      const tx1Ip = (tx1Kva * 1000) / VPG, tx1Is = (tx1Kva * 1000) / 240;
      const tx3Ip = shop === 'on' ? (tx3Kva * 1000) / (S3 * KV * 1000) : n3 ? (tx3Kva * 1000) / (n3 * VPG) : 0;
      const tx3Is = shop === 'on' ? (tx3Kva * 1000) / (S3 * 208) : n3 ? (tx3Kva * 1000) / (n3 * 120) : 0;
      const spareI = (SPARE_KVA * L * 1000) / (S3 * KV * 1000);
      const w2I = tx3S.map((e) => (e ? tx3Ip : 0));
      const w3I = [tx1S ? tx1Ip : 0, 0, 0];
      const w4I = w4.map((e) => (e ? spareI : 0));
      const w1I = [0, 1, 2].map((i) => (bus ? w2I[i] + w3I[i] + w4I[i] : 0));
      return {
        bus, feeder: this.feeder, sw: { ...this.sw }, fuse: JSON.parse(JSON.stringify(f)), load: L,
        tx3: { pri: tx3P, sec: tx3S, kva: tx3Kva, rating: TX3_KVA, pct: tx3Kva / TX3_KVA, ip: tx3Ip, is: tx3Is },
        tx1: { pri: tx1P, sec: tx1S, kva: tx1Kva, rating: TX1_KVA, pct: tx1Kva / TX1_KVA, ip: tx1Ip, is: tx1Is },
        ped: { live: tx1S, houses: [0, 1, 2].map(() => ({ live: tx1S, kw: houseKw, amps: tx1S ? (houseKw * 1000) / HOUSE_PF / 240 : 0 })) },
        shop: { state: shop, phases: n3, kw: shopKw },
        ways: { w1: w1I, w2: w2I, w3: w3I, w4: w4I }, w4,
        housesLit: tx1S ? 3 : 0, customersOut: (tx1S ? 0 : 3) + (shop === 'on' ? 0 : 1),
      };
    }
    // Sustained overload melts the bay-o-net (illustrative: > 160 % for 6 s of sim time).
    tick(dt) {
      const s = this.solve();
      for (const [k, fk] of [['tx1', 'bay1'], ['tx3', 'bay3']]) {
        if (s[k].pct > 1.6) {
          this.over[k] += dt;
          if (this.over[k] > 6) { this.fuse[fk] = this.fuse[fk].map(() => false); this.over[k] = 0; this.note(`${k === 'tx1' ? 'Single-phase' : 'Three-phase'} transformer overloaded past 160 % for too long: its bay-o-net fuse${k === 'tx3' ? 's' : ''} melted. Lower the load, then replace the fuse.`, 'bad'); return true; }
        } else this.over[k] = Math.max(0, this.over[k] - dt);
      }
      return false;
    }
    /* actions: each returns a sentence for the event log */
    setFeeder(on) { this.feeder = on; return this.note(on ? 'Substation breaker closed: Feeder UN-21 is energized.' : 'Substation breaker opened: the whole yard is de-energized. Every way, transformer and house is dead.', on ? 'ok' : 'bad'); }
    setSwitch(w, closed) {
      this.sw[w] = closed;
      if (w === 'w1') return this.note(closed ? 'Way 1 closed: the bus is energized from the feeder.' : 'Way 1 opened: the source way is open, so the bus and everything after it is dead.', closed ? 'ok' : 'warn');
      return this.note(closed ? 'Way 2 closed: the three-phase transformer is energized.' : 'Way 2 opened under load: the interrupter broke the arc. The three-phase transformer and the shop are out.', closed ? 'ok' : 'warn');
    }
    fault(where) {
      const f = this.fuse;
      const s = this.solve();
      const live = { tx1: s.tx1.pri && f.bay1[0], tx3: s.tx3.pri[0] && f.bay3[0], w3: s.bus && f.w3[0], w4: s.bus && f.w4.some(Boolean) }[where];
      if (!live) return this.note('Nothing happens: this part of the yard is already de-energized. No current, no fault current.', 'info');
      if (where === 'tx1') { f.bay1[0] = false; return this.note('Fault on the single-phase secondary. Fault current flowed through the bay-o-net fuse, which melted. Only the three houses lost power, and the switchgear fuse upstream held (coordination).', 'bad'); }
      if (where === 'tx3') { f.bay3[0] = false; return this.note('Fault on X1 of the three-phase transformer. The phase-A bay-o-net melted. The shop is single-phased: lights on two phases, and three-phase motors must trip or they overheat.', 'bad'); }
      if (where === 'w3') { f.w3[0] = false; return this.note('Cable fault on the Way 3 lateral. The phase-A power fuse in Way 3 operated (red indicator out). The single-phase transformer and three houses are out. Everything else stays on.', 'bad'); }
      if (where === 'w4') { f.w4 = [false, false, false]; return this.note('Three-phase cable fault on Way 4. All three Way 4 fuses operated. The spare lateral is out, and the rest of the yard stays on.', 'bad'); }
    }
    replace(where) {
      const f = this.fuse;
      if (where === 'tx1') f.bay1 = [true];
      if (where === 'tx3') f.bay3 = [true, true, true];
      if (where === 'w3') f.w3 = [true, true, true];
      if (where === 'w4') f.w4 = [true, true, true];
      return this.note('Fuse replaced (in the field: fault found and repaired first, then re-fuse with a hot stick).', 'ok');
    }
  }
  Y.Model = Model;
  Y.NUM = { KV, VPG, HOUSE_KW, SHOP_KW, TX1_KVA, TX3_KVA };
  if (typeof module !== 'undefined') module.exports = { Model };
})(typeof window !== 'undefined' ? window : globalThis);
