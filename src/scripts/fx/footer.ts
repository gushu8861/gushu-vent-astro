// Behaviour for Footer.astro: lazy WebGL shader + responsive wordmark sizing (capped for CJK balance).
import { initShader } from "../shader";
import { whenNear } from "../lib";

document.querySelectorAll<HTMLCanvasElement>("[data-shader]").forEach((el) => whenNear(el, () => initShader(el)));

document.querySelectorAll<HTMLElement>("[data-fit]").forEach((box) => {
  const probe = box.querySelector<HTMLElement>("[data-probe]")!;
  const fit = () => {
    const w = probe.getBoundingClientRect().width;
    if (w > 0) {
      const calc = (box.clientWidth / w) * 100;
      box.style.fontSize = `${Math.min(168, Math.max(40, calc)).toFixed(1)}px`;
    }
  };
  fit();
  let fitRaf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(fitRaf);
    fitRaf = requestAnimationFrame(fit);
  }).observe(box);
  document.fonts?.ready.then(fit);
});
