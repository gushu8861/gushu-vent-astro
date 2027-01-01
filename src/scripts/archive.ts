/**
 * Filterable archive tabs + global accessible high-res image lightbox
 * (shared between Homepage PortfolioArchive and Case Study gallery grids).
 */
export function initArchiveAndLightbox() {
  // 1) Category filter tabs
  const archive = document.querySelector<HTMLElement>("[data-archive]");
  if (archive) {
    const tabs = Array.from(archive.querySelectorAll<HTMLButtonElement>("[data-filter]"));
    const cards = Array.from(archive.querySelectorAll<HTMLElement>("[data-category]"));
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const filter = tab.dataset.filter || "all";
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        cards.forEach((card) => {
          const match = filter === "all" || card.dataset.category === filter;
          card.hidden = !match;
        });
      });
    });
  }

  // 2) Global Lightbox
  const modal = document.querySelector<HTMLElement>("[data-lightbox]");
  if (!modal) return;
  const imgEl = modal.querySelector<HTMLImageElement>("[data-lb-img]")!;
  const titleEl = modal.querySelector<HTMLElement>("[data-lb-title]")!;
  const subEl = modal.querySelector<HTMLElement>("[data-lb-sub]")!;
  const metaEl = modal.querySelector<HTMLElement>("[data-lb-meta]")!;
  const counterEl = modal.querySelector<HTMLElement>("[data-lb-counter]")!;
  const hrefBtn = modal.querySelector<HTMLAnchorElement>("[data-lb-href-btn]");
  const panoBtn = modal.querySelector<HTMLAnchorElement>("[data-lb-pano-btn]");
  const prevBtn = modal.querySelector<HTMLButtonElement>("[data-lb-prev]");
  const nextBtn = modal.querySelector<HTMLButtonElement>("[data-lb-next]");
  const closeEls = Array.from(modal.querySelectorAll<HTMLElement>("[data-lb-close]"));

  interface LbEntry {
    src: string;
    title: string;
    sub: string;
    meta: string;
    href: string;
    pano: string;
  }

  let currentList: LbEntry[] = [];
  let currentIdx = 0;

  const render = () => {
    const item = currentList[currentIdx];
    if (!item) return;
    imgEl.src = item.src;
    imgEl.alt = item.title;
    titleEl.textContent = item.title;
    subEl.textContent = item.sub;
    metaEl.textContent = item.meta;
    counterEl.textContent = `${currentIdx + 1} / ${currentList.length}`;
    if (hrefBtn) {
      hrefBtn.href = item.href || "#";
      hrefBtn.classList.toggle("is-hidden", !item.href);
    }
    if (panoBtn) {
      panoBtn.href = item.pano || "#";
      panoBtn.classList.toggle("is-hidden", !item.pano);
    }
    const single = currentList.length <= 1;
    if (prevBtn) prevBtn.style.display = single ? "none" : "";
    if (nextBtn) nextBtn.style.display = single ? "none" : "";
  };

  const open = (list: LbEntry[], idx: number) => {
    currentList = list;
    currentIdx = idx;
    render();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    window.__lenis?.stop?.();
  };

  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    window.__lenis?.start?.();
  };

  const step = (delta: number) => {
    if (!currentList.length) return;
    currentIdx = (currentIdx + delta + currentList.length) % currentList.length;
    render();
  };

  closeEls.forEach((el) => el.addEventListener("click", close));
  prevBtn?.addEventListener("click", () => step(-1));
  nextBtn?.addEventListener("click", () => step(1));

  window.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  });

  // Bind triggers on any [data-lightbox-item] (archive cards & case study gallery figures)
  const collectVisible = (scope: ParentNode): HTMLElement[] =>
    Array.from(scope.querySelectorAll<HTMLElement>("[data-lightbox-item]")).filter((el) => !el.hidden);

  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("a")) return; // allow normal navigation on links inside cards
    const btn = target.closest<HTMLElement>(".archive-media-btn, [data-lb-trigger]");
    if (!btn) return;
    const itemEl = btn.closest<HTMLElement>("[data-lightbox-item]");
    if (!itemEl) return;
    const container = itemEl.closest<HTMLElement>("[data-archive-grid], [data-project-gallery]") || document;
    const visible = collectVisible(container);
    const list: LbEntry[] = visible.map((el) => ({
      src: el.dataset.lbSrc || "",
      title: el.dataset.lbTitle || "",
      sub: el.dataset.lbSub || "",
      meta: el.dataset.lbMeta || "",
      href: el.dataset.lbHref || "",
      pano: el.dataset.lbPano || "",
    }));
    const idx = Math.max(0, visible.indexOf(itemEl));
    open(list, idx);
  });
}
