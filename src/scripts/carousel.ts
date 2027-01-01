import { reducedMotion } from "./lib";

/**
 * Editorial True-Color Hero Showcase (V12)
 * - 100% crisp, true-color, zero-distortion, zero-tint presentation at rest.
 * - Brief 280ms optical RGB dispersion + soft wave crossfade triggers ONLY
 *   while switching between featured slides — never as a resting filter!
 * - Zero pinned scroll trap: visitors see identity + best work within 1 second.
 */
interface SlideData {
  src: string;
  alt: string;
  category: string;
  title: string;
  year: string;
  link: string;
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uAspectA;
uniform float uAspectB;
uniform float uBoxA;
uniform float uFlipA;
uniform float uFlipB;
uniform float uProg;
uniform float uDir;

vec2 coverUv(vec2 uv, float ia, float ba) {
  vec2 s = ia > ba ? vec2(ba / ia, 1.0) : vec2(1.0, ia / ba);
  return (uv - 0.5) * s + 0.5;
}

vec3 sampleImg(sampler2D t, vec2 uv, float flip) {
  return texture2D(t, vec2(uv.x, mix(uv.y, 1.0 - uv.y, flip))).rgb;
}

void main() {
  // Smooth bell-curve transition impulse: strictly 0.0 at rest (uProg = 0 or 1)!
  float p = clamp(uProg, 0.0, 1.0);
  float pulse = sin(p * 3.14159265);
  float chroma = pulse * 0.011;
  float drift = pulse * 0.018 * uDir;

  vec2 uvA = coverUv(vUv + vec2(drift * p, sin(vUv.y * 6.0) * 0.006 * pulse), uAspectA, uBoxA);
  vec2 uvB = coverUv(vUv - vec2(drift * (1.0 - p), sin(vUv.y * 6.0) * 0.006 * pulse), uAspectB, uBoxA);

  vec3 colA;
  vec3 colB;
  if (chroma < 0.0001) {
    colA = sampleImg(uTexA, uvA, uFlipA);
    colB = sampleImg(uTexB, uvB, uFlipB);
  } else {
    vec2 shift = vec2(chroma * uDir, chroma * 0.25);
    colA = vec3(
      sampleImg(uTexA, uvA + shift, uFlipA).r,
      sampleImg(uTexA, uvA, uFlipA).g,
      sampleImg(uTexA, uvA - shift, uFlipA).b
    );
    colB = vec3(
      sampleImg(uTexB, uvB + shift, uFlipB).r,
      sampleImg(uTexB, uvB, uFlipB).g,
      sampleImg(uTexB, uvB - shift, uFlipB).b
    );
  }

  float mixP = smoothstep(0.0, 1.0, p);
  gl_FragColor = vec4(mix(colA, colB, mixP), 1.0);
}
`;

export function initCarousel(stage: HTMLElement) {
  const slides: SlideData[] = JSON.parse(stage.dataset.slides || "[]");
  if (!slides.length) return;

  const canvas = stage.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
  const fallbackImg = stage.querySelector<HTMLImageElement>("[data-hero-fallback]");
  const linkEl = stage.querySelector<HTMLAnchorElement>("[data-hero-link]");
  const catEl = stage.querySelector<HTMLElement>("[data-hero-cat]");
  const titleEl = stage.querySelector<HTMLElement>("[data-hero-title]");
  const counterEl = stage.querySelector<HTMLElement>("[data-hero-counter]");
  const btnPrev = stage.querySelector<HTMLButtonElement>("[data-hero-prev]");
  const btnNext = stage.querySelector<HTMLButtonElement>("[data-hero-next]");
  const heroRoot = stage.closest("#hero") || document;
  const tabBtns = Array.from(heroRoot.querySelectorAll<HTMLButtonElement>("[data-hero-goto]"));

  let current = 0;
  let prevIdx = 0;
  let transStart = 0;
  let transDir = 1;
  let animating = false;
  const TRANS_MS = 280;

  const syncDom = (idx: number) => {
    const s = slides[idx];
    if (!s) return;
    if (linkEl) linkEl.href = s.link;
    if (catEl) catEl.textContent = s.category;
    if (titleEl) titleEl.textContent = s.title;
    if (counterEl) {
      counterEl.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    }
    tabBtns.forEach((b, k) => {
      const on = k === idx;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
  };

  // Optional WebGL2/WebGL1 transition canvas (clean fallback to instant <img> swap if absent or static mode)
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  type TexEntry = { tex: WebGLTexture; aspect: number; flip: number };
  const texs: Array<TexEntry | null> = new Array(slides.length).fill(null);

  const initGL = () => {
    if (!canvas) return false;
    try {
      gl = (canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" }) ||
        canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl) return false;

    const compile = (type: number, src: string) => {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      return s;
    };
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    return true;
  };

  const hasGL = initGL();
  const u = (name: string) => (gl && prog ? gl.getUniformLocation(prog, name) : null);
  const uni = hasGL
    ? {
        uTexA: u("uTexA"),
        uTexB: u("uTexB"),
        uAspectA: u("uAspectA"),
        uAspectB: u("uAspectB"),
        uBoxA: u("uBoxA"),
        uFlipA: u("uFlipA"),
        uFlipB: u("uFlipB"),
        uProg: u("uProg"),
        uDir: u("uDir"),
      }
    : null;

  let boxAspect = 16 / 10;
  const resize = () => {
    if (!gl || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    boxAspect = w / h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (texs[current]) drawFrame(1);
  };

  const drawFrame = (progress: number) => {
    if (!gl || !uni) return;
    const tB = texs[current];
    const tA = texs[prevIdx] || tB;
    if (!tB || !tA) return;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tA.tex);
    gl.uniform1i(uni.uTexA, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tB.tex);
    gl.uniform1i(uni.uTexB, 1);

    gl.uniform1f(uni.uAspectA, tA.aspect);
    gl.uniform1f(uni.uAspectB, tB.aspect);
    gl.uniform1f(uni.uBoxA, boxAspect);
    gl.uniform1f(uni.uFlipA, tA.flip);
    gl.uniform1f(uni.uFlipB, tB.flip);
    gl.uniform1f(uni.uProg, progress);
    gl.uniform1f(uni.uDir, transDir);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const uploadTex = (idx: number, source: TexImageSource, w: number, h: number, flip: number) => {
    if (!gl) return;
    try {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !flip);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      texs[idx] = { tex, aspect: w / (h || 1) || 1.5, flip };
      if (idx === current) drawFrame(1);
    } catch {
      /* ignore */
    }
  };

  const loadSlideTex = (idx: number) => {
    if (!hasGL || texs[idx]) return;
    const src = slides[idx]?.src;
    if (!src) return;
    const fallbackLoad = () => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => uploadTex(idx, im, im.naturalWidth, im.naturalHeight, 0);
      im.src = src;
    };
    if (typeof createImageBitmap !== "function" || typeof fetch !== "function") {
      fallbackLoad();
      return;
    }
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => createImageBitmap(b))
      .then((bmp) => {
        uploadTex(idx, bmp, bmp.width, bmp.height, 1);
        bmp.close?.();
      })
      .catch(fallbackLoad);
  };

  if (hasGL) {
    resize();
    if (typeof ResizeObserver !== "undefined" && canvas) new ResizeObserver(resize).observe(canvas);
    window.addEventListener("resize", resize, { passive: true });
    loadSlideTex(0);
    // Lazily pre-warm remaining slides one by one during idle
    const rest = () => {
      const q = slides.map((_, i) => i).slice(1);
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
      const pump = () => {
        const next = q.shift();
        if (next === undefined) return;
        loadSlideTex(next);
        if (q.length) {
          if (ric) ric(pump, { timeout: 300 });
          else window.setTimeout(pump, 160);
        }
      };
      window.setTimeout(pump, 320);
    };
    if (document.readyState === "complete") rest();
    else window.addEventListener("load", rest, { once: true });
  }

  const runTransition = (now: number) => {
    const p = Math.min(1, (now - transStart) / TRANS_MS);
    drawFrame(p);
    if (p < 1) {
      requestAnimationFrame(runTransition);
    } else {
      animating = false;
      // Hide canvas after transition settles so native browser <img> stays razor-sharp at native DPR!
      if (canvas) canvas.classList.remove("is-transitioning");
    }
  };

  const goTo = (nextIdx: number) => {
    const target = (nextIdx + slides.length) % slides.length;
    if (target === current) return;
    transDir = target > current || (current === slides.length - 1 && target === 0) ? 1 : -1;
    prevIdx = current;
    current = target;
    syncDom(current);

    if (fallbackImg) {
      fallbackImg.src = slides[current].src;
      fallbackImg.alt = slides[current].alt;
    }

    const isStatic = reducedMotion() || document.documentElement.classList.contains("is-static-mode");
    if (!isStatic && hasGL && canvas && texs[prevIdx] && texs[current]) {
      canvas.classList.add("is-transitioning");
      transStart = performance.now();
      if (!animating) {
        animating = true;
        requestAnimationFrame(runTransition);
      }
    } else {
      loadSlideTex(current);
    }
  };

  tabBtns.forEach((b) => {
    b.addEventListener("click", () => {
      const idx = Number(b.dataset.heroGoto);
      if (!Number.isNaN(idx)) goTo(idx);
    });
  });
  btnPrev?.addEventListener("click", () => goTo(current - 1));
  btnNext?.addEventListener("click", () => goTo(current + 1));

  // Gentle auto-advance every 6.5s when hovered out & not in static mode
  let hovering = false;
  stage.addEventListener("pointerenter", () => (hovering = true));
  stage.addEventListener("pointerleave", () => (hovering = false));
  const timer = window.setInterval(() => {
    if (hovering || document.hidden) return;
    if (reducedMotion() || document.documentElement.classList.contains("is-static-mode")) return;
    goTo(current + 1);
  }, 6500);
  void timer;
}
