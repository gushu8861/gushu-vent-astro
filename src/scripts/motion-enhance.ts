import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion, scrollToY } from "./lib";

/**
 * Powered by greensock/GSAP + ScrollTrigger:
 * - Top scroll reading progress bar
 * - Choreographed entrance reveals for Showreel, Compare, Archive & Resume cards
 * - Mouse spotlight hover glow on interactive cards
 * - Floating Back-to-Top button
 */
export function initMotionEnhancements() {
  const calm = reducedMotion();

  // 1) Top reading progress bar + Back-to-Top button
  const progressBar = document.querySelector<HTMLElement>("[data-scroll-progress]");
  const backTop = document.querySelector<HTMLButtonElement>("[data-back-top]");

  const updateScrollWidgets = () => {
    const scrollTop = window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (backTop) backTop.classList.toggle("is-visible", scrollTop > 520);
  };
  updateScrollWidgets();
  window.addEventListener("scroll", updateScrollWidgets, { passive: true });
  window.addEventListener("resize", updateScrollWidgets);

  backTop?.addEventListener("click", () => scrollToY(0));

  // 2) Mouse spotlight border/glow tracking on desktop fine-pointer devices
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.addEventListener(
      "pointermove",
      (e) => {
        const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(
          ".archive-card, .reel-card, .venue-card, .resume-card, .lab-panel"
        );
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  }

  // 3) GSAP ScrollTrigger staggered entrance reveals (skipped under reduced-motion)
  if (!calm) {
    gsap.registerPlugin(ScrollTrigger);
    const groups = document.querySelectorAll<HTMLElement>("[data-gsap-stagger]");
    groups.forEach((group) => {
      const children = Array.from(group.children) as HTMLElement[];
      if (!children.length) return;
      gsap.from(children, {
        y: 26,
        opacity: 0,
        duration: 0.72,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: group,
          start: "top 86%",
          once: true,
        },
      });
    });

    // Resume skill bars fill animation
    const bars = document.querySelectorAll<HTMLElement>("[data-skill-fill]");
    bars.forEach((bar) => {
      const targetW = bar.dataset.skillFill || "80%";
      gsap.fromTo(
        bar,
        { width: "0%" },
        {
          width: targetW,
          duration: 1.0,
          ease: "power3.out",
          scrollTrigger: {
            trigger: bar,
            start: "top 90%",
            once: true,
          },
        }
      );
    });

    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
  }
}
