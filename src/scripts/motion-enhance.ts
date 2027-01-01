import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onScrollFrame, reducedMotion, scrollToY } from "./lib";

/**
 * Spatial Unfold Motion & Navigation System (120fps zero-layout-thrash):
 * - Top scroll reading progress bar & Back-to-Top button
 * - Floating Chapter Index active-state tracker (01..05)
 * - Contextual drag cursor pill for Panorama & Comparison Slider
 * - Signature "Spatial Unfold" clip-path reveal (700ms chapter rhythm)
 * - Respects both prefers-reduced-motion and explicit Static Mode
 */
export function initMotionEnhancements() {
  const isCalm = () =>
    reducedMotion() || document.documentElement.classList.contains("is-static-mode");

  // 1) Top reading progress bar + Back-to-Top button + ChapterNav tracker (cached heights!)
  const progressBar = document.querySelector<HTMLElement>("[data-scroll-progress]");
  const backTop = document.querySelector<HTMLButtonElement>("[data-back-top]");
  const chapterLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-chapter-link]"));
  const chapterSections = chapterLinks
    .map((link) => {
      const id = link.dataset.chapterLink || "";
      const sec = document.getElementById(id);
      return sec ? { id, link, sec, docTop: 0 } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  let cachedMaxScroll = 1;
  let lastBackTopVis = false;
  let lastChapterId = chapterSections[0]?.id || "";

  const measureLayout = () => {
    const sy = window.scrollY || 0;
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    for (const item of chapterSections) {
      item.docTop = item.sec.getBoundingClientRect().top + sy;
    }
  };
  measureLayout();
  let maxTimer = 0;
  const scheduleMeasure = () => {
    window.clearTimeout(maxTimer);
    maxTimer = window.setTimeout(measureLayout, 180);
  };
  window.addEventListener("load", measureLayout, { once: true });
  window.addEventListener("resize", scheduleMeasure, { passive: true });

  onScrollFrame(() => {
    const scrollTop = window.scrollY || 0;
    const ratio = Math.min(1, Math.max(0, scrollTop / cachedMaxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;

    const showTop = scrollTop > 520;
    if (backTop && showTop !== lastBackTopVis) {
      lastBackTopVis = showTop;
      backTop.classList.toggle("is-visible", showTop);
    }

    if (chapterSections.length) {
      const probe = scrollTop + window.innerHeight * 0.32;
      let activeId = chapterSections[0].id;
      for (const item of chapterSections) {
        if (probe >= item.docTop - 40) activeId = item.id;
      }
      if (activeId !== lastChapterId) {
        lastChapterId = activeId;
        chapterSections.forEach((item) => {
          const on = item.id === activeId;
          item.link.classList.toggle("is-active", on);
          if (on) item.link.setAttribute("aria-current", "true");
          else item.link.removeAttribute("aria-current");
        });
      }
    }
  });

  backTop?.addEventListener("click", () => scrollToY(0));

  // 2) rAF-coalesced card hover glow + contextual drag cursor badge ("拖拽环视" / "左右拖动")
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let activeCard: HTMLElement | null = null;
    let cardRect: DOMRect | null = null;
    let ptrX = 0;
    let ptrY = 0;
    let spotRaf = 0;

    const dragPill = document.createElement("div");
    dragPill.className = "drag-cursor-pill";
    dragPill.setAttribute("aria-hidden", "true");
    document.body.appendChild(dragPill);
    let activeDragKind = "";

    const flushPointer = () => {
      spotRaf = 0;
      if (activeCard && cardRect) {
        activeCard.style.setProperty("--mx", `${(ptrX - cardRect.left).toFixed(1)}px`);
        activeCard.style.setProperty("--my", `${(ptrY - cardRect.top).toFixed(1)}px`);
      }
      if (activeDragKind) {
        dragPill.style.transform = `translate3d(${(ptrX + 18).toFixed(1)}px, ${(ptrY + 18).toFixed(1)}px, 0)`;
      }
    };

    window.addEventListener("scroll", () => {
      if (activeCard) cardRect = null;
    }, { passive: true });

    document.addEventListener(
      "pointermove",
      (e) => {
        const target = e.target as HTMLElement | null;
        ptrX = e.clientX;
        ptrY = e.clientY;

        const card = target?.closest<HTMLElement>(
          ".archive-card, .reel-card, .venue-card, .resume-card, .lab-panel, .spread-row"
        );
        if (!card) {
          activeCard = null;
          cardRect = null;
        } else if (card !== activeCard || !cardRect) {
          activeCard = card;
          cardRect = card.getBoundingClientRect();
        }

        // Show contextual drag badge over interactive drag surfaces (hidden over buttons/controls)
        const dragZone = target?.closest<HTMLElement>("[data-cursor]");
        const overControl = Boolean(target?.closest("button, a, input, .pano-hud-top, .pano-controls, .pano-dock, .pano-popover, .pano-tune-panel"));
        const nextKind = dragZone && !overControl && !isCalm() ? dragZone.dataset.cursor || "" : "";
        if (nextKind !== activeDragKind) {
          activeDragKind = nextKind;
          dragPill.classList.toggle("is-on", Boolean(nextKind));
          if (nextKind === "drag") dragPill.textContent = "拖拽环视";
          else if (nextKind === "drag-x") dragPill.textContent = "左右拖动";
        }

        if ((activeCard || activeDragKind) && !spotRaf) {
          spotRaf = requestAnimationFrame(flushPointer);
        }
      },
      { passive: true }
    );
  }

  // 3) Signature "Spatial Unfold" GSAP reveals (700ms chapter / 350ms UI rhythm)
  if (!isCalm()) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll<HTMLElement>("[data-gsap-stagger]").forEach((group) => {
      const children = Array.from(group.children) as HTMLElement[];
      if (!children.length) return;
      gsap.from(children, {
        clipPath: "inset(10% 0% 0% 0% round 12px)",
        opacity: 0,
        y: 14,
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "clipPath,transform,opacity",
        scrollTrigger: {
          trigger: group,
          start: "top 86%",
          once: true,
        },
      });
    });

    document.querySelectorAll<HTMLElement>("[data-skill-fill]").forEach((bar) => {
      const targetW = bar.dataset.skillFill || "80%";
      gsap.fromTo(
        bar,
        { width: "0%" },
        {
          width: targetW,
          duration: 0.7,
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
