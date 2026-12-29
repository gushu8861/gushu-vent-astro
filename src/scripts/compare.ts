import type { ComparePair } from "../data/showreel";
import { clamp } from "./lib";

/**
 * Interactive Before/After Split-Screen Comparison Slider
 * (Pointer drag + touch + keyboard arrows + multi-pair dataset switcher)
 */
export function initCompareShowcase() {
  const root = document.querySelector<HTMLElement>("[data-compare]");
  if (!root) return;

  const pairs: ComparePair[] = JSON.parse(root.dataset.pairs || "[]");
  if (!pairs.length) return;

  const stage = root.querySelector<HTMLElement>("[data-cmp-stage]")!;
  const beforeImg = root.querySelector<HTMLImageElement>("[data-cmp-before]")!;
  const afterImg = root.querySelector<HTMLImageElement>("[data-cmp-after]")!;
  const beforeTag = root.querySelector<HTMLElement>("[data-cmp-before-label]")!;
  const afterTag = root.querySelector<HTMLElement>("[data-cmp-after-label]")!;
  const titleEl = root.querySelector<HTMLElement>("[data-cmp-title]")!;
  const subEl = root.querySelector<HTMLElement>("[data-cmp-sub]")!;
  const ctaEl = root.querySelector<HTMLAnchorElement>("[data-cmp-cta]");
  const ctaText = root.querySelector<HTMLElement>("[data-cmp-cta-label]");
  const handle = root.querySelector<HTMLElement>("[data-cmp-handle]")!;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cmp-tab]"));

  let pos = 50; // percentage 0..100
  const setPos = (pct: number) => {
    pos = clamp(pct, 4, 96);
    stage.style.setProperty("--split", `${pos.toFixed(2)}%`);
    handle.setAttribute("aria-valuenow", String(Math.round(pos)));
  };

  let dragging = false;
  const updateFromClientX = (clientX: number) => {
    const r = stage.getBoundingClientRect();
    if (r.width <= 0) return;
    setPos(((clientX - r.left) / r.width) * 100);
  };

  stage.addEventListener("pointerdown", (e) => {
    dragging = true;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("is-dragging");
    updateFromClientX(e.clientX);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });
  const endDrag = () => {
    dragging = false;
    stage.classList.remove("is-dragging");
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); setPos(pos - 4); }
    else if (e.key === "ArrowRight") { e.preventDefault(); setPos(pos + 4); }
    else if (e.key === "Home") { e.preventDefault(); setPos(10); }
    else if (e.key === "End") { e.preventDefault(); setPos(90); }
  });

  const selectPair = (id: string) => {
    const p = pairs.find((x) => x.id === id) || pairs[0];
    beforeImg.src = p.beforeSrc;
    beforeImg.alt = p.beforeLabel;
    afterImg.src = p.afterSrc;
    afterImg.alt = p.afterLabel;
    beforeTag.textContent = p.beforeLabel;
    afterTag.textContent = p.afterLabel;
    titleEl.textContent = p.title;
    subEl.textContent = p.subtitle;
    if (ctaEl && ctaText) {
      if (p.ctaHref && p.ctaLabel) {
        ctaEl.href = p.ctaHref;
        ctaText.textContent = p.ctaLabel;
        ctaEl.style.display = "";
      } else {
        ctaEl.style.display = "none";
      }
    }
    tabs.forEach((t) => {
      const on = t.dataset.cmpTab === p.id;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    setPos(50);
  };

  tabs.forEach((t) => t.addEventListener("click", () => selectPair(t.dataset.cmpTab!)));
  setPos(50);
}
