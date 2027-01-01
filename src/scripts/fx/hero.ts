// Behaviour for Hero.astro: WebGL cylinder carousel + smooth slogan fade before lower sections.
import { initCarousel } from "../carousel";
import { afterPaint } from "../lib";

afterPaint(() => document.querySelectorAll<HTMLElement>("[data-carousel]").forEach(initCarousel));

// Prevent sticky .hero-bottom from colliding with topbar/next section when leaving #hero
const heroBottom = document.querySelector<HTMLElement>("[data-hero-bottom]");
const nextSec = document.getElementById("panorama-preview") || document.getElementById("about-alt");
if (heroBottom && nextSec && typeof IntersectionObserver !== "undefined") {
  new IntersectionObserver(
    (entries) => {
      const approaching = entries[0]?.isIntersecting ?? false;
      heroBottom.classList.toggle("is-faded", approaching);
    },
    { threshold: 0.08 }
  ).observe(nextSec);
}
