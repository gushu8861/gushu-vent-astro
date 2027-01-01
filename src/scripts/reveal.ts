import { onScrollFrame, reducedMotion } from "./lib";

const EASE = (p: number) => 1 - Math.pow(1 - p, 3);
const SMOOTH = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);

/**
 * 240fps Zero-Layout-Thrash Scroll Reveal:
 * Pre-caches document-space offsets on resize/load (ZERO getBoundingClientRect on scroll!)
 * and animates strictly GPU-composited opacity + translate3d (eliminating dynamic CSS blur paints).
 */
const words = Array.from(document.querySelectorAll<HTMLElement>(".sw"));
const blocks = Array.from(document.querySelectorAll<HTMLElement>(".sf"));

interface TrackedEl {
  el: HTMLElement;
  docTop: number;
  h: number;
  lastP: number;
}

if (!reducedMotion() && !document.documentElement.classList.contains("is-static-mode") && (words.length || blocks.length)) {
  const wordItems: TrackedEl[] = words.map((el) => ({ el, docTop: 0, h: 0, lastP: -1 }));
  const blockItems: TrackedEl[] = blocks.map((el) => ({ el, docTop: 0, h: 0, lastP: -1 }));

  const measureAll = () => {
    const sy = window.scrollY || 0;
    for (const it of wordItems) {
      const r = it.el.getBoundingClientRect();
      it.docTop = r.top + sy;
      it.h = r.height;
    }
    for (const it of blockItems) {
      const r = it.el.getBoundingClientRect();
      it.docTop = r.top + sy;
      it.h = r.height;
    }
  };

  measureAll();
  let measureTimer = 0;
  const scheduleMeasure = () => {
    window.clearTimeout(measureTimer);
    measureTimer = window.setTimeout(measureAll, 160);
  };
  window.addEventListener("load", measureAll, { once: true });
  window.addEventListener("resize", scheduleMeasure, { passive: true });

  onScrollFrame(() => {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 1;
    const ws = vh * 0.95;
    const we = vh * 0.52;
    const wDenom = ws - we;

    for (const it of wordItems) {
      const top = it.docTop - sy;
      const e = top >= ws ? 0 : top <= we ? 1 : EASE((ws - top) / wDenom);
      if (Math.abs(e - it.lastP) < 0.001) continue;
      it.lastP = e;
      it.el.style.opacity = e.toFixed(3);
      it.el.style.transform = e < 0.999 ? `translate3d(0,${((1 - e) * 10).toFixed(2)}px,0)` : "";
    }

    const bs = vh * 1.02;
    const be = vh * 0.42;
    const bDenom = bs - be;
    for (const it of blockItems) {
      const top = it.docTop - sy;
      const e = top >= bs ? 0 : top <= be ? 1 : SMOOTH((bs - top) / bDenom);
      if (Math.abs(e - it.lastP) < 0.001) continue;
      it.lastP = e;
      it.el.style.opacity = e.toFixed(3);
      it.el.style.transform = e < 0.999 ? `translate3d(0,${((1 - e) * 16).toFixed(2)}px,0)` : "";
    }
  });
}
