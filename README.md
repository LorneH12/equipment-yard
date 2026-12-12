# Equipment Yard 3D: distribution boxes, inside out

A proof of concept: a small underground distribution yard in the browser. Learners can:
- **move the boxes** around (drag; snaps to 0.25 m and won't overlap; R turns a box 90°). The underground cables re-route live.
- **open** each box: the doors open in the right order, and the hood or lid lifts.
- turn the tank or housing to glass with **x-ray**.
- **explode** each box into its labelled parts (slider or E).
- read a **part card** for any part: what it is and what it does.
- **step through "How it works"**, 5–8 steps per box, with the camera, doors, explode and highlights driven per step.
- **operate it:** feeder breaker, switchgear Way 1 and Way 2, cable faults, secondary faults, overload, and fuse replacement. A single electrical model drives every light, cable glow, readout and house.
- **trace the power** from the substation to any box, house or the shop.

**New:** a one-minute guided **Tour**, a **Night** switch (lit windows show who has power), camera **views** (Yard, Top, Cables, Street), and a phone layout with pinch-to-zoom and two-finger pan.

Open `yard.html` straight from disk. It needs no install and works offline: three.js r170 is vendored as a global.

## The equipment (generic, illustrative; SME review pending)
Built to public standards and typical catalog sizes:
1. **Pad-mounted switchgear, 4-way, air-insulated live-front.** Ways 1 and 2 are switched (blades, interrupters, outside handles). Ways 3 and 4 are fused (power fuses, blown indicators). It has a three-phase bus, porcelain terminators, a ground bus, and doors on both faces.
2. **Three-phase pad-mount transformer, 150 kVA, 12.47GrdY/7.2 kV to 208Y/120 V.**
   - Cabinet: HV and LV compartments with a barrier between them. The LV door opens before the HV door.
   - HV side: a loop feed on six bushings (A row in, B row parked at the open point on a parking stand), three bay-o-nets, a load-break switch handle, a tap changer and a pressure-relief valve.
   - LV side: spades X0–X3, a ground strap, gauges, a drain valve and the nameplate.
   - Inside the tank: a 3-leg core with a top yoke, LV and HV windings, leads and fluid.
3. **Single-phase pad-mount transformer, 50 kVA, 7.2 kV to 120/240 V.**
   - Housing: a clamshell hood.
   - HV side: H1A elbow (H1B parked) and a bay-o-net.
   - LV side: X1, X0 and X2.
   - Inside: a wound core in two loops, and a split LV winding (that is where 120/240 comes from).
4. **Secondary pedestal.** A lift-off lid, a bracket, and L1, L2 and N connector blocks, with service taps to 3 houses.

Everything electrical comes from `src/model.js`:
- **Customer loads:** 9 kW per house and 70 kW for the shop, times the load slider.
- **Currents:** worked out from the kVA, with V = 7,200, 240 or √3·208.
- **Overload:** above 160 % for 6 s, the bay-o-net melts.

**Illustrative only.** An SME must confirm the make and model of each box, the ratings and the fusing practice before real training use. Feeder UN-21 is fictional.

## Files
- `src/kit.js`: materials, fittings (bushing well, elbow, cap, bay-o-net, spade, terminator), and the Unit/Part model (doors with order, explode vectors, x-ray, highlight).
- `src/units.js`: the four builders, with part texts and walkthrough steps.
- `src/model.js`: what is energized, the numbers, and faults and protection. Pure; it loads in node.
- `src/world.js`: sky, light, see-through ground, houses, shop, markers, and cables (rounded L-routes in the trench).
- `src/app.js`: orbit camera, dragging, picking, the panel, labels with leaders, tags, toasts, and the `window.yard` API.
- `test/yard.mjs`: 31 headless checks (desktop and a phone-sized touch screen). Run it with `node test/yard.mjs` (set PW to your playwright-core path if it is not installed locally).
- `test/render-tour.mjs`: records the guided tour frame by frame into `video/`.

## VR (added 2026-12-12)
**Enter VR** appears in the bar on a headset browser (Quest). You stand at the south edge of the yard at real scale.
- Right hand: point and pull the **trigger** to pick a box, then again for a part card, or to press a wrist-panel button. **Squeeze the grip** on a box to slide it; the cables follow and it still won't overlap. **A** = next step, **B** = explode, **stick** = snap turn 30°.
- Left hand: a **wrist panel** shows the box, the current step, the part card and buttons (step back and forward, open, x-ray, explode, close; with nothing picked: night, trace power, reset). **Stick** = walk.
- `src/vr.js` drives the same `window.yard` API. `test/vr.mjs` runs 16 checks through `window.yardVR.sim` with a fake headset. **Not yet tried on a real headset.**

## Real-world photos
The 3Ø, 1Ø and pedestal panels show a credited public photo (Wikimedia Commons, CC BY / CC BY-SA; see `photos/CREDITS.json`). The switchgear has none yet: Commons had no usable pad-mounted switchgear photo.

## Next
- **Real headset pass:** comfort, frame rate (shadows may need to drop on Quest), panel angle.
- **Swap in real equipment:** real photos and specs, or glTF models from Blender. Each `build*` function can load a model and map its nodes to parts.
- **Link from Grid Ops:** the Haboob film already opens a recloser cutaway. A transformer or switchgear chip could open this yard with `?unit=tx3`.
