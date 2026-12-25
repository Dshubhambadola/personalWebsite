// The 3D objects: one for each project card, and the knot in the philosophy section.
// Three.js is fetched only when those sections are close. Without WebGL2 the flat stand-ins stay.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const work = document.querySelector(".projects"), philosophy = document.querySelector(".philosophy");
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const INK = "#0c0c10", PAPER = "#f6f2e8", LIME = "#c8ff00", CYAN = "#00dcf0", CORAL = "#ff4d6d", VIOLET = "#6a48ff", GOLD = "#ffb11a";
let T;
// Backdrop, then light panels: colour, power, position, size.
const STUDIO = ["#4b4a55", ["#ffffff", 7, -3, 6, 3, 6, .2, 4], ["#ffffff", 5, -7, 1.5, 2, .2, 5, 3], ["#cfe9ff", 3, 7, 2, 1, .2, 7, 1.6], ["#ffe3cf", 2.4, 1, 1, 8, 7, 1.2, .2], ["#101014", 1, 0, -6, 0, 20, .2, 20]];
const NEON = ["#0a0618", [CYAN, 5, -5, 5, 3, 7, .2, 3], [CORAL, 5, 7, 0, 2, .2, 7, 2.4], [VIOLET, 5, -7, -1, 1, .2, 6, 4], [LIME, 3.2, 1, -6, 3, 6, .2, 1.6], ["#ffffff", 5, 2, 6, 5, 1.6, .2, 1.2]];

/* A renderer whose z = 0 plane matches CSS pixels, lit like a small photo studio. */
function studio(canvas, shadows, lamps = STUDIO) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = T.PCFShadowMap;
  const room = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
  const panel = (color, power, x, y, z, w, h, d) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })); m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m); };
  room.background = new T.Color(lamps[0]); lamps.slice(1).forEach((lamp) => panel(...lamp));
  const maker = new T.PMREMGenerator(renderer), scene = new T.Scene();
  scene.environment = maker.fromScene(room, .03).texture; maker.dispose();
  const camera = new T.PerspectiveCamera(30, 1, 100, 6000), sun = new T.DirectionalLight("#ffffff", 2.1);
  scene.add(sun, sun.target);
  const size = { w: 0, h: 0 };
  const resize = () => {
    size.w = canvas.clientWidth; size.h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, size.w < 800 ? 1.75 : 2)); renderer.setSize(size.w, size.h, false);
    const far = 1700; camera.position.set(0, 0, far); camera.aspect = size.w / size.h; camera.fov = Math.atan(size.h / 2 / far) * 360 / Math.PI; camera.updateProjectionMatrix();
    sun.position.set(-420, 640, 900);
    if (shadows) {
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 1.5; sun.shadow.bias = -.0004;
      const half = Math.max(size.w, size.h) * .62; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 2600 }); sun.shadow.camera.updateProjectionMatrix();
    }
  };
  return { renderer, scene, camera, size, resize };
}

const gloss = (color, extra) => new T.MeshPhysicalMaterial({ color, roughness: .36, clearcoat: 1, clearcoatRoughness: .12, ...extra });
const metal = (color = "#e9e9f0", extra) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: .2, ...extra });
const mesh = (geometry, material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
function outline(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
}
function slab(shape, depth, bevel = .035) {
  const g = new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 28 });
  g.translate(0, 0, -depth / 2 + bevel); return g;
}
// A disc that faces the viewer, with softly rounded edges.
function disc(radius, depth, soft = .05, segments = 96) {
  const p = [new T.Vector2(0, -depth / 2)];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; p.push(new T.Vector2(radius - soft + Math.cos(a) * soft, -depth / 2 + soft + Math.sin(a) * soft)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push(new T.Vector2(radius - soft + Math.cos(a) * soft, depth / 2 - soft + Math.sin(a) * soft)); }
  p.push(new T.Vector2(0, depth / 2));
  const g = new T.LatheGeometry(p, segments); g.rotateX(Math.PI / 2); return g;
}

