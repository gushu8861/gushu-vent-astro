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
