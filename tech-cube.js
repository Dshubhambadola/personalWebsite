const faces = [
  { name: "Frontend", color: "#d5ff45", orientation: "rotateY(0deg)", pitch: -23, yaw: -27, tech: [
    ["React", "Re", "I use React to build interactive web interfaces, including WALLT’s web experience."],
    ["TypeScript", "TS", "On the WALLT marketing site, TypeScript helps keep component props and shared interfaces consistent."],
    ["Flutter", "Fl", "Cross-platform mobile development with Flutter and Dart."],
    ["Kotlin", "Kt", "Native Android development with Kotlin."],
    ["Next.js", "Nx", "WALLT’s customer web application uses Next.js."],
    ["React Native", "RN", "WALLT’s mobile application uses React Native with Expo."],
    ["Expo", "Ex", "Expo provides the build and development tooling for the WALLT mobile app."],
    ["Chakra UI", "UI", "WALLT’s marketing site uses Chakra UI components and design tokens."]
  ] },
  { name: "Backend", color: "#52e9ff", orientation: "rotateY(90deg)", pitch: -23, yaw: -112, tech: [
    ["Go", "Go", "I’ve used Go for a hardware-isolated recovery service at WALLT and for the EchoSight sentiment platform."],
    ["Node.js", "JS", "Node.js powers WALLT’s API and KIRA’s development automation service."],
    ["Kafka", "Ka", "EchoSight uses Kafka for streaming events in its real-time sentiment pipeline."],
    ["Python", "Py", "Python for scripting, automation, and backend development."],
    ["Hapi", "Hp", "WALLT’s API uses Hapi for routing and request handling."],
    ["Joi", "Jo", "WALLT’s API uses Joi to validate requests."],
    ["Socket.IO", "IO", "WALLT’s admin uses Socket.IO for real-time updates."],
    ["REST APIs", "API", "WALLT’s web and mobile clients use HTTP APIs to communicate with the backend."]
  ] },
  { name: "Data", color: "#b299ff", orientation: "rotateY(180deg)", pitch: -23, yaw: -204, tech: [
    ["PostgreSQL", "Pg", "I use PostgreSQL for relational data that needs explicit schemas and transactional updates."],
    ["Redis", "Rd", "I use Redis for fast access to transient application state."],
    ["Elasticsearch", "Es", "EchoSight uses Elasticsearch to make sentiment data searchable."],
    ["MongoDB", "Mg", "MongoDB for document-oriented data storage."],
    ["MySQL", "My", "WALLT’s API uses MySQL via Sequelize."],
    ["Sequelize", "Sq", "Sequelize maps models to MySQL tables in the WALLT backend."],
    ["Qdrant", "Qd", "I use Qdrant for vector search and retrieval."],
    ["SQL Migrations", "DDL", "Versioned migrations track and apply schema changes in WALLT’s database."]
  ] },
  { name: "Infrastructure", color: "#ffab68", orientation: "rotateY(-90deg)", pitch: -23, yaw: -295, tech: [
    ["AWS", "AWS", "I use AWS to operate WALLT services, including its hardware-isolated recovery service."],
    ["Containers", "Ctr", "I use containers to package services consistently across environments."],
    ["Observability", "Obs", "I use observability to trace production failures across services."],
    ["Kubernetes", "K8s", "Kubernetes for orchestrating containerized applications."],
    ["Google Cloud", "GCP", "Google Cloud Platform for cloud infrastructure."],
    ["CloudWatch", "CW", "CloudWatch provides logs and metrics for AWS workloads."],
    ["Cloudflare Pages", "CF", "This portfolio is hosted on Cloudflare Pages."],
    ["Continuous Delivery", "CD", "The portfolio’s GitHub integration triggers a Cloudflare Pages deployment on pushes to the production branch."]
  ] },
  { name: "Security", color: "#ff739c", orientation: "rotateX(90deg)", pitch: -72, yaw: -24, tech: [
    ["Nitro Enclaves", "NE", "WALLT uses Nitro Enclaves to isolate a sensitive part of vault key recovery."],
    ["AWS KMS", "KMS", "AWS KMS supports key management in WALLT’s recovery architecture."],
    ["Encryption", "Enc", "WALLT protects sensitive vault contents with encryption."],
    ["Attestation", "Att", "Attestation verifies the identity and software state of an enclave."],
    ["Access Control", "ACL", "WALLT checks access before allowing users to act on protected resources."],
    ["Rate Limiting", "RL", "Rate limits bound how often clients can call sensitive endpoints."],
    ["Audit Logging", "Log", "Audit logs record security-relevant events and help reconstruct what happened."],
    ["Key Recovery", "KR", "WALLT’s Go enclave service handles the isolated part of key recovery."]
  ] },
  { name: "AI & Automation", color: "#77f3b6", orientation: "rotateX(-90deg)", pitch: 72, yaw: -24, tech: [
    ["AI agents", "AI", "KIRA uses AI agents to automate parts of the software development workflow."],
    ["Vector Search", "VS", "Vector search retrieves related material by comparing numerical representations."],
    ["Job Queues", "JQ", "Job queues move long-running work off the request path."],
    ["GitHub", "GH", "KIRA integrates with GitHub during software development workflows."],
    ["Generative AI & Multimodal AI", "Gen", "Generative models create content. Multimodal models work across inputs such as text, images, and audio."],
    ["Natural Language Processing (NLP)", "NLP", "NLP helps software interpret human language, including the sentiment analysis in EchoSight."],
    ["Reinforcement Learning", "RL", "Reinforcement learning trains agents through feedback on the actions they take."],
    ["Workflow Automation", "WA", "KIRA automates repeatable software development steps."]
  ] }
];