/* Every builder returns { group, tilt, tick(assembled, time) }. part() remembers where a piece flies in from. */
function kit() {
  const group = new T.Group(), parts = [];
  const part = (object, from = [0, 0, 0], spin = [0, 0, 0], delay = 0) => { parts.push({ object, from, spin, delay, p: object.position.clone(), r: object.rotation.clone() }); if (!object.parent) group.add(object); return object; };
  const settle = (k) => { for (const { object, from, spin, delay, p, r } of parts) {
    const away = 1 - smooth(clamp(k * 1.5 - delay)); object.position.set(p.x + from[0] * away, p.y + from[1] * away, p.z + from[2] * away);
    object.rotation.set(r.x + spin[0] * away, r.y + spin[1] * away, r.z + spin[2] * away); } };
  return { group, part, settle };
}

function vault() {
  const { group, part, settle } = kit(), steel = metal(), ink = gloss(INK);
  part(mesh(disc(1, .26, .07), ink), [0, 0, -.2]);
  part(mesh(new T.TorusGeometry(.9, .022, 16, 96), steel, 0, 0, .135), [0, 0, .5], [0, 0, 0], .1);
  part(mesh(disc(.78, .3, .06), gloss(VIOLET, { metalness: .25 }), 0, 0, .12), [-.9, .1, .7], [0, -1.1, 0], .15);
  const wheel = new T.Group(); wheel.position.z = .44; group.add(wheel);
  wheel.add(mesh(new T.TorusGeometry(.4, .05, 20, 72), steel), mesh(disc(.13, .16, .05, 48), gloss(LIME), 0, 0, .03));
  for (let i = 0; i < 3; i++) { const arm = mesh(new T.CapsuleGeometry(.036, .78, 6, 16), steel); arm.rotation.z = i * Math.PI / 3; wheel.add(arm); }
  const axle = mesh(new T.CylinderGeometry(.09, .11, .24, 40), steel, 0, 0, .32); axle.rotation.x = Math.PI / 2; part(axle, [0, 0, .9], [0, 0, 0], .2); part(wheel, [.2, .5, 1.3], [.5, 0, 0], .25);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, long = i % 6 === 0; const t = mesh(slab(outline(long ? .1 : .055, .017, .008), .02, .004), long ? gloss(LIME) : steel, Math.cos(a) * .66, Math.sin(a) * .66, .278); t.rotation.z = a; part(t, [Math.cos(a) * .7, Math.sin(a) * .7, .5], [0, 0, 1], .2 + i * .01); }
  const bolts = [];
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, bolt = mesh(slab(outline(.32, .15, .05), .15, .035), steel, 0, 0, .06); bolt.rotation.z = a; bolt.userData.a = a; group.add(bolt); bolts.push(bolt); }
  return { group, tilt: [.12, -.5, 0], tick(k, time) {
    settle(k); const lock = smooth(k * 2.2 - 1.2), breathe = Math.sin(time * .6) * .5 + .5;
    wheel.rotation.z = -lock * Math.PI * 1.5 - breathe * .5 * lock;
    bolts.forEach((b, i) => { const out = .8 + lock * .13 + (1 - smooth(k * 1.5 - i * .02)) * 1.1; b.position.x = Math.cos(b.userData.a) * out; b.position.y = Math.sin(b.userData.a) * out; });
  } };
}

