(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const AGENTS = [
    { name: "Agent 01", color: "#818cf8", x: 0.42, y: 0.16 },
    { name: "Research", color: "#38bdf8", x: 0.02, y: 0.24 },
    { name: "Design", color: "#fbbf24", x: 0.43, y: 0.53 },
    { name: "QA", color: "#f472b6", x: 0.57, y: 0.38 },
    { name: "Ops", color: "#34d399", x: 0.25, y: 0.32 },
  ];

  // [build delay, build duration, agent] for: badge, title, intro, primary CTA,
  // secondary CTA, contacts, flow graph.
  const HERO_SCHEDULE = [
    [880, 520, 4],
    [1050, 1800, 0],
    [1380, 1150, 1],
    [1520, 760, 2],
    [1680, 800, 3],
    [1820, 900, 4],
    [2380, 1050, 2],
  ];

  const AGENT_GAP = 70;

  const FLOW_STATUSES = [
    "Сборка релиза · git archive",
    "Валидация · 42 checks passed",
    "Атомарный деплой · releases/1aa9cbf",
    "Переключение SSL и DNS",
    "Запуск агентного workflow",
  ];

  const FLOW_EVENTS = [
    "deploy.release avari-dev sha=1aa9cbf",
    "dns.record.updated domain=jobs.avari.dev",
    "workflow.run n8n pipeline=sync",
  ];

  function initMenu() {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.dataset.open = String(open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    }

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.dataset.open === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    const desktop = window.matchMedia("(min-width: 810px)");
    const sync = () => {
      if (desktop.matches) setOpen(false);
    };
    if (desktop.addEventListener) desktop.addEventListener("change", sync);
    else if (desktop.addListener) desktop.addListener(sync);
  }

  function initGalleries() {
    const galleries = document.querySelectorAll(".card-gallery");

    galleries.forEach((gallery) => {
      const totalSlides = parseInt(gallery.getAttribute("data-slides") || "1", 10) || 1;
      if (totalSlides <= 1) return;

      const images = gallery.querySelectorAll(".gallery-img");
      const dots = gallery.querySelectorAll(".gallery-dot");
      let ticking = false;

      function updateSlide(index) {
        const bounded = Math.max(0, Math.min(totalSlides - 1, index));
        images.forEach((image, i) => image.classList.toggle("active", i === bounded));
        dots.forEach((dot, i) => dot.classList.toggle("active", i === bounded));
      }

      gallery.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = gallery.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(0.999, (event.clientX - rect.left) / rect.width));
        const targetIndex = Math.floor(ratio * totalSlides);
        if (!ticking) {
          window.requestAnimationFrame(() => {
            updateSlide(targetIndex);
            ticking = false;
          });
          ticking = true;
        }
      });

      gallery.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch") return;
        updateSlide(0);
      });

      // Cycle slides on tap for touch devices without following the card link.
      gallery.addEventListener("click", (event) => {
        if (!window.matchMedia("(hover: none)").matches) return;
        event.preventDefault();
        event.stopPropagation();
        const current = Array.from(images).findIndex((image) => image.classList.contains("active"));
        updateSlide((current + 1) % totalSlides);
      });
    });
  }

  function initFlow() {
    const flow = document.querySelector("[data-flow]");
    if (!flow) return;

    const inputs = [...flow.querySelectorAll('[data-flow-node="in"]')];
    const outputs = [...flow.querySelectorAll('[data-flow-node="out"]')];
    const paths = [...flow.querySelectorAll("[data-flow-path]")];
    const statusEl = flow.querySelector("[data-flow-status]");
    const progressEl = flow.querySelector("[data-flow-progress]");
    const eventEl = flow.querySelector("[data-flow-event]");
    let step = 0;
    let timer = null;

    function render() {
      const count = FLOW_STATUSES.length;
      const run = Math.floor(step / count);
      const statusIndex = step % count;
      const inputIndex = run % Math.max(1, inputs.length);
      const outputIndex = (run * 2) % Math.max(1, outputs.length);

      inputs.forEach((node, index) => {
        node.dataset.active = String(index === inputIndex);
      });
      outputs.forEach((node, index) => {
        node.dataset.active = String(index === outputIndex);
      });
      paths.forEach((path) => {
        const index = Number(path.dataset.flowPath);
        path.dataset.active = String(index === inputIndex || index === 3 + outputIndex);
      });
      if (statusEl) statusEl.textContent = FLOW_STATUSES[statusIndex];
      if (progressEl) progressEl.value = (statusIndex + 1) * 20;
      if (eventEl) eventEl.textContent = FLOW_EVENTS[run % FLOW_EVENTS.length];
    }

    function start() {
      if (timer !== null || reducedMotion.matches) return;
      timer = window.setInterval(() => {
        step += 1;
        render();
      }, 1150);
    }

    function stop() {
      if (timer === null) return;
      window.clearInterval(timer);
      timer = null;
    }

    function sync() {
      if (reducedMotion.matches) stop();
      else start();
    }

    render();
    start();
    if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", sync);
    else if (reducedMotion.addListener) reducedMotion.addListener(sync);
  }

  function initSwarm() {
    const root = document.documentElement;
    const layer = document.getElementById("swarm-overlay");
    const skipButton = document.getElementById("swarm-skip");
    if (!layer || !skipButton) {
      root.removeAttribute("data-avari-swarm");
      return;
    }
    if (reducedMotion.matches) {
      root.removeAttribute("data-avari-swarm");
      return;
    }

    layer.innerHTML = AGENTS.map(({ name, color }) =>
      `<div class="swarm-agent" style="color:${color}">` +
        `<div class="swarm-outline" data-agent-outline hidden><i></i><i></i><i></i><i></i><span></span></div>` +
        `<div class="swarm-cursor" data-agent-cursor hidden>` +
          `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
            `<path class="swarm-pointer" d="M2 2 17 10 10 11.6 7 18 2 2Z" fill="currentColor" stroke="#f8fafc" stroke-width="1.25"/>` +
            `<path class="swarm-caret" d="M6 2h8M10 2v15M6 17h8" stroke="currentColor" stroke-width="2"/>` +
          `</svg><span>${name}</span>` +
        `</div>` +
      `</div>`
    ).join("");

    const cursors = [...layer.querySelectorAll("[data-agent-cursor]")];
    const outlines = [...layer.querySelectorAll("[data-agent-outline]")];
    const sections = [...document.querySelectorAll("[data-swarm-section]")];
    const queues = AGENTS.map(() => []);
    const active = new Array(AGENTS.length).fill(undefined);
    const freeAt = AGENTS.map(() => 0);
    const pending = new Map();
    const hidden = new Set();
    let frame = 0;
    let stopped = false;
    let observer = null;
    let fontEpoch = 0;

    function ease(progress) {
      const bounded = Math.min(1, Math.max(0, progress));
      return bounded * bounded * (3 - 2 * bounded);
    }

    function textStops(element) {
      const box = element.getBoundingClientRect();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const boxes = [];
      let node;

      while ((node = walker.nextNode())) {
        const text = node.textContent || "";
        const parent = node.parentElement;
        if (!parent || !text.length) continue;
        const style = getComputedStyle(parent);
        const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        for (let index = 0; index < text.length; index += 1) {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const rect = range.getBoundingClientRect();
          if (!rect.height) continue;
          boxes.push({
            char: text[index],
            top: rect.top - box.top,
            bottom: rect.bottom - box.top,
            left: rect.left - box.left,
            right: rect.right - box.left,
            font,
          });
        }
      }
      if (!boxes.length) return [];

      const groups = [];
      for (const entry of boxes) {
        const last = groups[groups.length - 1];
        if (!last || Math.abs(entry.top - last.top) > 1) {
          groups.push({ top: entry.top, font: entry.font, boxes: [entry] });
        } else {
          last.boxes.push(entry);
        }
      }

      const context = document.createElement("canvas").getContext("2d");
      const lines = groups.map((group) => {
        let inkTop = group.top;
        let inkBottom = group.boxes.reduce((bottom, entry) => Math.max(bottom, entry.bottom), group.top);
        const text = group.boxes.map((entry) => entry.char).join("");
        if (context) {
          context.font = group.font;
          const metrics = context.measureText(text);
          if (
            typeof metrics.fontBoundingBoxAscent === "number" &&
            typeof metrics.actualBoundingBoxAscent === "number" &&
            typeof metrics.actualBoundingBoxDescent === "number"
          ) {
            const baseline = group.top + metrics.fontBoundingBoxAscent;
            inkTop = baseline - metrics.actualBoundingBoxAscent;
            inkBottom = baseline + metrics.actualBoundingBoxDescent;
          }
        }
        return { inkTop, inkBottom, boxes: group.boxes };
      });

      // Split between lines in the gap between real glyph ink, not the overlapping line boxes.
      const cuts = [];
      for (let index = 0; index < lines.length - 1; index += 1) {
        const cut = (lines[index].inkBottom + lines[index + 1].inkTop) / 2;
        cuts.push(cuts.length ? Math.max(cuts[cuts.length - 1] + 1, cut) : cut);
      }

      const stops = [];
      lines.forEach((line, lineIndex) => {
        const top = lineIndex === 0 ? Math.max(0, line.inkTop - 1) : cuts[lineIndex - 1];
        const bottom = lineIndex === lines.length - 1 ? Math.max(box.height, line.inkBottom + 1) : cuts[lineIndex];
        for (const entry of line.boxes) {
          if (entry.right <= entry.left) continue;
          stops.push({
            right: entry.right,
            center: (entry.top + entry.bottom) / 2,
            top,
            bottom,
          });
        }
      });
      return stops;
    }

    function gather(section) {
      const explicit = [...section.querySelectorAll("[data-swarm-part]")];
      if (explicit.length) return explicit;
      const container = section.children.length === 1 ? section.firstElementChild : section;
      return Array.from(container ? container.children : []).filter(
        (entry) => entry instanceof HTMLElement && entry.getBoundingClientRect().height > 0
      );
    }

    function clear(element) {
      element.classList.remove("swarm-pending", "swarm-building");
      element.style.removeProperty("--build-clip");
      element.style.removeProperty("--build-alpha");
      hidden.delete(element);
    }

    function finish() {
      if (stopped) return;
      stopped = true;
      if (observer) observer.disconnect();
      document.removeEventListener("focusin", showForKeyboard);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      hidden.forEach((element) => clear(element));
      queues.forEach((queue) => {
        queue.length = 0;
      });
      active.length = 0;
      cursors.forEach((cursor) => {
        cursor.hidden = true;
      });
      outlines.forEach((outline) => {
        outline.hidden = true;
      });
      layer.hidden = true;
      skipButton.hidden = true;
      pending.clear();
      root.removeAttribute("data-avari-swarm");
    }

    function inView(element) {
      const rect = element.getBoundingClientRect();
      return rect.bottom > -110 && rect.top < window.innerHeight + 110;
    }

    function kick() {
      if (stopped || frame) return;
      if (!active.some(Boolean) && !queues.some((queue) => queue.length)) return;
      frame = requestAnimationFrame(draw);
    }

    function draw(now) {
      frame = 0;
      if (stopped) return;
      let alive = false;

      for (let agent = 0; agent < AGENTS.length; agent += 1) {
        if (active[agent]) continue;
        const queue = queues[agent];
        if (!queue.length) continue;
        alive = true;
        if (now < freeAt[agent]) continue;

        let visiblePick = -1;
        let fallbackPick = -1;
        let visibleUpcoming = false;
        for (let index = 0; index < queue.length; index += 1) {
          const job = queue[index];
          if (!job.element.isConnected || !hidden.has(job.element)) {
            queue.splice(index, 1);
            index -= 1;
            continue;
          }
          const visible = inView(job.element);
          if (visible && job.start <= now) {
            visiblePick = index;
            break;
          }
          if (visible) visibleUpcoming = true;
          else if (job.start <= now && fallbackPick === -1) fallbackPick = index;
        }
        const pick = visiblePick !== -1 ? visiblePick : visibleUpcoming ? -1 : fallbackPick;
        if (pick !== -1) {
          const [next] = queue.splice(pick, 1);
          next.start = now;
          active[agent] = next;
        }
      }

      for (let agent = 0; agent < AGENTS.length; agent += 1) {
        const target = active[agent];
        const cursor = cursors[agent];
        const outline = outlines[agent];
        if (!target) {
          cursor.hidden = true;
          outline.hidden = true;
          continue;
        }
        alive = true;

        const { element, kind, approach, length } = target;
        const elapsed = now - target.start;
        const total = approach + length;
        if (elapsed >= total) {
          clear(element);
          active[agent] = undefined;
          freeAt[agent] = now + AGENT_GAP;
          cursor.hidden = true;
          outline.hidden = true;
          continue;
        }

        const rect = element.getBoundingClientRect();
        const raw = (elapsed - approach) / length;
        const progress = ease(raw);
        const drawing = raw >= 0;
        let x = rect.left;
        let y = rect.top;

        if (drawing) {
          if (kind === "type") {
            if (!target.stops || target.stopsEpoch !== fontEpoch) {
              target.stops = textStops(element);
              target.stopsEpoch = fontEpoch;
            }
          }
          if (kind === "type" && target.stops && target.stops.length) {
            const stop = target.stops[Math.floor(progress * (target.stops.length - 1))];
            x = rect.left + stop.right;
            y = rect.top + stop.center;
            element.style.setProperty(
              "--build-clip",
              `polygon(0 0,100% 0,100% ${stop.top}px,${stop.right}px ${stop.top}px,${stop.right}px ${stop.bottom}px,0 ${stop.bottom}px)`
            );
            outline.hidden = true;
            cursor.dataset.typing = "true";
          } else {
            const width = Math.max(4, Math.min(rect.width + 2, rect.width * progress));
            const height = Math.max(3, rect.height * progress);
            outline.hidden = false;
            outline.style.transform = `translate3d(${rect.left}px,${rect.top}px,0)`;
            outline.style.width = `${width}px`;
            outline.style.height = `${height}px`;
            const label = outline.querySelector("span");
            if (label) label.textContent = `${Math.round(width)} × ${Math.round(height)}`;
            element.style.setProperty(
              "--build-clip",
              `inset(0 ${Math.max(0, rect.width - width)}px ${Math.max(0, rect.height - height)}px 0)`
            );
            cursor.dataset.typing = "false";
          }

          if (element.classList.contains("swarm-pending")) {
            element.classList.replace("swarm-pending", "swarm-building");
          } else if (!element.classList.contains("swarm-building")) {
            element.classList.add("swarm-building");
          }
          element.style.setProperty("--build-alpha", String(kind === "type" ? 1 : Math.min(1, 0.3 + progress)));
        } else {
          outline.hidden = true;
          cursor.dataset.typing = "false";
        }

        const arrival = ease(elapsed / approach);
        const point = AGENTS[agent];
        x = window.innerWidth * point.x * (1 - arrival) + x * arrival;
        y = window.innerHeight * point.y * (1 - arrival) + y * arrival;
        cursor.hidden = false;
        const fadeIn = Math.min(1, elapsed / 140);
        const fadeOut = Math.min(1, (total - elapsed) / 180);
        cursor.style.opacity = String(Math.min(fadeIn, fadeOut));
        cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
      }

      let hasVisibleWork = false;
      for (let agent = 0; agent < AGENTS.length && !hasVisibleWork; agent += 1) {
        const target = active[agent];
        if (target && inView(target.element)) hasVisibleWork = true;
        else if (queues[agent].some((job) => inView(job.element))) hasVisibleWork = true;
      }
      layer.hidden = !hasVisibleWork;
      skipButton.hidden = !hasVisibleWork;
      if (alive) frame = requestAnimationFrame(draw);
    }

    function showForKeyboard(event) {
      if (
        event.target instanceof Element &&
        event.target !== skipButton &&
        event.target.closest(".swarm-pending, .swarm-building")
      ) {
        finish();
      }
    }

    function stopForPreference() {
      if (reducedMotion.matches) finish();
    }

    function enqueue(section, elements, now) {
      const hero = section.dataset.swarmSection === "hero";
      for (const [index, element] of elements.entries()) {
        if (!element.isConnected || !hidden.has(element)) continue;
        const kind =
          element.dataset.swarmPart === "type" || /^H[1-6]$|^P$/.test(element.tagName) ? "type" : "box";
        const [delay, duration, agent] =
          (hero && HERO_SCHEDULE[index]) || [
            230 + (index % 5) * 120 + Math.floor(index / 5) * 580,
            kind === "type" ? 640 : 470,
            index % AGENTS.length,
          ];
        const approach = Math.min(delay, Math.round(duration * 0.45));
        queues[agent].push({
          element,
          kind,
          agent,
          start: now + delay - approach,
          approach,
          length: duration,
        });
      }
      kick();
    }

    function attachObserver() {
      if (stopped) return;
      observer = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting || !(target instanceof HTMLElement)) continue;
            observer.unobserve(target);
            const elements = pending.get(target);
            if (!elements) continue;
            pending.delete(target);
            enqueue(target, elements, performance.now());
          }
        },
        { rootMargin: "0px 0px -15% 0px" }
      );

      const now = performance.now();
      for (const section of sections) {
        const elements = pending.get(section);
        if (!elements) continue;
        const rect = section.getBoundingClientRect();
        // Sections already scrolled past (deep link / fast jump) would never intersect again.
        if (rect.bottom <= 0) {
          pending.delete(section);
          enqueue(section, elements, now);
          continue;
        }
        observer.observe(section);
      }
    }

    for (const section of sections) {
      const elements = gather(section);
      if (!elements.length) continue;
      pending.set(section, elements);
      elements.forEach((element) => {
        element.classList.add("swarm-pending");
        hidden.add(element);
      });
    }

    // The pending classes now keep every target hidden; drop the pre-hydration flag.
    root.removeAttribute("data-avari-swarm");

    document.addEventListener("focusin", showForKeyboard);
    skipButton.addEventListener("click", finish);
    if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", stopForPreference);
    else if (reducedMotion.addListener) reducedMotion.addListener(stopForPreference);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        fontEpoch += 1;
      });
      Promise.race([document.fonts.ready, new Promise((resolve) => window.setTimeout(resolve, 900))]).then(
        attachObserver
      );
    } else {
      attachObserver();
    }
  }

  function boot() {
    initMenu();
    initGalleries();
    initFlow();
    initSwarm();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