const section = document.getElementById("stack");
const stage = section.querySelector(".stage");
const cube = section.querySelector(".cube");
const faceList = section.querySelector(".faces");
const techList = section.querySelector(".tech-list");
const title = section.querySelector(".cube-tech-name");
const description = section.querySelector(".detail p");
const spinButton = section.querySelector(".spin");
const scrambleButton = section.querySelector(".scramble");
const status = section.querySelector(".cube-status");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hover = matchMedia("(hover: hover)");
let spinning = !reducedMotion.matches;
let visible = false;
let opened = false;
let activeFace = 0;
let selectedTech = 0;
let pitch = -23;
let yaw = -27;
let gesture;
let suppressClick = false;
let overCube = false;
let timer;
let busy = false;
const solveDelayMs = 5000;
const stickers = [];
const scramble = [["y", -1, 90], ["x", 1, -90], ["z", 1, 90], ["y", 1, -90], ["x", -1, 90]];
let pendingMoves = [];

function makeButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function buildFace(face, index) {
  const basis = index < 4
    ? new DOMMatrix().rotate(0, [0, 90, 180, -90][index], 0)
    : new DOMMatrix().rotate(index === 4 ? 90 : -90, 0, 0);
  for (let slot = 0; slot < 9; slot++) {
    const col = slot % 3 - 1;
    const row = Math.floor(slot / 3) - 1;
    const carrier = document.createElement("div");
    carrier.className = "sticker";
    const tile = document.createElement("div");
    const techIndex = slot > 4 ? slot - 1 : slot;
    const tech = slot === 4 ? undefined : face.tech[techIndex];
    tile.className = tech ? "tile" : "tile tile--label";
    tile.style.setProperty("--orientation", face.orientation);
    tile.style.setProperty("--face", face.color);
    tile.style.setProperty("--shade", "color-mix(in srgb, var(--face) 78%, #484267)");
    tile.style.setProperty("--col", `calc(var(--size) / 3 * ${col})`);
    tile.style.setProperty("--row", `calc(var(--size) / 3 * ${row})`);
    const label = document.createElement("small");
    if (tech) {
      const glyph = document.createElement("strong");
      glyph.textContent = tech[1];
      label.textContent = tech[0];
      tile.dataset.tech = techIndex;
      tile.dataset.face = index;
      tile.append(glyph);
    } else if (slot === 4) {
      label.textContent = face.name;
    }
    tile.append(label);
    carrier.append(tile);
    cube.append(carrier);
    stickers.push({ carrier, home: basis.transformPoint(new DOMPoint(col, row, 1)), rotation: new DOMMatrix() });
  }
}

async function turn([axis, layer, angle], animate) {
  const affected = stickers.filter(({home, rotation}) => Math.round(rotation.transformPoint(home)[axis]) === layer);
  const rotation = new DOMMatrix().rotateAxisAngle(Number(axis === "x"), Number(axis === "y"), Number(axis === "z"), angle);
  if (animate && !reducedMotion.matches) {
    const slice = document.createElement("div");
    slice.className = "slice";
    cube.append(slice);
    slice.append(...affected.map(({carrier}) => carrier));
    const motion = slice.animate([{transform: "none"}, {transform: rotation.toString()}], {
      duration: 360, easing: "cubic-bezier(.35,0,.23,1)", fill: "forwards"
    });
    await motion.finished;
    cube.append(...affected.map(({carrier}) => carrier));
    slice.remove();
  }
  for (const sticker of affected) {
    sticker.rotation = rotation.multiply(sticker.rotation);
    sticker.carrier.style.transform = sticker.rotation.toString();
  }
}

async function scrambleCube(animate) {
  status.textContent = "Scrambling cube";
  for (const move of scramble) {
    const turnComplete = turn(move, animate);
    if (animate) await turnComplete;
  }
  pendingMoves = [...scramble].reverse().map(([axis, layer, angle]) => [axis, layer, -angle]);
  status.textContent = "Cube scrambled";
}