function echo() {
  const { group, part, settle } = kit(), spots = [], step = .102;
  part(mesh(disc(1.06, .16, .06), gloss(INK), 0, 0, -.12), [0, 0, -.5]);
  for (let r = -10; r <= 10; r++) for (let c = -10; c <= 10; c++) { const x = (c + (r & 1) / 2) * step, y = r * step * .866; if (Math.hypot(x, y) < .97) spots.push({ x, y, d: Math.hypot(x, y), s: Math.abs(Math.sin(c * 127.1 + r * 311.7) * 43758.5) % 1 }); }
  const pins = new T.InstancedMesh(new T.CapsuleGeometry(.036, .5, 5, 14).rotateX(Math.PI / 2), gloss("#ffffff", { roughness: .3 }), spots.length);
  pins.castShadow = pins.receiveShadow = true; pins.frustumCulled = false; group.add(pins);
  const at = new T.Object3D(), low = new T.Color("#fffaf0"), mid = new T.Color(CORAL), high = new T.Color("#ff1c49"), tint = new T.Color();
  return { group, tilt: [-.95, 0, .35], tick(k, time) {
    settle(k);
    spots.forEach(({ x, y, d, s }, i) => {
      const wave = Math.cos(d * 9.5 - time * 2.1) * .5 + .5, lift = Math.pow(wave, 2) * (.52 - d * .3), away = 1 - smooth(k * 1.7 - s * .55);
      at.position.set(x + (s - .5) * 2.4 * away, y + (((s * 7) % 1) - .5) * 2.4 * away, .02 + lift + away * (1 + s * 1.2)); at.rotation.set(away * s * 5, away * 3, 0); at.updateMatrix(); pins.setMatrixAt(i, at.matrix);
      tint.copy(low).lerp(mid, clamp(lift * 3.2)).lerp(high, clamp(lift * 3 - .75)); pins.setColorAt(i, tint);
    });
    pins.instanceMatrix.needsUpdate = true; pins.instanceColor.needsUpdate = true;
  } };
}

function speech() {
  const { group, part, settle } = kit();
  const bubble = (w, h, r, side) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); if (side < 0) { s.lineTo(-x + r + .02, -y - .34); s.lineTo(-x + r + .4, -y); } s.lineTo(x - r - .4, -y); if (side > 0) { s.lineTo(x - r - .02, -y - .3); s.lineTo(x - r, -y); } s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  part(mesh(slab(bubble(1.25, .82, .3, 1), .26, .07), gloss(VIOLET), .5, -.56, -.28), [1.2, -.9, -.2], [0, .8, -.6]);
  for (let i = 0; i < 3; i++) part(mesh(new T.SphereGeometry(.075, 32, 20), gloss(LIME), .48 + i * .24, -.74, -.1), [.9, -.8, .6], [0, 0, 0], .25 + i * .05);
  part(mesh(slab(bubble(1.86, 1.16, .4, -1), .32, .08), gloss(PAPER), -.12, .28, .08), [-.9, .8, .4], [0, -.8, .5], .08);
  const bars = [.3, .62, .95, .55, 1, .72, .42, .8, .34].map((h, i) => { const b = mesh(new T.CapsuleGeometry(.052, .5, 8, 24), gloss(i === 4 ? CORAL : INK), -.76 + i * .16, .28, .27); part(b, [(i - 4) * .12, i % 2 ? 1.1 : -1.1, .7], [0, 0, i % 2 ? 1.4 : -1.4], .2 + i * .03); return { b, h, i }; });
  return { group, tilt: [.08, -.36, .03], fit: .86, shift: -.1, tick(k, time) { settle(k); for (const { b, h, i } of bars) b.scale.y = .28 + h * 1.0 * (.55 + .45 * Math.sin(time * 3.1 + i * 1.7) * Math.sin(time * 1.3 + i * .6)); } };
}

