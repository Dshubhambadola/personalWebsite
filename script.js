(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const preloader = document.querySelector(".preloader");
  const preloadNumber = document.querySelector(".preloader__number");
  const preloadBar = document.querySelector(".preloader__bar i");
  let loadValue = 0;
  const loadTick = () => {
    loadValue += Math.max(2, Math.round((100 - loadValue) * 0.12));
    loadValue = Math.min(loadValue, 100);
    preloadNumber.textContent = String(loadValue).padStart(2, "0");
    preloadBar.style.width = `${loadValue}%`;
    if (loadValue < 100) window.setTimeout(loadTick, reduced ? 1 : 32);
    else window.setTimeout(() => preloader.classList.add("is-done"), reduced ? 0 : 180);
  };
  window.addEventListener("load", loadTick);

  const timeNode = document.getElementById("local-time");
  const updateTime = () => {
    timeNode.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()) + " IST";
  };
  updateTime();
  window.setInterval(updateTime, 30000);

  const menuButton = document.querySelector(".menu-trigger");
  const menu = document.querySelector(".menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.querySelector("span").textContent = open ? "Close" : "Index";
    menu.toggleAttribute("inert", !open);
  };
  menuButton.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

  const revealNodes = document.querySelectorAll(".text-reveal,.line-reveal");
  if (reduced || !("IntersectionObserver" in window)) revealNodes.forEach((node) => node.classList.add("is-visible"));
  else {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: "0px 0px -8%" });
    revealNodes.forEach((node) => observer.observe(node));
  }

  const cursor = document.querySelector(".cursor");
  let pointerX = -80, pointerY = -80, cursorX = -80, cursorY = -80;
  if (window.matchMedia("(pointer:fine)").matches) {
    window.addEventListener("pointermove", (event) => { pointerX = event.clientX; pointerY = event.clientY; });
    const drawCursor = () => { cursorX += (pointerX - cursorX) * .16; cursorY += (pointerY - cursorY) * .16; cursor.style.left = `${cursorX}px`; cursor.style.top = `${cursorY}px`; requestAnimationFrame(drawCursor); };
    drawCursor();
    document.querySelectorAll("a,button").forEach((node) => {
      node.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
      node.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
    });
    document.querySelectorAll(".magnetic").forEach((node) => {
      node.addEventListener("pointermove", (event) => { const r = node.getBoundingClientRect(); node.style.transform = `translate(${(event.clientX-r.left-r.width/2)*.12}px,${(event.clientY-r.top-r.height/2)*.12}px)`; });
      node.addEventListener("pointerleave", () => { node.style.transform = ""; });
    });
  }

  const progress = document.querySelector(".progress i");
  const projects = document.querySelector(".projects");
  const track = document.querySelector(".projects__track");
  const cards = [...document.querySelectorAll(".project-card")];
  const counter = document.getElementById("project-current");
  let targetProjectX = 0, currentProjectX = 0;

  const onScroll = () => {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${maxScroll ? scrollY / maxScroll : 0})`;
    const box = projects.getBoundingClientRect();
    const projectProgress = Math.max(0, Math.min(1, -box.top / (box.height - innerHeight)));
    const maxX = Math.max(0, track.scrollWidth - innerWidth + innerWidth * .11);
    targetProjectX = -maxX * projectProgress;
    const index = Math.min(cards.length, Math.floor(projectProgress * cards.length) + 1);
    counter.textContent = String(index).padStart(2, "0");
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  const projectLoop = () => { currentProjectX += (targetProjectX - currentProjectX) * (reduced ? 1 : .085); track.style.transform = `translate3d(${currentProjectX}px,0,0)`; requestAnimationFrame(projectLoop); };
  onScroll(); projectLoop();

  const canvas = document.getElementById("signal-canvas");
  const ctx = canvas.getContext("2d");
  let width, height, dpr, lines = [], canvasFrame = 0, mouse = { x: .65, y: .48 }, smoothMouse = { x: .65, y: .48 };
  const resizeCanvas = () => {
    width = innerWidth; height = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * dpr; canvas.height = height * dpr; canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; ctx.setTransform(dpr,0,0,dpr,0,0);
    const count = width < 700 ? 18 : 34;
    lines = Array.from({length: count}, (_, i) => ({ offset: i / (count - 1), phase: Math.random() * Math.PI * 2, speed: .2 + Math.random() * .35 }));
  };
  window.addEventListener("resize", resizeCanvas, { passive:true });
  window.addEventListener("pointermove", (event) => { mouse.x = event.clientX / width; mouse.y = event.clientY / height; }, { passive:true });
  const renderSignal = () => {
    canvasFrame += reduced ? 0 : .008;
    smoothMouse.x += (mouse.x - smoothMouse.x) * .025; smoothMouse.y += (mouse.y - smoothMouse.y) * .025;
    ctx.clearRect(0,0,width,height); ctx.globalCompositeOperation = "lighter";
    const colors = ["#00f0ff","#7a5cff","#c8ff00","#ff4d6d"];
    lines.forEach((line, index) => {
      ctx.beginPath();
      const center = height * (smoothMouse.y * .35 + .28);
      for (let x = -40; x <= width + 40; x += 14) {
        const normalized = x / width;
        const envelope = Math.sin(Math.max(0,Math.min(1,normalized)) * Math.PI);
        const waveA = Math.sin(normalized * 8 + canvasFrame * line.speed * 9 + line.phase) * height * .13 * envelope;
        const waveB = Math.sin(normalized * 2.4 - canvasFrame * 4 + line.offset * 5) * height * .08;
        const y = center + (line.offset - .5) * height * .38 + waveA + waveB + (smoothMouse.x - .5) * (line.offset - .5) * 120;
        if (x === -40) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle = colors[index % colors.length] + (index % 4 === 0 ? "b8" : "45");
      ctx.lineWidth = index % 4 === 0 ? 1.3 : .55;
      ctx.stroke();
    });
    ctx.globalCompositeOperation = "source-over";
    if (!reduced) requestAnimationFrame(renderSignal);
  };
  resizeCanvas(); renderSignal();
})();