async function solveCube() {
  status.textContent = "Solving cube";
  while (pendingMoves.length) {
    await turn(pendingMoves.shift(), true);
  }
  status.textContent = "Cube solved";
}

function updateCubeButtons() {
  scrambleButton.setAttribute("aria-disabled", String(busy || !!pendingMoves.length));
}

async function runCubeAction(action) {
  if (busy) return;
  clearTimeout(timer);
  busy = true;
  updateCubeButtons();
  try {
    await action();
  } finally {
    busy = false;
    updateCubeButtons();
    scheduleRotation();
  }
}

function replayCube(animate = true) {
  if (busy || pendingMoves.length) return;
  runCubeAction(async () => {
    await scrambleCube(animate);
    status.textContent = "Cube scrambled. Solving in 5 seconds.";
    await new Promise(resolve => setTimeout(resolve, solveDelayMs));
    await solveCube();
  });
}

function orient(nextPitch, nextYaw) {
  pitch = nextPitch;
  yaw = nextYaw;
  cube.style.setProperty("--x", `${pitch}deg`);
  cube.style.setProperty("--y", `${yaw}deg`);
}

function scheduleRotation() {
  clearTimeout(timer);
  if (!spinning || !visible || busy || document.hidden || overCube || gesture ||
      techList.contains(document.activeElement) || faceList.contains(document.activeElement)) return;
  timer = setTimeout(() => showFace((activeFace + 1) % faces.length), 5500);
}

function showTech(index) {
  selectedTech = index;
  const [name, , note] = faces[activeFace].tech[index];
  title.textContent = name;
  description.textContent = note;
  [...techList.children].forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === index));
  });
  cube.querySelector(".is-selected")?.classList.remove("is-selected");
  cube.querySelector(`[data-face="${activeFace}"][data-tech="${selectedTech}"]`).classList.add("is-selected");
}

function showFace(index, techIndex = 0) {
  activeFace = index;
  const face = faces[index];
  const nearestYaw = face.yaw + 360 * Math.round((yaw - face.yaw) / 360);
  orient(face.pitch, nearestYaw);
  section.style.setProperty("--accent", face.color);
  faceButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  techList.replaceChildren(...face.tech.map(([name], i) => makeButton(name, () => showTech(i))));
  showTech(techIndex);
  scheduleRotation();
}

function updateSpinButton() {
  spinButton.textContent = spinning ? "Pause autoplay" : "Resume autoplay";
  scheduleRotation();
}

const faceButtons = faces.map((face, index) => makeButton(face.name, () => showFace(index)));
faceList.append(...faceButtons);
faces.forEach(buildFace);
status.textContent = "Cube solved";
showFace(0);
updateCubeButtons();
updateSpinButton();
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible && !opened) {
    opened = true;
    if (spinning) replayCube(false);
  }
  scheduleRotation();
}, { threshold: 0.25 }).observe(stage);

scrambleButton.addEventListener("click", () => replayCube());
spinButton.addEventListener("click", () => {
  spinning = !spinning;
  updateSpinButton();
});
reducedMotion.addEventListener("change", () => {
  spinning = !reducedMotion.matches;
  updateSpinButton();
});
document.addEventListener("visibilitychange", scheduleRotation);
document.addEventListener("focusin", scheduleRotation);
document.addEventListener("focusout", () => setTimeout(scheduleRotation, 0));
stage.addEventListener("pointerenter", () => {
  overCube = hover.matches;
  scheduleRotation();
});
stage.addEventListener("pointerleave", () => {
  overCube = false;
  scheduleRotation();
});
stage.addEventListener("click", event => {
  const tile = event.target.closest(".tile");
  if (suppressClick || !tile) return;
  if (tile.dataset.tech !== undefined) {
    showFace(Number(tile.dataset.face), Number(tile.dataset.tech));
  }
  replayCube();
});
stage.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, pitch, yaw, moved: false };
  scheduleRotation();
});
stage.addEventListener("pointermove", event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!gesture.moved) {
    if (Math.hypot(dx, dy) < 7) return;
    if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
    gesture.moved = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  }
  orient(Math.max(-105, Math.min(105, gesture.pitch - dy * .5)), gesture.yaw + dx * .55);
});
function endDrag(event) {
  if (gesture?.id !== event.pointerId) return;
  suppressClick = gesture.moved;
  gesture = undefined;
  stage.classList.remove("is-dragging");
  if (suppressClick && event.type === "pointerup") {
    const side = ((Math.round(-yaw / 90) % 4) + 4) % 4;
    showFace(pitch < -55 ? 4 : pitch > 55 ? 5 : side);
  }
  scheduleRotation();
}
stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);
stage.addEventListener("pointerleave", event => {
  if (gesture && !gesture.moved) endDrag(event);
});