function seal() {
  const { group, part, settle } = kit(), edge = new T.Shape(), teeth = 18;
  for (let i = 0; i <= 360; i++) { const a = i / 360 * Math.PI * 2, r = .86 + .055 * Math.cos(a * teeth); edge[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const tail = (dir) => { const s = new T.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.2, -1.02); s.lineTo(0, -.84); s.lineTo(-.2, -1.02); s.lineTo(-.2, 0); const m = mesh(slab(s, .07, .018), gloss(dir > 0 ? CORAL : "#ff2f56"), dir * .27, -.42, -.16); m.rotation.z = dir * .32; return m; };
  part(tail(-1), [-.8, -.9, 0], [0, 0, -1.2], .05); part(tail(1), [.8, -.9, 0], [0, 0, 1.2], .1);
  const face = new T.Group(); group.add(face);
  face.add(mesh(slab(edge, .24, .06), gloss(LIME)), mesh(new T.TorusGeometry(.66, .026, 16, 96), gloss(INK), 0, 0, .125));
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; face.add(mesh(new T.SphereGeometry(.017, 12, 10), gloss(INK), Math.cos(a) * .745, Math.sin(a) * .745, .122)); }
  part(face, [0, .7, .8], [.9, 1.6, 0], .1);
  const c = new T.Shape(); [[-.42, .02], [-.27, .17], [-.1, 0], [.29, .39], [.44, .24], [-.1, -.3]].forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
  part(mesh(slab(c, .2, .04), gloss(INK), 0, -.03, .22), [.2, 1, 1.4], [0, 0, -1.5], .35);
  return { group, tilt: [.05, .42, .06], lift: .14, tick(k, time) { settle(k); face.rotation.z += Math.sin(time * .5) * .12; } };
}

function coins() {
  const { group, part, settle } = kit(), coin = disc(.34, .11, .03, 72), rim = new T.TorusGeometry(.25, .013, 10, 64);
  const stack = (x, y, n, color, delay) => { for (let i = 0; i < n; i++) { const g = new T.Group(), jitter = Math.sin(i * 12.9 + x * 7) * .022, m = gloss(color, { metalness: .35, roughness: .3 }); g.position.set(x + jitter, y - jitter, i * .117); g.add(mesh(coin, m), mesh(rim, m, 0, 0, .055)); part(g, [Math.sin(i * 2.4) * .8, Math.cos(i * 1.7) * .8, 1 + i * .22], [2.4, i, 0], delay + i * .05); } };
  stack(-.6, .34, 7, GOLD, 0); stack(.02, .5, 4, PAPER, .1); stack(-.3, -.26, 3, CORAL, .15);
  const card = new T.Group(); card.position.set(.42, -.24, .42); card.rotation.set(-.32, .22, -.24); group.add(card);
  card.add(mesh(slab(outline(1.18, .74, .1), .05, .014), gloss(INK)), mesh(slab(outline(.2, .15, .03), .02, .005), metal("#ffd98a"), -.37, .1, .03), mesh(slab(outline(.62, .045, .02), .012, .003), gloss(LIME), -.16, -.2, .028));
  card.add(mesh(disc(.1, .014, .004, 40), gloss(CORAL), .3, -.2, .028), mesh(disc(.1, .014, .004, 40), gloss(CYAN), .42, -.2, .034));
  part(card, [1, -.6, 1], [.8, 1.4, .6], .25);
  return { group, tilt: [-.86, 0, .3], lift: -.05, tick(k, time) { settle(k); card.position.z += Math.sin(time * 1.1) * .05; card.rotation.y += Math.sin(time * .8) * .06; } };
}

