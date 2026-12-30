import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "./lib";

// SINGLE UNIFIED 240Hz TICKER: Lenis driven strictly by GSAP's ticker with lagSmoothing(0)
// Eliminates dual-rAF phase drift & micro-stutter on 120Hz/240Hz displays!
if (!reducedMotion()) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(0);

  const lenis = new Lenis({
    lerp: 0.11,
    smoothWheel: true,
    syncTouch: false,
  });
  window.__lenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
}
