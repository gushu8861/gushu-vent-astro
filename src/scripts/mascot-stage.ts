import { reducedMotion } from "./lib";

/**
 * Interactive Peeking Mascot (2.5D head tilt + live eye tracking + natural blink + click spark burst)
 * + 10×10px Pixel-Grid Cursor Trail Canvas (GitHub-inspired, dark-luxury aurora palette).
 */
const TRAIL_PALETTE = [
  "#34d399", // emerald
  "#10b981", // deep jade
  "#38bdf8", // sky cyan
  "#6366f1", // indigo
  "#a855f7", // violet
  "#ec4899", // rose
  "#f59e0b", // amber gold
];

const BUBBLE_LINES = [
  "试试拖拽下面的 720° 展厅全景 ✨",
  "按 Ctrl + K 可以全站秒搜作品 ⌘",
  "光标在下方网格划过会留下像素轨迹 ✦",
  "去顶部「图形 Lab」还能导高清壁纸 🎨",
];

interface TrailCell {
  gx: number;
  gy: number;
  color: string;
  born: number;
  life: number;
}

export function initMascotStage() {
  const root = document.querySelector<HTMLElement>("[data-mascot-stage]");
  if (!root) return;

  const calm = reducedMotion();
  const rig = root.querySelector<HTMLElement>("[data-mascot-rig]");
  const trigger = root.querySelector<HTMLButtonElement>("[data-mascot-trigger]");
  const pupils = Array.from(root.querySelectorAll<HTMLElement>("[data-mascot-pupil]"));
  const lids = Array.from(root.querySelectorAll<HTMLElement>("[data-mascot-lid]"));
  const glint = root.querySelector<HTMLElement>("[data-mascot-glint]");
  const sparksSvg = root.querySelector<SVGSVGElement>("[data-mascot-sparks]");
  const bubble = root.querySelector<HTMLElement>("[data-mascot-bubble]");
  const gridZone = root.querySelector<HTMLElement>("[data-mascot-grid-zone]");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-mascot-trail]");

  if (!rig || !trigger) return;

  // --- 1) Pixel Sparks Burst around Beret & Ears (entrance + click) ---
  const spawnSparks = (count = 10) => {
    if (!sparksSvg || calm) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = 130 + side * (56 + Math.random() * 52);
      const sy = 56 + Math.random() * 76;
      const dx = side * (16 + Math.random() * 34);
      const dy = -(14 + Math.random() * 36);
      const size = Math.random() > 0.45 ? 9 : 6;
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", sx.toFixed(1));
      rect.setAttribute("y", sy.toFixed(1));
      rect.setAttribute("width", String(size));
      rect.setAttribute("height", String(size));
      rect.setAttribute("rx", "1.5");
      rect.setAttribute("fill", TRAIL_PALETTE[Math.floor(Math.random() * TRAIL_PALETTE.length)]);
      rect.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      rect.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      rect.style.animationDelay = `${(Math.random() * 110).toFixed(0)}ms`;
      rect.classList.add("mascot-spark-px");
      sparksSvg.appendChild(rect);
      window.setTimeout(() => rect.remove(), 860);
    }
  };

  // --- 2) Natural Autonomous Blinking ---
  let blinkTimer = 0;
  const doBlink = (double = false) => {
    lids.forEach((l) => l.classList.add("is-closed"));
    window.setTimeout(() => {
      lids.forEach((l) => l.classList.remove("is-closed"));
      if (double) {
        window.setTimeout(() => doBlink(false), 165);
      }
    }, 125);
  };
  const scheduleBlink = () => {
    if (calm) return;
    const delay = 3100 + Math.random() * 3600;
    blinkTimer = window.setTimeout(() => {
      if (inView) doBlink(Math.random() < 0.22);
      scheduleBlink();
    }, delay);
  };

  // --- 3) Click / Tap Delight (bounce + sparks + witty hint bubble) ---
  let bobOffset = 0;
  let bobVel = 0;
  let bubbleIdx = 0;
  let bubbleTimer = 0;

  const showBubble = (msg: string) => {
    if (!bubble) return;
    bubble.textContent = msg;
    bubble.classList.add("is-show");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => bubble.classList.remove("is-show"), 2600);
  };

  trigger.addEventListener("click", () => {
    bobVel = -210; // lively upward spring pop
    doBlink(false);
    spawnSparks(12);
    showBubble(BUBBLE_LINES[bubbleIdx % BUBBLE_LINES.length]);
    bubbleIdx += 1;
  });

  // --- 4) Smooth 2.5D Head + Live Eye Tracking ---
  let targetNx = 0;
  let targetNy = 0;
  let curNx = 0;
  let curNy = 0;
  let hoveringMascot = false;
  let pointerActive = false;

  trigger.addEventListener("pointerenter", () => { hoveringMascot = true; });
  trigger.addEventListener("pointerleave", () => { hoveringMascot = false; });

  // --- 5) 10×10px Pixel Grid Cursor Trail Canvas ---
  const CELL = 10;
  const ctx = canvas?.getContext("2d") ?? null;
  let cw = 0;
  let ch = 0;
  const cells = new Map<string, TrailCell>();
  let lastGx = -999;
  let lastGy = -999;
  let colorCursor = 0;

  const resizeCanvas = () => {
    if (!canvas || !ctx) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const r = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(1, Math.round(r.width));
    ch = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const addTrailCell = (gx: number, gy: number, life = 440) => {
    if (gx < 0 || gy < 0 || gx * CELL > cw || gy * CELL > ch) return;
    const key = `${gx},${gy}`;
    const color = TRAIL_PALETTE[colorCursor % TRAIL_PALETTE.length];
    colorCursor += 1;
    cells.set(key, { gx, gy, color, born: performance.now(), life });
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointerActive = true;

    // Head & eye look vector relative to mascot center
    const mr = trigger.getBoundingClientRect();
    const mcx = mr.left + mr.width * 0.5;
    const mcy = mr.top + mr.height * 0.62;
    const dx = e.clientX - mcx;
    const dy = e.clientY - mcy;
    // Soft tanh-like normalization so nearby movement feels lively and far edges clamp gracefully
    targetNx = Math.max(-1, Math.min(1, dx / Math.max(220, window.innerWidth * 0.34)));
    targetNy = Math.max(-1, Math.min(1, dy / Math.max(190, window.innerHeight * 0.36)));

    // Grid trail snapping (only when pointer is over the upper grid-backdrop zone, excluding inside 720° viewport)
    if (!calm && canvas && gridZone) {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("[data-pano-stage]")) return;
      const gr = canvas.getBoundingClientRect();
      const lx = e.clientX - gr.left;
      const ly = e.clientY - gr.top;
      if (lx >= 0 && lx <= gr.width && ly >= 0 && ly <= gr.height) {
        const gx = Math.floor(lx / CELL);
        const gy = Math.floor(ly / CELL);
        if (gx !== lastGx || gy !== lastGy) {
          // Interpolate intermediate grid steps on fast swipes for a continuous crisp trail
          if (lastGx !== -999 && Math.hypot(gx - lastGx, gy - lastGy) <= 10) {
            const steps = Math.max(Math.abs(gx - lastGx), Math.abs(gy - lastGy));
            for (let s = 1; s <= steps; s++) {
              const ix = Math.round(lastGx + ((gx - lastGx) * s) / steps);
              const iy = Math.round(lastGy + ((gy - lastGy) * s) / steps);
              addTrailCell(ix, iy, 480 + Math.random() * 160);
            }
          } else {
            addTrailCell(gx, gy, 540);
          }
          // Occasional 1px-offset companion pixel for GitHub's playful multi-pixel shimmer
          if (Math.random() < 0.45) {
            const ox = Math.random() < 0.5 ? 1 : -1;
            const oy = Math.random() < 0.5 ? 1 : -1;
            addTrailCell(gx + ox, gy + oy, 340 + Math.random() * 140);
          }
          lastGx = gx;
          lastGy = gy;
        }
      } else {
        lastGx = -999;
        lastGy = -999;
      }
    }
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", () => {
    targetNx = 0;
    targetNy = 0;
    lastGx = -999;
    lastGy = -999;
  });

  // --- 6) Unified 60fps Animation Loop (pauses automatically when scrolled offscreen) ---
  let inView = false;
  let running = false;
  let hasEntered = false;
  let lastT = performance.now();

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    // Gentle idle breathing / curiosity drift before pointer moves
    if (!pointerActive && !calm) {
      targetNx = Math.sin(now * 0.00085) * 0.28;
      targetNy = Math.cos(now * 0.00065) * 0.14;
    }

    // Smooth exponential damping
    const k = 1 - Math.exp(-9.5 * dt);
    curNx += (targetNx - curNx) * k;
    curNy += (targetNy - curNy) * k;

    // Click bounce spring physics
    if (Math.abs(bobOffset) > 0.05 || Math.abs(bobVel) > 0.05) {
      const springK = 260;
      const damp = 18;
      const acc = -springK * bobOffset - damp * bobVel;
      bobVel += acc * dt;
      bobOffset += bobVel * dt;
      if (Math.abs(bobOffset) < 0.05 && Math.abs(bobVel) < 0.5) {
        bobOffset = 0;
        bobVel = 0;
      }
    }

    if (!calm) {
      const hoverLift = hoveringMascot ? -7 : 0;
      const tx = curNx * 9.5;
      const ty = curNy * 4.5 + hoverLift + bobOffset;
      const rotY = curNx * 17.5;
      const rotX = -curNy * 12.5;
      const rotZ = curNx * 3.8;
      rig.style.transform = `perspective(680px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;

      // Live eye-pupil & catchlight tracking (clamped cleanly inside dark eyeball at all angles)
      const ex = curNx * 22; // % of socket width
      const ey = curNy * 18; // % of socket height
      for (const p of pupils) {
        p.style.transform = `translate3d(${ex.toFixed(1)}%, ${ey.toFixed(1)}%, 0)`;
      }

      if (glint) {
        glint.style.transform = `translate3d(${(curNx * 18).toFixed(1)}px, ${(curNy * 6).toFixed(1)}px, 0) skewX(-18deg)`;
        glint.style.opacity = String((0.18 + Math.abs(curNx) * 0.24).toFixed(2));
      }
    }

    // Draw 10×10px fading pixel trail
    if (ctx && cw > 0 && ch > 0) {
      ctx.clearRect(0, 0, cw, ch);
      for (const [key, c] of cells) {
        const age = now - c.born;
        if (age >= c.life) {
          cells.delete(key);
          continue;
        }
        const t = 1 - age / c.life;
        // Ease-out alpha with subtle crisp square inset (9×9 inside 10×10 cell)
        ctx.globalAlpha = t * t * 0.94;
        ctx.fillStyle = c.color;
        ctx.fillRect(c.gx * CELL + 0.5, c.gy * CELL + 0.5, CELL - 1, CELL - 1);
      }
      ctx.globalAlpha = 1;
    }

    if (inView) requestAnimationFrame(tick);
    else running = false;
  };

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  scheduleBlink();

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          resizeCanvas();
          if (!hasEntered) {
            hasEntered = true;
            root.classList.add("is-ready");
            window.setTimeout(() => spawnSparks(10), 260);
          }
          if (!running) {
            running = true;
            lastT = performance.now();
            requestAnimationFrame(tick);
          }
        }
      },
      { rootMargin: "180px 0px" }
    ).observe(root);
  } else {
    inView = true;
    root.classList.add("is-ready");
    running = true;
    requestAnimationFrame(tick);
  }

  window.addEventListener("pagehide", () => window.clearTimeout(blinkTimer), { once: true });
}
