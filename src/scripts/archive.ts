/**
 * Complete Works Index:
 * - Category filter tabs across Grid / List / Constellation Graph views
 * - Live hover video previews on real-time interactive/VFX cards
 * - Interactive SVG Work Relationship Graph connecting disciplines & shared works
 * - Accessible high-res lightbox modal shared with Case Study galleries
 */
interface GraphWork {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  categoryLabel: string;
  year: string;
  image: string;
  tags: string[];
  projectHref: string;
  panoHref: string;
}

const CAT_META: Record<string, { label: string; angle: number; color: string }> = {
  space: { label: "720° 全景与空间", angle: -1.55, color: "#6D9F82" },
  game: { label: "Unity 3D & VFX", angle: -0.3, color: "#C9A46B" },
  interactive: { label: "WebGL 交互系统", angle: 0.96, color: "#8EC2A3" },
  brand: { label: "商业平面与包装", angle: 2.22, color: "#B8936A" },
  craft: { label: "插画摄影与手作", angle: 3.48, color: "#9EB09E" },
};

export function initArchiveAndLightbox() {
  const archive = document.querySelector<HTMLElement>("[data-archive]");
  let activeFilter = "all";
  let activeView: "grid" | "list" | "graph" = "grid";
  let graphBuilt = false;

  // Helper exposed for Command Palette view switching
  const applyArchiveView = (view: "grid" | "list" | "graph") => {
    if (!archive) return;
    activeView = view;
    archive.querySelectorAll<HTMLButtonElement>("[data-archive-view]").forEach((btn) => {
      const on = btn.dataset.archiveView === view;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    archive.querySelectorAll<HTMLElement>("[data-view-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== view;
    });
    const expWrap = archive.querySelector<HTMLElement>("[data-archive-expand-wrap]");
    if (expWrap) expWrap.hidden = view !== "grid" || activeFilter !== "all" || expandedAll;
    if (view === "graph" && !graphBuilt) {
      buildGraph();
      graphBuilt = true;
    }
    if (view === "graph") syncGraphFilter();
  };
  let expandedAll = false;

  const syncGraphFilter = () => {
    if (!archive) return;
    const svg = archive.querySelector<SVGSVGElement>("[data-archive-graph]");
    if (!svg) return;
    svg.querySelectorAll<SVGElement>("[data-gn-cat]").forEach((el) => {
      const dim = activeFilter !== "all" && el.dataset.gnCat !== activeFilter;
      el.classList.toggle("is-dim", dim);
    });
  };

  const buildGraph = () => {
    if (!archive) return;
    const svg = archive.querySelector<SVGSVGElement>("[data-archive-graph]");
    const items: GraphWork[] = JSON.parse(archive.dataset.archiveItems || "[]");
    if (!svg || !items.length) return;

    const giTitle = archive.querySelector<HTMLElement>("[data-gi-title]");
    const giSub = archive.querySelector<HTMLElement>("[data-gi-sub]");
    const giActions = archive.querySelector<HTMLElement>("[data-gi-actions]");
    const giHref = archive.querySelector<HTMLAnchorElement>("[data-gi-href]");

    const ns = "http://www.w3.org/2000/svg";
    const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>) => {
      const el = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };

    const cx = 600;
    const cy = 330;
    const hubR = 148;
    const leafR = 258;

    // Subtle concentric growth rings behind the constellation
    [94, 178, 272].forEach((r, idx) => {
      svg.appendChild(
        mk("circle", {
          cx: String(cx),
          cy: String(cy),
          r: String(r),
          fill: "none",
          stroke: "rgba(242,240,234,0.06)",
          "stroke-dasharray": idx === 2 ? "3 6" : "none",
        })
      );
    });

    const edgeLayer = mk("g", { class: "graph-edges" });
    const nodeLayer = mk("g", { class: "graph-nodes" });
    svg.appendChild(edgeLayer);
    svg.appendChild(nodeLayer);

    // Group items by category
    const byCat = new Map<string, GraphWork[]>();
    items.forEach((it) => {
      const arr = byCat.get(it.category) || [];
      arr.push(it);
      byCat.set(it.category, arr);
    });

    // Render Discipline Hubs + Work Nodes
    Object.entries(CAT_META).forEach(([catKey, meta]) => {
      const hx = cx + Math.cos(meta.angle) * hubR * 1.45;
      const hy = cy + Math.sin(meta.angle) * hubR * 0.92;

      // Trunk edge: Center -> Hub
      edgeLayer.appendChild(
        mk("line", {
          x1: String(cx),
          y1: String(cy),
          x2: hx.toFixed(1),
          y2: hy.toFixed(1),
          stroke: meta.color,
          "stroke-opacity": "0.38",
          "stroke-width": "1.6",
          "data-gn-cat": catKey,
        })
      );

      const list = byCat.get(catKey) || [];
      const spread = Math.min(1.22, 0.72 + list.length * 0.045);
      list.forEach((work, i) => {
        const frac = list.length > 1 ? i / (list.length - 1) - 0.5 : 0;
        const a = meta.angle + frac * spread;
        const tier = i % 3;
        const rad = leafR + (tier === 0 ? -24 : tier === 1 ? 14 : 46);
        const wx = Math.max(96, Math.min(1104, cx + Math.cos(a) * rad * 1.66));
        const wy = Math.max(36, Math.min(624, cy + Math.sin(a) * rad * 0.96));

        edgeLayer.appendChild(
          mk("line", {
            x1: hx.toFixed(1),
            y1: hy.toFixed(1),
            x2: wx.toFixed(1),
            y2: wy.toFixed(1),
            stroke: meta.color,
            "stroke-opacity": "0.22",
            "stroke-width": "1",
            "data-gn-cat": catKey,
          })
        );

        const g = mk("g", {
          class: "graph-leaf",
          "data-gn-cat": catKey,
          tabindex: "0",
          role: "button",
          "aria-label": work.title,
        });
        g.appendChild(
          mk("circle", {
            cx: wx.toFixed(1),
            cy: wy.toFixed(1),
            r: work.projectHref ? "7.5" : "5.5",
            fill: meta.color,
            "fill-opacity": "0.9",
            stroke: "#0E0F0D",
            "stroke-width": "2",
          })
        );

        const shortTitle = work.title.length > 11 ? `${work.title.slice(0, 10)}…` : work.title;
        const label = mk("text", {
          x: (wx + (wx >= cx ? 12 : -12)).toFixed(1),
          y: (wy + 4).toFixed(1),
          "text-anchor": wx >= cx ? "start" : "end",
          class: "graph-leaf-label",
        });
        label.textContent = shortTitle;
        g.appendChild(label);

        const focusWork = () => {
          if (giTitle) giTitle.textContent = work.title;
          if (giSub) giSub.textContent = `${work.categoryLabel} · ${work.year} — ${work.subtitle}`;
          if (giActions && giHref) {
            if (work.projectHref || work.panoHref) {
              giHref.href = work.panoHref || work.projectHref;
              giHref.textContent = work.panoHref ? "进入 720° 全景 ↗" : "打开深度案例 ↗";
              giActions.hidden = false;
            } else {
              giActions.hidden = true;
            }
          }
        };

        g.addEventListener("mouseenter", focusWork);
        g.addEventListener("focus", focusWork);
        g.addEventListener("click", () => {
          focusWork();
          openSingleLightbox({
            src: work.image,
            title: work.title,
            sub: work.subtitle,
            meta: `${work.categoryLabel} · ${work.year}`,
            href: work.projectHref,
            pano: work.panoHref,
          });
        });
        nodeLayer.appendChild(g);
      });

      // Hub circle & label
      const hubG = mk("g", { class: "graph-hub", "data-gn-cat": catKey });
      hubG.appendChild(
        mk("circle", {
          cx: hx.toFixed(1),
          cy: hy.toFixed(1),
          r: "16",
          fill: "#151714",
          stroke: meta.color,
          "stroke-width": "2",
        })
      );
      const hubTxt = mk("text", {
        x: hx.toFixed(1),
        y: (hy - 22).toFixed(1),
        "text-anchor": "middle",
        class: "graph-hub-label",
      });
      hubTxt.textContent = `${meta.label} (${list.length})`;
      hubG.appendChild(hubTxt);
      nodeLayer.appendChild(hubG);
    });

    // Center "古树" origin node
    const core = mk("g", { class: "graph-core" });
    core.appendChild(mk("circle", { cx: String(cx), cy: String(cy), r: "28", fill: "#B44332" }));
    const coreTxt = mk("text", {
      x: String(cx),
      y: String(cy + 6),
      "text-anchor": "middle",
      class: "graph-core-label",
    });
    coreTxt.textContent = "古树";
    core.appendChild(coreTxt);
    nodeLayer.appendChild(core);
  };

  if (archive) {
    // 1) Category filter tabs + progressive expand button (disciplined homepage height)
    const tabs = Array.from(archive.querySelectorAll<HTMLButtonElement>("[data-filter]"));
    const cards = Array.from(archive.querySelectorAll<HTMLElement>("[data-category]"));
    const gridCards = Array.from(archive.querySelectorAll<HTMLElement>("[data-archive-grid] .archive-card"));
    const yearGroups = Array.from(archive.querySelectorAll<HTMLElement>("[data-year-group]"));
    const expWrap = archive.querySelector<HTMLElement>("[data-archive-expand-wrap]");
    const expBtn = archive.querySelector<HTMLButtonElement>("[data-archive-expand]");

    const syncCollapsed = () => {
      const shouldCollapse = activeFilter === "all" && !expandedAll;
      gridCards.forEach((card, i) => {
        card.classList.toggle("is-collapsed", shouldCollapse && i >= 12);
      });
      if (expWrap) expWrap.hidden = activeView !== "grid" || !shouldCollapse;
    };

    expBtn?.addEventListener("click", () => {
      expandedAll = true;
      syncCollapsed();
    });

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        activeFilter = tab.dataset.filter || "all";
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        cards.forEach((card) => {
          const match = activeFilter === "all" || card.dataset.category === activeFilter;
          card.hidden = !match;
        });
        yearGroups.forEach((grp) => {
          const anyVisible = Array.from(grp.querySelectorAll<HTMLElement>("[data-category]")).some((el) => !el.hidden);
          grp.hidden = !anyVisible;
        });
        syncCollapsed();
        syncGraphFilter();
      });
    });

    // 2) View switcher buttons + Command Palette integration
    archive.querySelectorAll<HTMLButtonElement>("[data-archive-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = (btn.dataset.archiveView as "grid" | "list" | "graph") || "grid";
        applyArchiveView(v);
      });
    });
    window.addEventListener("gushu:archive-view", ((e: CustomEvent<{ view: "grid" | "list" | "graph" }>) => {
      const v = e.detail?.view;
      if (v) {
        applyArchiveView(v);
        archive.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }) as EventListener);

    // 3) Live hover video previews on interactive archive cards (pointer-fine only)
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      archive.querySelectorAll<HTMLElement>(".archive-card").forEach((card) => {
        const vid = card.querySelector<HTMLVideoElement>("video[data-hover-video]");
        if (!vid) return;
        card.addEventListener("mouseenter", () => {
          if (document.documentElement.classList.contains("is-static-mode")) return;
          if (!vid.src && vid.dataset.hoverVideo) vid.src = vid.dataset.hoverVideo;
          vid.play().catch(() => {});
        });
        card.addEventListener("mouseleave", () => {
          vid.pause();
          vid.currentTime = 0;
        });
      });
    }
  }

  // 4) Global Lightbox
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
  };

  const openSingleLightbox = (entry: LbEntry) => open([entry], 0);

  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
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

  const collectVisible = (scope: ParentNode): HTMLElement[] =>
    Array.from(scope.querySelectorAll<HTMLElement>("[data-lightbox-item]")).filter((el) => !el.hidden);

  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("a")) return;
    const btn = target.closest<HTMLElement>(".archive-media-btn, [data-lb-trigger]");
    if (!btn) return;
    const itemEl = btn.closest<HTMLElement>("[data-lightbox-item]");
    if (!itemEl) return;
    const container =
      itemEl.closest<HTMLElement>("[data-archive-grid], [data-view-panel='list'], [data-project-gallery]") || document;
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