function terminal() {
  const { group, part, settle } = kit(), body = gloss(VIOLET), view = document.createElement("canvas"); view.width = 768; view.height = 560;
  const ctx = view.getContext("2d"), skin = new T.CanvasTexture(view); skin.colorSpace = T.SRGBColorSpace; skin.anisotropy = 8;
  const shell = new T.Group(); shell.position.y = .2; group.add(shell);
  shell.add(mesh(slab(outline(1.62, 1.26, .2), .62, .09), body), mesh(slab(outline(1.4, 1.02, .13), .1, .03), gloss(INK), 0, .02, .3));
  const glass = new T.Mesh(new T.PlaneGeometry(1.24, .9), new T.MeshBasicMaterial({ map: skin })); glass.position.set(0, .02, .352); shell.add(glass);
  const stalk = mesh(new T.CylinderGeometry(.022, .022, .3, 16), metal(), .52, .76, 0), bulb = mesh(new T.SphereGeometry(.085, 32, 24), gloss(CORAL), .52, .94, 0); shell.add(stalk, bulb);
  part(shell, [0, .9, .8], [-.7, .8, 0]);
  const neck = mesh(new T.CylinderGeometry(.2, .28, .2, 48), gloss(INK), 0, -.5, 0); part(neck, [0, -.7, 0], [0, 0, 0], .1);
  const board = new T.Group(); board.position.set(0, -.76, .36); board.rotation.x = -1.02; group.add(board); board.add(mesh(slab(outline(1.62, .5, .1), .12, .04), body));
  const key = slab(outline(.105, .09, .025), .06, .015), colors = [gloss(PAPER), gloss(LIME), gloss(CORAL)]; const keys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) { const m = mesh(key, colors[r === 2 && c === 10 ? 1 : r === 0 && c === 0 ? 2 : 0], -.68 + c * .136, .14 - r * .14, .08); board.add(m); keys.push(m); }
  part(board, [0, -1, .6], [1.2, 0, 0], .2);
  const lines = ["> find_context()", "> generate_patch()", "> verify()", "merge_ready ✓"], total = lines.join("").length; let shown = -1;
  const paint = (n, blink) => {
    ctx.fillStyle = "#08090c"; ctx.fillRect(0, 0, 768, 560); ctx.font = '500 58px "DM Mono", monospace'; ctx.textBaseline = "top"; let left = n;
    lines.forEach((line, i) => { const part = line.slice(0, Math.max(0, left)), here = left >= 0 && left <= line.length; ctx.fillStyle = i === 3 ? CYAN : LIME; ctx.fillText(part, 52, 70 + i * 112); if (here && blink) ctx.fillRect(58 + ctx.measureText(part).width, 72 + i * 112, 28, 56); left -= line.length || 1; });
    skin.needsUpdate = true;
  };
  return { group, tilt: [.1, -.42, 0], tick(k, time) {
    settle(k); const n = reduced ? total : k < .75 ? 0 : Math.min(total, Math.floor((time * 15) % (total + 60))), state = n * 2 + (Math.floor(time * 2.4) & 1);
    if (state !== shown) { shown = state; paint(n, state & 1); }
    keys.forEach((key, i) => { key.position.z = .08 - (n > 0 && n < total && (n * 7) % 33 === i ? .035 : 0); });
  } };
}

