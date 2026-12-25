(() => {
  "use strict";
  const copyEmail = document.querySelector(".contact__copy-email");
  const emailLink = document.querySelector(".contact__email-link");
  const emailStatus = document.querySelector(".contact__email-status");
  if (copyEmail && emailLink && emailStatus && navigator.clipboard?.writeText) {
    copyEmail.hidden = false;
    copyEmail.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(emailLink.getAttribute("href").slice("mailto:".length));
        emailStatus.textContent = "Email copied.";
      } catch {
        emailStatus.textContent = "Copy unavailable. You can select the address above.";
      }
    });
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer:fine)").matches;
  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));

  const preloader = document.querySelector(".preloader");
  const preloadNumber = document.querySelector(".preloader__number");
  const preloadBar = document.querySelector(".preloader__bar i");
  let loadValue = 0;
  const loadTick = () => {
    loadValue += Math.max(2, Math.round((100 - loadValue) * 0.16));
    loadValue = Math.min(loadValue, 100);
    preloadNumber.textContent = String(loadValue).padStart(2, "0");
    preloadBar.style.width = `${loadValue}%`;
    if (loadValue < 100) window.setTimeout(loadTick, reduced ? 1 : 26);
    else window.setTimeout(() => preloader.classList.add("is-done"), reduced ? 0 : 140);
  };
  // Pictures further down the page must not hold the cover up.
  if (document.readyState === "complete") loadTick();
  else { let begun = false; const begin = () => { if (!begun) { begun = true; loadTick(); } }; window.addEventListener("load", begin); window.setTimeout(begin, 2500); }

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

  // The hero is always in view, so it needs no observer: its last row sits too close to the edge for one.
  document.querySelectorAll(".text-reveal").forEach((node) => requestAnimationFrame(() => node.classList.add("is-visible")));
  const revealNodes = document.querySelectorAll(".line-reveal");
  if (reduced || !("IntersectionObserver" in window)) revealNodes.forEach((node) => node.classList.add("is-visible"));
  else {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: "0px 0px -8%" });
    revealNodes.forEach((node) => observer.observe(node));
  }

  const cursor = document.querySelector(".cursor");
  if (finePointer) {
    let pointerX = -80, pointerY = -80, cursorX = -80, cursorY = -80, cursorFrame = 0;
    const drawCursor = () => {
      cursorX += (pointerX - cursorX) * .24; cursorY += (pointerY - cursorY) * .24;
      cursor.style.transform = `translate3d(${cursorX}px,${cursorY}px,0)`;
      cursorFrame = Math.hypot(pointerX - cursorX, pointerY - cursorY) > .1 ? requestAnimationFrame(drawCursor) : 0;
    };
    window.addEventListener("pointermove", (event) => { pointerX = event.clientX; pointerY = event.clientY; cursorFrame ||= requestAnimationFrame(drawCursor); });
    document.addEventListener("pointerover", (event) => cursor.classList.toggle("is-hover", !!event.target.closest?.("a:not(.game-launch__visual),button")));
    if (!reduced) document.querySelectorAll(".magnetic").forEach((node) => {
      node.addEventListener("pointermove", (event) => { const r = node.getBoundingClientRect(); node.style.transform = `translate(${(event.clientX-r.left-r.width/2)*.12}px,${(event.clientY-r.top-r.height/2)*.12}px)`; });
      node.addEventListener("pointerleave", () => { node.style.transform = ""; });
    });
  }

  const topbar = document.querySelector(".topbar");
  const progress = document.querySelector(".progress i");
  const toned = [...document.querySelectorAll("main > [data-tone]")];
  const rows = [...document.querySelectorAll(".timeline__item")];
  const games = [...document.querySelectorAll(".game-launch")];
  const afterGames = document.querySelector(".contact");
  const projects = document.querySelector(".projects");
  const track = document.querySelector(".projects__track");
  const cards = [...document.querySelectorAll(".project-card")];
  const counter = document.getElementById("project-current");
  const counterLine = document.querySelector(".projects__counter > i");
  let targetProjectX = 0, currentProjectX = 0, travel = 0, projectFrame = 0;

  const moveProjects = () => {
    projectFrame = 0;
    currentProjectX += (targetProjectX - currentProjectX) * (reduced ? 1 : .11);
    if (Math.abs(targetProjectX - currentProjectX) < .2) currentProjectX = targetProjectX;
    track.style.transform = `translate3d(${currentProjectX}px,0,0)`;
    counterLine.style.setProperty("--through", travel ? (-currentProjectX / travel).toFixed(4) : "0");
    let active = 0, closest = Infinity;
    cards.forEach((card, index) => {
      const distance = Math.abs(card.offsetLeft + currentProjectX + card.offsetWidth / 2 - innerWidth / 2);
      if (distance < closest) { closest = distance; active = index; }
    });
    counter.textContent = String(active + 1).padStart(2, "0");
    if (currentProjectX !== targetProjectX) projectFrame = requestAnimationFrame(moveProjects);
  };

  const onScroll = () => {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${maxScroll ? scrollY / maxScroll : 0})`;
    topbar.classList.toggle("is-scrolled", scrollY > innerHeight * .4);

    // Later sections slide over earlier ones, so the last one under the bar is the one you see.
    let tone = "light";
    for (const section of toned) { const box = section.getBoundingClientRect(); if (box.top <= 40 && box.bottom > 40) tone = section.dataset.tone; }
    // Once the pinned project cards scroll away, the bright cards pass beneath the bar.
    const box = projects.getBoundingClientRect();
    topbar.dataset.tone = box.bottom > 40 && box.bottom < innerHeight - 60 ? "dark" : tone;
    travel = Math.max(0, track.scrollWidth - innerWidth);
    targetProjectX = -travel * clamp(-box.top / (box.height - innerHeight));
    projectFrame ||= requestAnimationFrame(moveProjects);

    rows.forEach((row) => { const r = row.getBoundingClientRect(), line = innerHeight * .56; row.classList.toggle("is-current", r.top <= line && r.bottom > line); });
    games.forEach((game, index) => {
      const next = (games[index + 1] ?? afterGames).getBoundingClientRect().top;
      game.style.setProperty("--cover", clamp(1 - next / innerHeight).toFixed(3));
      const own = game.getBoundingClientRect();
      game.classList.toggle("is-near", own.top < innerHeight * .5 && next > innerHeight * .2);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();
})();
