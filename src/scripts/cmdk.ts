/**
 * Global Command Palette (Ctrl+K / Cmd+K) + Static Mode Controller.
 * Fuzzy searches all pages, 10 case studies, 11 720° panorama scenes, showreel clips,
 * and executes power-user actions (static mode, archive view switcher, copy email, PDF resume).
 */
export interface CmdItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  keywords: string;
  href?: string;
  action?: "copy-email" | "print-resume" | "toggle-static" | "view-grid" | "view-list" | "view-graph";
  badge?: string;
}

export function initCommandPalette() {
  const showToast = (feedback: string) => {
    const toast = document.querySelector<HTMLElement>("[data-global-toast]");
    if (!toast) return;
    toast.textContent = feedback;
    toast.classList.add("is-show");
    window.setTimeout(() => toast.classList.remove("is-show"), 2300);
  };

  // Global Static Mode toggle (persisted in localStorage, synced across Topbar & Cmd+K)
  const syncStaticUI = () => {
    const on = document.documentElement.classList.contains("is-static-mode");
    document.querySelectorAll<HTMLButtonElement>("[data-static-toggle]").forEach((btn) => {
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
      const lbl = btn.querySelector<HTMLElement>("[data-static-label]");
      if (lbl) {
        lbl.textContent = btn.classList.contains("mobile-static-row")
          ? on ? "关闭静态阅览模式" : "开启静态阅览模式"
          : on ? "静态中" : "静态";
      }
    });
  };

  const toggleStaticMode = () => {
    const next = !document.documentElement.classList.contains("is-static-mode");
    document.documentElement.classList.toggle("is-static-mode", next);
    try {
      localStorage.setItem("gushu:static-mode", next ? "1" : "0");
    } catch {
      /* ignore */
    }
    syncStaticUI();
    showToast(next ? "已开启静态阅览模式（动效已暂停）" : "已恢复动态交互模式");
  };

  syncStaticUI();
  document.querySelectorAll<HTMLButtonElement>("[data-static-toggle]").forEach((btn) => {
    btn.addEventListener("click", toggleStaticMode);
  });

  const modal = document.querySelector<HTMLElement>("[data-cmdk]");
  if (!modal) return;

  const items: CmdItem[] = JSON.parse(modal.dataset.items || "[]");
  const email = modal.dataset.email || "gushugushu91@gmail.com";

  const input = modal.querySelector<HTMLInputElement>("[data-cmdk-input]")!;
  const listEl = modal.querySelector<HTMLElement>("[data-cmdk-list]")!;
  const emptyEl = modal.querySelector<HTMLElement>("[data-cmdk-empty]")!;
  const closeEls = Array.from(modal.querySelectorAll<HTMLElement>("[data-cmdk-close]"));
  const triggers = Array.from(document.querySelectorAll<HTMLElement>("[data-cmdk-open]"));

  let filtered: CmdItem[] = items;
  let activeIdx = 0;

  const open = () => {
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    input.value = "";
    render("");
    window.setTimeout(() => input.focus(), 30);
  };

  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  const copyQuick = async (text: string, feedback: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
    showToast(feedback);
  };

  const switchArchiveView = (view: "grid" | "list" | "graph") => {
    if (document.querySelector("[data-archive]")) {
      window.dispatchEvent(new CustomEvent("gushu:archive-view", { detail: { view } }));
    } else {
      window.location.href = `/#archive`;
    }
  };

  const runItem = (item: CmdItem) => {
    close();
    if (item.action === "copy-email") {
      copyQuick(email, `已复制邮箱：${email} ✓`);
    } else if (item.action === "toggle-static") {
      toggleStaticMode();
    } else if (item.action === "view-grid") {
      switchArchiveView("grid");
    } else if (item.action === "view-list") {
      switchArchiveView("list");
    } else if (item.action === "view-graph") {
      switchArchiveView("graph");
    } else if (item.action === "print-resume") {
      if (window.location.pathname.startsWith("/resume")) window.print();
      else window.location.href = "/resume/?print=1";
    } else if (item.href) {
      if (item.href.startsWith("http")) window.open(item.href, "_blank", "noopener,noreferrer");
      else window.location.href = item.href;
    }
  };

  const render = (query: string) => {
    const q = query.trim().toLowerCase();
    filtered = q
      ? items.filter((it) => {
          const hay = `${it.title} ${it.subtitle} ${it.group} ${it.keywords}`.toLowerCase();
          return q.split(/\s+/).every((tok) => hay.includes(tok));
        })
      : items.slice(0, 15);

    activeIdx = 0;
    listEl.replaceChildren();
    emptyEl.hidden = filtered.length > 0;

    let lastGroup = "";
    filtered.forEach((it, idx) => {
      if (it.group !== lastGroup) {
        lastGroup = it.group;
        const g = document.createElement("div");
        g.className = "cmdk-group-label";
        g.textContent = lastGroup;
        listEl.appendChild(g);
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmdk-row" + (idx === activeIdx ? " is-active" : "");
      btn.dataset.idx = String(idx);
      btn.innerHTML = `<div class="cmdk-row-main"><span class="cmdk-row-title">${it.title}</span><span class="cmdk-row-sub">${it.subtitle}</span></div>${it.badge ? `<span class="cmdk-row-badge">${it.badge}</span>` : ""}`;
      btn.addEventListener("mouseenter", () => {
        activeIdx = idx;
        updateHighlight();
      });
      btn.addEventListener("click", () => runItem(it));
      listEl.appendChild(btn);
    });
  };

  const updateHighlight = () => {
    const rows = Array.from(listEl.querySelectorAll<HTMLButtonElement>(".cmdk-row"));
    rows.forEach((r, i) => {
      const on = i === activeIdx;
      r.classList.toggle("is-active", on);
      if (on) r.scrollIntoView({ block: "nearest" });
    });
  };

  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length) { activeIdx = (activeIdx + 1) % filtered.length; updateHighlight(); }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length) { activeIdx = (activeIdx - 1 + filtered.length) % filtered.length; updateHighlight(); }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[activeIdx]) runItem(filtered[activeIdx]);
    } else if (e.key === "Escape") {
      close();
    }
  });

  triggers.forEach((t) => t.addEventListener("click", open));
  closeEls.forEach((c) => c.addEventListener("click", close));
  window.addEventListener("gushu:open-cmdk", open);

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.classList.contains("is-open")) close();
      else open();
    } else if (e.key === "Escape" && modal.classList.contains("is-open")) {
      close();
    }
  });
}
