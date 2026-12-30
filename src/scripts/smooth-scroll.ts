import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "./lib";

// Native GPU-compositor scroll (zero JS main-thread wheel-hijack stutter when multiple WebGL
// canvases coexist on the same page!) paired with GSAP cleanly locked to 120fps.
if (!reducedMotion()) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.fps(120);
  gsap.ticker.lagSmoothing(0);
  ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });
}
