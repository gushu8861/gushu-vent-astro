// Behaviour for Hero.astro: crisp true-color showcase with 280ms chromatic transition.
import { initCarousel } from "../carousel";
import { afterPaint } from "../lib";

afterPaint(() => {
  document.querySelectorAll<HTMLElement>("[data-hero-stage]").forEach(initCarousel);
});