function startWork() {
  const canvas = work.querySelector(".projects__objects"), track = work.querySelector(".projects__track"), { renderer, scene, camera, size, resize } = studio(canvas, true); renderer.autoClear = false;
  const floor = new T.ShadowMaterial({ opacity: .34, color: "#050510" }), sheet = new T.PlaneGeometry(1, 1);
  const cards = [...work.querySelectorAll(".project-card")].map((card, i) => {
    const model = [vault, echo, speech, seal, coins, terminal][i](), holder = new T.Group(), plane = new T.Mesh(sheet, floor); plane.receiveShadow = true;
    holder.add(model.group); scene.add(holder, plane); return { card, visual: card.querySelector(".project-card__visual"), model, holder, plane, box: {}, turn: { x: 0, y: 0, tx: 0, ty: 0 } };
  });
  const measure = () => {
    resize(); const origin = track.getBoundingClientRect(), stage = canvas.getBoundingClientRect();
    for (const c of cards) { const a = c.card.getBoundingClientRect(), v = c.visual.getBoundingClientRect();
      c.box = { x: a.left - origin.left + a.width / 2, y: a.top - stage.top + a.height / 2, w: a.width, h: a.height, vx: v.left - origin.left + v.width / 2, vy: v.top - stage.top + v.height / 2, r: Math.min(v.width, v.height) / 2 }; }
  };
  if (matchMedia("(pointer: fine)").matches && !reduced) for (const c of cards) {
    c.card.addEventListener("pointermove", (e) => { const a = c.card.getBoundingClientRect(); c.turn.tx = ((e.clientY - a.top) / a.height - .5) * .55; c.turn.ty = ((e.clientX - a.left) / a.width - .5) * .8; });
    c.card.addEventListener("pointerleave", () => { c.turn.tx = c.turn.ty = 0; });
  }
  let visible = false, frame = 0, last = 0, time = 0;
  const draw = (now) => {
    frame = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += reduced ? 0 : dt;
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
    for (const c of cards) c.holder.visible = c.plane.visible = false;
    const shift = track.getBoundingClientRect().left;
    for (const c of cards) {
      const { x, y, w, h, vx, vy, r } = c.box, middle = shift + x, left = Math.max(0, middle - w / 2), right = Math.min(size.w, middle + w / 2); if (right - left < 1) continue;
      c.plane.scale.set(w, h, 1); c.plane.position.set(middle - size.w / 2, size.h / 2 - y, 0);
      const away = (shift + vx - size.w * .5) / size.w, focus = reduced ? 1 : clamp(1.62 - Math.abs(away - .12) * 2.1), t = c.turn, ease = 1 - Math.exp(-dt * 7);
      t.x += (t.tx - t.x) * ease; t.y += (t.ty - t.y) * ease;
      c.holder.position.set(shift + vx - size.w / 2 + r * (c.model.shift ?? 0), size.h / 2 - vy + r * (c.model.lift ?? 0), r * .62); c.holder.scale.setScalar(r * .94 * (c.model.fit ?? 1));
      const [ax, ay, az] = c.model.tilt; c.holder.rotation.set(ax + t.x + Math.sin(time * .7) * .03, ay + t.y - away * .7 + Math.sin(time * .5) * .05, az);
      c.model.tick(focus, time);
      // One card at a time, cut to its edges, so loose pieces never cross into the next card.
      c.holder.visible = c.plane.visible = true; renderer.setScissor(left, size.h - y - h / 2, right - left, h); renderer.render(scene, camera); c.holder.visible = c.plane.visible = false;
    }
    if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(draw);
  };
  const wake = () => { if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  new ResizeObserver(() => { measure(); wake(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake); if (reduced) addEventListener("scroll", wake, { passive: true });
  document.fonts?.ready.then(() => { measure(); wake(); }); measure(); draw(performance.now());
}

// Complexity is a material, clarity is the craft: a tangled tube that becomes one clean ring.
function startKnot() {
  const canvas = philosophy.querySelector(".philosophy__knot"), { renderer, scene, camera, size, resize } = studio(canvas, false, NEON);
  const N = 520, M = 24, geometry = new T.BufferGeometry(), position = new T.BufferAttribute(new Float32Array((N + 1) * M * 3), 3), normal = new T.BufferAttribute(new Float32Array((N + 1) * M * 3), 3), index = [];
  position.setUsage(T.DynamicDrawUsage); normal.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; index.push(a, a + M, b, b, a + M, b + M); }
  geometry.setAttribute("position", position); geometry.setAttribute("normal", normal); geometry.setIndex(index);
  const tube = new T.Mesh(geometry, new T.MeshPhysicalMaterial({ color: "#0b0a14", roughness: .16, clearcoat: 1, clearcoatRoughness: .04, metalness: .55, envMapIntensity: 1.25 })); tube.frustumCulled = false; scene.add(tube);
  const P = Array.from({ length: N + 1 }, () => new T.Vector3()), tangent = new T.Vector3(), before = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3(), axis = new T.Vector3(), first = new T.Vector3(), frames = Array.from({ length: N + 1 }, () => [new T.Vector3(), new T.Vector3()]);
  const shape = (e, time) => {
    const m = 1 - e, s = time * .35;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2;
      P[i].set(Math.cos(a) * (1 - m * .5) + m * (.52 * Math.cos(4 * a + 1 + s) + .34 * Math.cos(7 * a + 2.1 - s)), Math.sin(a) * (1 - m * .5) + m * (.5 * Math.sin(3 * a + .4 - s) + .36 * Math.cos(6 * a + .7 + s)), m * (.46 * Math.sin(5 * a + s) + .4 * Math.cos(4 * a + .6) + .2 * Math.sin(9 * a - s))); }
    for (let i = 0; i <= N; i++) {
      tangent.subVectors(P[(i + 1) % N], P[(i - 1 + N) % N]).normalize();
      if (!i) { n.set(0, 0, 1).addScaledVector(tangent, -tangent.z).normalize(); first.copy(n); }
      else { axis.crossVectors(before, tangent); const sin = axis.length(); if (sin > 1e-6) n.applyAxisAngle(axis.divideScalar(sin), Math.asin(Math.min(1, sin))); n.addScaledVector(tangent, -n.dot(tangent)).normalize(); }
      b.crossVectors(tangent, n); frames[i][0].copy(n); frames[i][1].copy(b); before.copy(tangent);
    }
    const twist = Math.atan2(first.dot(frames[N][1]), first.dot(frames[N][0])), radius = .078 + e * .1;
    for (let i = 0, o = 0; i <= N; i++) for (let j = 0; j < M; j++, o += 3) {
      const a = j / M * Math.PI * 2 + twist * i / N, c = Math.cos(a), d = Math.sin(a), [u, v] = frames[i], x = u.x * c + v.x * d, y = u.y * c + v.y * d, z = u.z * c + v.z * d;
      normal.array[o] = x; normal.array[o + 1] = y; normal.array[o + 2] = z; position.array[o] = P[i].x + x * radius; position.array[o + 1] = P[i].y + y * radius; position.array[o + 2] = P[i].z + z * radius;
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
  let visible = false, frame = 0, last = 0, time = 0, e = 0;
  const draw = (now) => {
    frame = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += reduced ? 0 : dt;
    // Pinned on large screens: untangle over the pinned stretch. Otherwise, while scrolling in.
    const box = philosophy.getBoundingClientRect(), spare = box.height - size.h, wanted = reduced ? 1 : spare > 40 ? smooth((-box.top / spare + .25) / 1) : smooth(((innerHeight - box.top) / innerHeight - .3) / .62); e = reduced ? 1 : e + (wanted - e) * (1 - Math.exp(-dt * 5));
    shape(e, time); const small = size.w < 800, r = small ? size.w * .33 : Math.min(size.w * .21, size.h * .33);
    tube.position.set(small ? size.w * .08 : size.w * .27, small ? size.h / 2 - size.w * .5 : size.h * .1, 0); tube.scale.setScalar(r); tube.rotation.set(-.35 + (1 - e) * time * .15, .5 - e * .95, time * .12);
    renderer.render(scene, camera); if (visible && !document.hidden && !reduced) frame = requestAnimationFrame(draw);
  };
  const wake = () => { if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  new ResizeObserver(() => { resize(); wake(); }).observe(canvas); new IntersectionObserver(([x]) => { visible = x.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake); resize(); draw(performance.now());
}

if (document.createElement("canvas").getContext("webgl2")) {
  let begun = false;
  const near = new IntersectionObserver(async (entries) => {
    if (begun || !entries.some((entry) => entry.isIntersecting)) return;
    begun = true; near.disconnect();
    try { T = await import("./vendor/three.js"); startWork(); startKnot(); document.documentElement.classList.add("has-objects"); }
    catch (error) { console.warn("3D objects unavailable:", error.message); }
  }, { rootMargin: "120% 0px" });
  near.observe(work); near.observe(philosophy);
}
