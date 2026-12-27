// Behaviour for Contact.astro & Footer copy-email buttons.
// No backend required: opens pre-filled mailto: and copies inquiry summary as fallback.
const LABEL = {
  idle: "通过邮件联系",
  loading: "正在准备邮件…",
  success: "已唤起邮件 / 复制内容",
  error: "请检查邮箱格式",
} as const;

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    return true;
  } catch {
    return false;
  }
}

// One-click copy email buttons
document.querySelectorAll<HTMLButtonElement>("[data-copy-email]").forEach((btn) => {
  const email = btn.dataset.copyEmail || "";
  const label = btn.querySelector<HTMLElement>("[data-copy-label]") || btn;
  const orig = label.textContent || "";
  let timer = 0;
  btn.addEventListener("click", async () => {
    const ok = await copyText(email);
    label.textContent = ok ? "已复制邮箱 ✓" : email;
    btn.classList.add("is-copied");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      label.textContent = orig;
      btn.classList.remove("is-copied");
    }, 2200);
  });
});

document.querySelectorAll<HTMLFormElement>("[data-contact-form]").forEach((form) => {
  const btn = form.querySelector<HTMLButtonElement>(".submit")!;
  const label = btn.querySelector<HTMLElement>("[data-label]")!;
  const hint = form.querySelector<HTMLElement>("[data-form-hint]");
  const targetEmail = form.dataset.email || "gushugushu91@gmail.com";
  let state: keyof typeof LABEL = "idle";

  const idleClass = () => (form.checkValidity() ? "submit" : "submit is-disabled");
  const set = (s: keyof typeof LABEL) => {
    state = s;
    btn.className = s === "idle" ? idleClass() : `submit is-${s}`;
    btn.disabled = s === "loading";
    label.textContent = LABEL[s];
  };

  form.addEventListener("input", () => {
    if (state !== "idle") set("idle");
    else btn.className = idleClass();
  });
  btn.className = idleClass();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      set("error");
      return;
    }
    const fd = new FormData(form);
    const name = String(fd.get("name") || "访客").trim();
    const fromEmail = String(fd.get("email") || "").trim();
    const msg = String(fd.get("message") || "").trim();
    const subject = `【作品集合作咨询】来自 ${name}`;
    const body = `称呼：${name}\n联系邮箱：${fromEmail}\n\n项目/合作说明：\n${msg || "（期待进一步沟通）"}`;

    set("loading");
    await copyText(`收件人：${targetEmail}\n主题：${subject}\n\n${body}`);
    const mailto = `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;

    window.setTimeout(() => {
      set("success");
      if (hint) {
        hint.textContent = `已尝试打开本机邮件客户端，同时已将留言与邮箱（${targetEmail}）复制到剪贴板，可直接粘贴发送。`;
      }
    }, 350);
  });
});

export {};
