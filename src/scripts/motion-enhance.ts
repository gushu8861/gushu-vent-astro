import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onScrollFrame, reducedMotion, scrollToY } from "./lib";

/**
 * Powered by greensock/GSAP + ScrollTrigger (240fps zero-layout-thrash edition):
 * - Top scroll reading progress bar (cached maxScroll, rAF-batched)
 * - Choreographed entrance reveals for Showreel, Compare, Archive & Resume cards
 * - Cached-rect rAF-coalesced mouse spotlight hover glow on interactive cards
 * - Floating Back-to-Top button
 */
export function initMotionEnhancements() {
  const calm = reducedMotion();

  // 1) Top reading progress bar + Back-to-Top button (ZERO scrollHeight reads during scroll!)
  const progressBar = document.querySelector<HTMLElement>("[data-scroll-progress]");
  const backTop = document.querySelector<HTMLButtonElement>("[data-back-top]");
  let cachedMaxScroll = 1;
  let lastBackTopVis = false;
  const measureMaxScroll = () => {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };
  measureMaxScroll();
  let maxTimer = 0;
  const scheduleMaxScroll = () => {
    window.clearTimeout(maxTimer);
    maxTimer = window.setTimeout(measureMaxScroll, 180);
  };
  window.addEventListener("load", measureMaxScroll, { once: true });
  window.addEventListener("resize", scheduleMaxScroll, { passive: true });

  onScrollFrame(() => {
    const scrollTop = window.scrollY || 0;
    const ratio = Math.min(1, Math.max(0, scrollTop / cachedMaxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    const showTop = scrollTop > 520;
    if (backTop && showTop !== lastBackTopVis) {
      lastBackTopVis = showTop;
      backTop.classList.toggle("is-visible", showTop);
    }
  });

  backTop?.addEventListener("click", () => scrollToY(0));

  // 2) rAF-coalesced mouse spotlight tracking with cached active card rect (zero 1000Hz layout thrash!)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let activeCard: HTMLElement | null = null;
    let cardRect: DOMRect | null = null;
    let ptrX = 0;
    let ptrY = 0;
    let spotRaf = 0;

    const flushSpot = () => {
      spotRaf = 0;
      if (!activeCard || !cardRect) return;
      activeCard.style.setProperty("--mx", `${(ptrX - cardRect.left).toFixed(1)}px`);
      activeCard.style.setProperty("--my", `${(ptrY - cardRect.top).toFixed(1)}px`);
    };

    window.addEventListener("scroll", () => {
      if (activeCard) cardRect = null;
    }, { passive: true });

    document.addEventListener(
      "pointermove",
      (e) => {
        const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(
          ".archive-card, .reel-card, .venue-card, .resume-card, .lab-panel"
        );
        if (!card) {
          activeCard = null;
          cardRect = null;
          return;
        }
        if (card !== activeCard || !cardRect) {
          activeCard = card;
          cardRect = card.getBoundingClientRect();
        }
        ptrX = e.clientX;
        ptrY = e.clientY;
        if (!spotRaf) spotRaf = requestAnimationFrame(flushSpot);
      },
      { passive: true }
    );
  }

  // 3) GSAP ScrollTrigger staggered entrance reveals (skipped under reduced-motion)
  if (!calm) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);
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
