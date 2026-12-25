// The signal: hairlines that carry a wave across the hero and resolve into the portrait.
// Plain WebGL2, no library. Without WebGL2 the page keeps its ordinary portrait image.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uTime, uForm, uSpacing, uStep, uAmp;
uniform vec3 uBox; uniform vec3 uPointer; uniform vec3 uPulse; uniform sampler2D uMap; uniform bool uInk;
out vec2 vMap; out float vEdge, vHalf, vForm, vLine, vX;
float hash(float n){ return fract(sin(n * 91.345) * 47453.5453); }
void main(){
  float line = float(gl_InstanceID), side = float(gl_VertexID & 1) * 2. - 1.;
  float x = float(gl_VertexID >> 1) * uStep - 20., y = (line + .5) * uSpacing;
  float nx = x / uSize.x, ny = y / uSize.y, seed = hash(line + 1.);
  vec2 map = (vec2(x, y) - uBox.xy) / uBox.z;

  // Neighbouring lines share a phase, so the field reads as folded cloth and not as a tangle.
  float fold = sin(nx * 5.2 + uTime * .42 + ny * 3.4) * .6 + sin(nx * 11.5 - uTime * .31 + ny * 7.) * .28 + sin(nx * 2.1 + uTime * .2 - ny * 5.) * .5;
  float wave = fold * uAmp;
  float form = 0., relief = 0., light = 0., body = 0.;
  if (!uInk) {
    form = smoothstep(0., 1., clamp(uForm * 1.9 - seed * .45 - abs(ny - .45) * .5, 0., 1.));
    vec2 inside = step(vec2(0.), map) * step(map, vec2(1.));
    vec4 texel = texture(uMap, clamp(map, 0., 1.)) * inside.x * inside.y;
    body = texel.a; light = dot(texel.rgb, vec3(.35, .5, .15));
    float calm = smoothstep(.72, .28, distance(map, vec2(.48, .5)));
    relief = body * (light - .3) * uSpacing * 2.6;
    float torn = (seed - .5) * 90. * body * (1. - form);
    wave = wave * mix(1., .06, calm * form) + torn;
  }
  float dx = x - uPointer.x, dy = y + wave - uPointer.y;
  float near = exp(-(dx * dx + dy * dy) / (2. * 95. * 95.)) * uPointer.z;
  wave += near * sin(dx * .055 - uTime * 7.) * 16. + near * sign(dy) * 9.;
  float ring = length(vec2(x, y) - uPulse.xy) - uPulse.z;
  wave += exp(-ring * ring / 5000.) * 26. * exp(-uPulse.z / 700.) * step(.001, uPulse.z);

  float strong = step(.86, seed);
  float idle = uInk ? .7 : mix(.38, .85, strong);
  float drawn = mix(.32, uSpacing * .47, pow(clamp(light * 1.12, 0., 1.), .8));
  vHalf = mix(idle, drawn, body * form);
  y += wave - relief * form + side * (vHalf + 1.);
  vEdge = side * (vHalf + 1.); vMap = map; vForm = form; vLine = strong; vX = nx;
  gl_Position = vec4(x / uSize.x * 2. - 1., 1. - y / uSize.y * 2., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uMap; uniform bool uInk;
in vec2 vMap; in float vEdge, vHalf, vForm, vLine, vX; out vec4 color;
void main(){
  float cover = clamp(vHalf + .5 - abs(vEdge), 0., 1.) * min(1., vHalf * 2.);
  if (uInk) { color = vec4(vec3(.02), 1.) * cover * .55; return; }
  vec2 inside = step(vec2(0.), vMap) * step(vMap, vec2(1.));
  vec4 texel = texture(uMap, clamp(vMap, 0., 1.)) * inside.x * inside.y;
  vec3 violet = vec3(.48, .36, 1.), cyan = vec3(0., .94, 1.), lime = vec3(.78, 1., 0.), coral = vec3(1., .3, .43);
  vec3 idle = mix(coral, violet, smoothstep(0., .32, vX)); idle = mix(idle, cyan, smoothstep(.3, .95, vX));
  idle = mix(idle, lime, vLine * smoothstep(.55, .1, vX));
  float rest = mix(.3, .85, vLine);
  float shade = dot(texel.rgb, vec3(.35, .5, .15));
  vec3 deep = mix(vec3(.2, .12, .62), violet, smoothstep(.04, .24, shade));
  vec3 neon = mix(deep, cyan, smoothstep(.2, .5, shade)); neon = mix(neon, vec3(.97, .98, .93), smoothstep(.5, .92, shade));
  vec3 person = mix(neon, texel.rgb * 1.25 + .04, .42);
  float halo = smoothstep(.62, .3, distance(vMap, vec2(.48, .42)));
  float field = rest * mix(1., .16, halo * vForm);
  float body = texel.a * vForm;
  color = vec4(mix(idle * field, person, body), mix(field, 1., body)) * cover;
}`;

function program(gl) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(made, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
  return made;
}

// Rough outline of the figure in the avatar, in 544ths. The dark ink line around it does the exact cut.
const OUTLINE = [150,100,166,68,198,48,245,38,292,41,334,53,362,76,376,112,374,158,392,164,400,192,394,226,374,246,368,268,352,290,374,322,398,342,410,380,416,422,412,454,396,470,394,486,430,508,452,528,456,544,180,544,174,502,146,498,112,474,102,440,110,396,118,356,140,328,150,306,170,286,192,274,182,266,160,254,144,222,146,192,162,180,170,176,156,146];

function cutOut(image) {
  const size = 460, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size); ctx.drawImage(image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size), data = pixels.data;
  const lum = (i) => (data[i * 4] * .35 + data[i * 4 + 1] * .5 + data[i * 4 + 2] * .15) / 255;
  const at = (x, y) => lum(Math.round(y / 544 * size) * size + Math.round(x / 544 * size));
  // Has the avatar been replaced? Then the outline no longer fits, so use a soft oval instead.
  const known = at(6, 6) > .9 && at(250, 420) < .35 && at(225, 190) < .4 && at(262, 128) > .6;
  const mask = new Float32Array(size * size).fill(1);
  if (known) {
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, size, size); ctx.fillStyle = "#fff"; ctx.beginPath();
    for (let i = 0; i < OUTLINE.length; i += 2) ctx.lineTo(OUTLINE[i] / 544 * size, OUTLINE[i + 1] / 544 * size);
    ctx.fill();
    const rough = ctx.getImageData(0, 0, size, size).data, queue = [];
    for (let i = 0; i < mask.length; i++) if (rough[i * 4] < 128) { mask[i] = 0; queue.push(i); }
    while (queue.length) {
      const i = queue.pop(), x = i % size;
      for (const n of [x > 0 ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size])
        if (n >= 0 && n < mask.length && mask[n] && lum(n) > .5) { mask[n] = 0; queue.push(n); }
    }
  } else for (let i = 0; i < mask.length; i++) mask[i] = Math.max(0, Math.min(1, 4.5 - 10 * Math.hypot(i % size / size - .5, i / size / size - .5)));
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < mask.length; i++) {
    const x = i % size, y = (i / size) | 0; let sum = 0, n = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (x + u >= 0 && x + u < size && y + v >= 0 && y + v < size) { sum += mask[(y + v) * size + x + u]; n++; }
    // Lift the dark hoodie enough for its folds to show.
    const l = Math.max(.004, lum(i)), lift = Math.min(2.3, Math.pow(l, .77) / l);
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.min(255, data[i * 4 + c] * lift);
    out[i * 4 + 3] = sum / n * 255;
  }
  return { size, out };
}

function startSignal(canvas, { ink = false, image, box, form } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return false;
  const made = program(gl), at = {};
  for (const name of ["uSize","uTime","uForm","uSpacing","uStep","uAmp","uBox","uPointer","uPulse","uMap","uInk"]) at[name] = gl.getUniformLocation(made, name);
  gl.useProgram(made); gl.bindVertexArray(gl.createVertexArray());
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  if (image) { const { size, out } = cutOut(image); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); }

  let width = 0, height = 0, spacing = 6, step = 3, visible = true, frame = 0, last = 0, time = 4, shown = 0;
  const pointer = { x: -999, y: -999, force: 0, wanted: 0 }, pulse = { x: 0, y: 0, r: 0 };
  const draw = () => {
    gl.uniform2f(at.uSize, width, height); gl.uniform1f(at.uTime, time); gl.uniform1f(at.uForm, shown);
    gl.uniform1f(at.uSpacing, spacing); gl.uniform1f(at.uStep, step); gl.uniform1f(at.uAmp, height * (ink ? .045 : .075));
    gl.uniform3fv(at.uBox, box ? box(width, height) : [0, 0, 1]); gl.uniform1i(at.uInk, ink);
    gl.uniform3f(at.uPointer, pointer.x, pointer.y, pointer.force); gl.uniform3f(at.uPulse, pulse.x, pulse.y, pulse.r);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (Math.ceil((width + 40) / step) + 1) * 2, Math.ceil(height / spacing));
  };
  const tick = (now) => {
    frame = 0;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!reduced) time += dt;
    const wanted = form ? form() : 0;
    shown = reduced ? wanted : shown + (wanted - shown) * (1 - Math.exp(-dt * 2.6));
    pointer.force += (pointer.wanted - pointer.force) * (1 - Math.exp(-dt * 6));
    if (pulse.r) { pulse.r += dt * 900; if (pulse.r > 2600) pulse.r = 0; }
    draw();
    if (visible && !reduced && !document.hidden) frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const resize = () => {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    spacing = ink ? Math.max(13, height / 56) : Math.max(4.4, Math.min(7, height / 158)); step = width < 700 ? 2.5 : 3;
    gl.viewport(0, 0, canvas.width, canvas.height); wake();
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", () => { visible = false; canvas.dispatchEvent(new Event("signal-lost")); });
  if (!reduced && matchMedia("(pointer: fine)").matches) {
    const host = canvas.parentElement;
    host.addEventListener("pointermove", (event) => { const r = canvas.getBoundingClientRect(); pointer.x = event.clientX - r.left; pointer.y = event.clientY - r.top; pointer.wanted = 1; });
    host.addEventListener("pointerleave", () => { pointer.wanted = 0; });
    host.addEventListener("pointerdown", (event) => { const r = canvas.getBoundingClientRect(); pulse.x = event.clientX - r.left; pulse.y = event.clientY - r.top; pulse.r = 1; });
  }
  resize();
  return true;
}

const hero = document.querySelector(".hero"), heroCanvas = document.getElementById("signal-canvas");
const portrait = document.querySelector(".hero__portrait img"), root = document.documentElement;
const preloader = document.querySelector(".preloader");

// The figure stands on the bottom edge of the hero; on phones it stands above the headline.
const heroBox = (w, h) => {
  if (w < 800) { const size = Math.min(w * 1.42, h * .7); return [w * .5 - size * .48, h * .075, size]; }
  const size = Math.max(h * .97, Math.min(w * .5, h * 1.08)); return [w * .715 - size * .48, h - size, size];
};
const heroForm = () => {
  if (!reduced && !preloader.classList.contains("is-done")) return 0;
  const gone = scrollY / Math.max(1, hero.offsetHeight);
  return reduced ? 1 : 1 - Math.max(0, Math.min(1, (gone - .12) / .6));
};

async function startHero() {
  let image;
  try { await portrait.decode(); image = portrait; } catch { /* The lines still run without the portrait. */ }
  try {
    if (startSignal(heroCanvas, { image, box: heroBox, form: image ? heroForm : () => 0 }) && image) {
      root.classList.add("has-signal");
      heroCanvas.addEventListener("signal-lost", () => root.classList.remove("has-signal"));
    }
  } catch (error) { root.classList.remove("has-signal"); console.warn("Signal unavailable:", error.message); }
}
startHero();
const contactCanvas = document.getElementById("contact-canvas");
try { startSignal(contactCanvas, { ink: true }); } catch (error) { console.warn("Signal unavailable:", error.message); }
