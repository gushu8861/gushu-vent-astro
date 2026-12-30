/**
 * Every behaviour on the site, in one place. Each module reads the markup
 * already on the page and enhances it; a module whose markup is not on the
 * current page does nothing.
 */
import "./fx/topbar";
import "./fx/scroll-ring";
import "./fx/hero";
import { initAllPanoramas } from "./panorama";
import { initArchiveAndLightbox } from "./archive";
import { initShowreel } from "./showreel";
import { initCompareShowcase } from "./compare";
import { initCommandPalette } from "./cmdk";
import { initMotionEnhancements } from "./motion-enhance";
import { initShaderLab } from "./shader-lab";
import "./reveal";
import "./fx/about";
import "./fx/awards";
import "./fx/principles";
import "./fx/ticker";
import "./fx/services";
import "./fx/gallery";
import "./fx/faq";
import "./fx/contact";
import "./fx/footer";
import "./smooth-scroll";

initAllPanoramas();
initArchiveAndLightbox();
initShowreel();
initCompareShowcase();
initCommandPalette();
initMotionEnhancements();
initShaderLab();

// Code-split Three.js + GLTFLoader strictly onto pages with the 3D Mascot Stage
if (document.querySelector("[data-mascot-stage]")) {
  import("./mascot-stage").then(({ initMascotStage }) => initMascotStage());
}
