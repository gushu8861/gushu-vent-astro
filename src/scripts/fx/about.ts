// Behaviour for About.astro (moved out of the component so the Astro and Next builds share it).
import { onScrollFrame, reducedMotion } from "../lib";

// Scroll parallax for the full-bleed portrait (port of ImageParallax.tsx): the
// media block is taller than its stage, so it drifts against the scroll (up to
// 210px, capped by the real overhang) while zooming in up to 24%.
const el = document.querySelector<HTMLElement>("[data-parallax]");
if (el && !reducedMotion() && !document.documentElement.classList.contains("is-static-mode")) {
  const host = el.parentElement!;
  let hostDocTop = 0;
  let hostH = 1;
  let shift = 0;
  const measure = () => {
    const r = host.getBoundingClientRect();
    hostDocTop = r.top + (window.scrollY || 0);
    hostH = r.height || 1;
    const child = el.firstElementChild as HTMLElement | null;
    const slack = child ? Math.max(0, (child.offsetHeight - hostH) / 2) : 0;
    shift = Math.min(210, slack * 0.9);
  };
  measure();
  window.addEventListener("load", measure, { once: true });
  window.addEventListener("resize", measure, { passive: true });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(measure).observe(host);

  onScrollFrame(() => {
    const vh = window.innerHeight || 1;
    const top = hostDocTop - (window.scrollY || 0);
    if (top > vh + 120 || top + hostH < -120) return;
    const c = Math.max(-1, Math.min(1, (top + hostH / 2 - vh / 2) / (vh / 2 + hostH / 2)));
    const q = Math.max(0, Math.min(1, (vh - top) / vh));
    el.style.transform = "translate3d(0," + (c * shift).toFixed(2) + "px,0) scale(" + (1 + 0.24 * q).toFixed(4) + ")";
  });
}
