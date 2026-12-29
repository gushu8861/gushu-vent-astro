/**
 * Interactive Video Showreel Cinema:
 * - Hover preview on desktop cards (muted autoplay loop)
 * - Cinema Modal player with speed switcher (0.5x / 1x / 1.5x), mute toggle, and keyboard shortcuts
 */
export function initShowreel() {
  const section = document.querySelector<HTMLElement>("[data-showreel]");
  if (!section) return;

  // Hover-to-play preview videos on pointer-fine devices
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-reel-card]"));
  if (fine) {
    cards.forEach((card) => {
      const vid = card.querySelector<HTMLVideoElement>("video[data-reel-preview]");
      if (!vid) return;
      card.addEventListener("mouseenter", () => {
        if (!vid.src && vid.dataset.src) vid.src = vid.dataset.src;
        vid.play().catch(() => {});
      });
      card.addEventListener("mouseleave", () => {
        vid.pause();
        vid.currentTime = 0;
      });
    });
  }

  // Cinema Modal
  const modal = document.querySelector<HTMLElement>("[data-reel-modal]");
  if (!modal) return;
  const player = modal.querySelector<HTMLVideoElement>("[data-reel-player]")!;
  const titleEl = modal.querySelector<HTMLElement>("[data-reel-title]")!;
  const descEl = modal.querySelector<HTMLElement>("[data-reel-desc]")!;
  const catEl = modal.querySelector<HTMLElement>("[data-reel-cat]")!;
  const hrefBtn = modal.querySelector<HTMLAnchorElement>("[data-reel-href]");
  const speedBtns = Array.from(modal.querySelectorAll<HTMLButtonElement>("[data-reel-speed]"));
  const closeEls = Array.from(modal.querySelectorAll<HTMLElement>("[data-reel-close]"));

  const openModal = (card: HTMLElement) => {
    const src = card.dataset.video || "";
    const poster = card.dataset.poster || "";
    const title = card.dataset.title || "";
    const desc = card.dataset.desc || "";
    const cat = card.dataset.cat || "";
    const href = card.dataset.href || "";
    const hasAudio = card.dataset.audio === "true";

    player.poster = poster;
    player.src = src;
    player.muted = !hasAudio;
    player.playbackRate = 1;
    speedBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.reelSpeed === "1"));

    titleEl.textContent = title;
    descEl.textContent = desc;
    catEl.textContent = cat;
    if (hrefBtn) {
      hrefBtn.href = href || "#";
      hrefBtn.classList.toggle("is-hidden", !href);
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    window.__lenis?.stop?.();
    player.play().catch(() => {});
  };

  const closeModal = () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    window.__lenis?.start?.();
  };

  cards.forEach((card) => {
    const btn = card.querySelector<HTMLButtonElement>("[data-reel-open]");
    btn?.addEventListener("click", () => openModal(card));
  });

  speedBtns.forEach((b) => {
    b.addEventListener("click", () => {
      const rate = Number(b.dataset.reelSpeed) || 1;
      player.playbackRate = rate;
      speedBtns.forEach((x) => x.classList.toggle("is-active", x === b));
    });
  });

  closeEls.forEach((el) => el.addEventListener("click", closeModal));
  window.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("is-open")) return;
    if (e.key === "Escape") closeModal();
  });
}
