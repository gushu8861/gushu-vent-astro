/**
 * Interactive WebGL2 Real-Time GLSL Shader Playground (/lab)
 * 3 procedural graphics modes demonstrating real-time shader engineering:
 *   0 = Parameterized Silk Loom Weave (anisotropic satin + warp/weft + slub)
 *   1 = Ink & Astral Energy Flow (domain-warped FBM curl ribbons + starlight)
 *   2 = Architectural Volumetric Contours (3D wave heightfield + glowing topo grid)
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform int uMode;
uniform float uDensity;
uniform float uSpeed;
uniform float uWarp;
uniform float uGlow;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

vec3 modeSilk(vec2 p, vec2 m, float t) {
  float distM = length(p - m);
  vec2 ripple = normalize(p - m + 1e-4) * exp(-distM * 3.5) * 0.14 * uWarp * sin(distM * 18.0 - t * 3.5);
  vec2 q = p + ripple;

  // 8-fold kaleidoscopic silk medallion symmetry
  float r = length(q);
  float a = atan(q.y, q.x);
  float seg = 3.14159265 / 4.0;
  a = abs(mod(a, seg) - seg * 0.5);
  vec2 sym = vec2(cos(a), sin(a)) * r;

  float motif = sin(sym.x * (8.0 + uDensity * 14.0) - t * 0.8) * cos(sym.y * (8.0 + uDensity * 14.0) + t * 0.5);
  float ring = smoothstep(0.18, 0.0, abs(sin(r * (5.0 + uDensity * 7.0) - t * 0.6)));
  float flow = fbm(q * (2.5 + uWarp * 2.2) + vec2(t * 0.18, -t * 0.12));

  // Fine woven warp/weft + anisotropic silk sheen
  float freq = 60.0 + uDensity * 120.0;
  float warp = sin(q.x * freq + flow * 4.0);
  float weft = sin(q.y * freq - flow * 4.0);
  float weave = 0.5 + 0.5 * (warp * weft);
  float sheen = pow(clamp(0.5 + 0.5 * sin(q.x * 4.0 + q.y * 3.0 + flow * 5.0 + t * 0.6), 0.0, 1.0), 3.0);

  vec3 col = mix(uColA, uColB, smoothstep(-0.35, 0.55, motif * 0.6 + flow * 0.7));
  col = mix(col, uColC, clamp(ring * 0.55 + sheen * 0.45 * uGlow, 0.0, 1.0));
  col *= (0.76 + 0.34 * weave);
  col += uColC * exp(-distM * 4.5) * 0.25 * uGlow;
  return col;
}

vec3 modeInkAstral(vec2 p, vec2 m, float t) {
  vec2 q = p * (1.4 + uDensity * 1.6);
  float d = length(p - m);
  q += (p - m) * exp(-d * 3.2) * 0.5 * uWarp;

  vec2 w1 = vec2(fbm(q + vec2(0.0, t * 0.25)), fbm(q + vec2(5.2, -t * 0.2)));
  vec2 w2 = vec2(fbm(q + uWarp * 2.4 * w1 + vec2(1.7, 9.2) + t * 0.15), fbm(q + uWarp * 2.4 * w1 + vec2(8.3, 2.8) - t * 0.12));
  float f = fbm(q + uWarp * 2.2 * w2);

  // Luminous sword-slash energy filaments
  float filament = smoothstep(0.09, 0.0, abs(f - 0.52));
  float filament2 = smoothstep(0.06, 0.0, abs(length(w2) - 0.78));

  vec3 col = mix(uColA * 0.35, uColB, smoothstep(0.18, 0.85, f));
  col += uColC * (filament * 0.95 + filament2 * 0.65) * uGlow;

  // Fine starlight motes
  vec2 g = floor(p * (28.0 + uDensity * 24.0));
  vec2 fuv = fract(p * (28.0 + uDensity * 24.0)) - 0.5;
  float h = hash(g);
  float star = step(0.955, h) * smoothstep(0.24, 0.0, length(fuv)) * (0.5 + 0.5 * sin(t * 4.0 + h * 30.0));
  col += uColC * star * 1.4 * uGlow;
  return col;
}

vec3 modeContours(vec2 p, vec2 m, float t) {
  float d = length(p - m);
  vec2 q = p * (2.0 + uDensity * 2.6);
  float h = fbm(q + vec2(t * 0.16, t * 0.1)) * (0.8 + uWarp * 0.8);
  h += exp(-d * 3.8) * 0.55 * sin(d * 14.0 - t * 3.0);

  float lines = abs(fract(h * (8.0 + uDensity * 10.0)) - 0.5);
  float contour = smoothstep(0.075, 0.012, lines);
  float major = smoothstep(0.04, 0.008, abs(fract(h * (2.0 + uDensity * 2.5)) - 0.5));

  // Subtle architectural drafting grid
  vec2 gridUv = abs(fract(p * 10.0) - 0.5);
  float grid = smoothstep(0.495, 0.48, max(gridUv.x, gridUv.y)) * 0.08;

  vec3 col = mix(uColA * 0.25, uColB * 0.72, clamp(h, 0.0, 1.0));
  col += uColB * contour * 0.55 * uGlow;
  col += uColC * major * 1.15 * uGlow;
  col += vec3(1.0) * grid;
  col += uColC * exp(-d * 5.0) * 0.35 * uGlow;
  return col;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 2.0;
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 2.0;
  float t = uTime * uSpeed;

  vec3 col;
  if (uMode == 0) col = modeSilk(p, m, t);
  else if (uMode == 1) col = modeInkAstral(p, m, t);
  else col = modeContours(p, m, t);

  // Subtle cinematic vignette
  float vig = 1.0 - dot(vUv - 0.5, vUv - 0.5) * 0.55;
  col *= clamp(vig, 0.35, 1.0);
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const PALETTES: Record<string, [number[], number[], number[]]> = {
  jade: [
    [0.055, 0.059, 0.051],
    [0.24, 0.42, 0.33],
    [0.79, 0.64, 0.42],
  ],
  astral: [
    [0.04, 0.05, 0.1],
    [0.14, 0.52, 0.76],
    [0.95, 0.76, 0.34],
  ],
  vermilion: [
    [0.09, 0.04, 0.05],
    [0.68, 0.2, 0.16],
    [0.97, 0.82, 0.52],
  ],
  obsidian: [
    [0.05, 0.05, 0.06],
    [0.24, 0.27, 0.34],
    [0.32, 0.85, 0.65],
  ],
};

export function initShaderLab() {
  const root = document.querySelector<HTMLElement>("[data-shader-lab]");
  if (!root) return;

  const canvas = root.querySelector<HTMLCanvasElement>("[data-lab-canvas]")!;
  const fpsEl = root.querySelector<HTMLElement>("[data-lab-fps]");
  const resEl = root.querySelector<HTMLElement>("[data-lab-res]");
  const toastEl = root.querySelector<HTMLElement>("[data-lab-toast]");

  const modeBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-lab-mode]"));
  const palBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-lab-palette]"));
  const inDensity = root.querySelector<HTMLInputElement>("[data-lab-density]")!;
  const inSpeed = root.querySelector<HTMLInputElement>("[data-lab-speed]")!;
  const inWarp = root.querySelector<HTMLInputElement>("[data-lab-warp]")!;
  const inGlow = root.querySelector<HTMLInputElement>("[data-lab-glow]")!;
  const btnPause = root.querySelector<HTMLButtonElement>("[data-lab-pause]");
  const btnReset = root.querySelector<HTMLButtonElement>("[data-lab-reset]");
  const btnExport = root.querySelector<HTMLButtonElement>("[data-lab-export]");

  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) {
    root.classList.add("is-nogl");
    return;
  }

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    root.classList.add("is-nogl");
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uni = {
    uRes: gl.getUniformLocation(prog, "uRes"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uMouse: gl.getUniformLocation(prog, "uMouse"),
    uMode: gl.getUniformLocation(prog, "uMode"),
    uDensity: gl.getUniformLocation(prog, "uDensity"),
    uSpeed: gl.getUniformLocation(prog, "uSpeed"),
    uWarp: gl.getUniformLocation(prog, "uWarp"),
    uGlow: gl.getUniformLocation(prog, "uGlow"),
    uColA: gl.getUniformLocation(prog, "uColA"),
    uColB: gl.getUniformLocation(prog, "uColB"),
    uColC: gl.getUniformLocation(prog, "uColC"),
  };

  let mode = 0;
  let paletteKey = "jade";
  let paused = false;
  let pendingExport = false;
  let simTime = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let smoothMx = 0.5;
  let smoothMy = 0.5;

  let canvasRect = { left: 0, top: 0, width: 1, height: 1 };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvasRect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      if (resEl) resEl.textContent = `${w} × ${h} px`;
    }
  };
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", () => {
    const r = canvas.getBoundingClientRect();
    canvasRect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
  }, { passive: true });

  canvas.addEventListener("pointermove", (e) => {
    mouseX = (e.clientX - canvasRect.left) / canvasRect.width;
    mouseY = 1.0 - (e.clientY - canvasRect.top) / canvasRect.height;
  }, { passive: true });

  let valDensity = Number(inDensity.value);
  let valSpeed = Number(inSpeed.value);
  let valWarp = Number(inWarp.value);
  let valGlow = Number(inGlow.value);

  const syncOutputs = () => {
    valDensity = Number(inDensity.value);
    valSpeed = Number(inSpeed.value);
    valWarp = Number(inWarp.value);
    valGlow = Number(inGlow.value);
    const map: Array<[number, string]> = [
      [valDensity, "[data-lab-density-val]"],
      [valSpeed, "[data-lab-speed-val]"],
      [valWarp, "[data-lab-warp-val]"],
      [valGlow, "[data-lab-glow-val]"],
    ];
    map.forEach(([val, sel]) => {
      const el = root.querySelector<HTMLElement>(sel);
      if (el) el.textContent = val.toFixed(2);
    });
  };
  [inDensity, inSpeed, inWarp, inGlow].forEach((inp) => inp.addEventListener("input", syncOutputs));
  syncOutputs();

  modeBtns.forEach((b) => {
    b.addEventListener("click", () => {
      mode = Number(b.dataset.labMode) || 0;
      modeBtns.forEach((x) => {
        const on = x === b;
        x.classList.toggle("is-active", on);
        x.setAttribute("aria-pressed", String(on));
      });
    });
  });

  palBtns.forEach((b) => {
    b.addEventListener("click", () => {
      paletteKey = b.dataset.labPalette || "jade";
      palBtns.forEach((x) => x.classList.toggle("is-active", x === b));
    });
  });

  btnPause?.addEventListener("click", () => {
    paused = !paused;
    btnPause.classList.toggle("is-active", paused);
    btnPause.textContent = paused ? "继续演化" : "暂停画面";
  });

  btnReset?.addEventListener("click", () => {
    inDensity.value = "0.52";
    inSpeed.value = "0.75";
    inWarp.value = "0.65";
    inGlow.value = "1.05";
    syncOutputs();
  });

  btnExport?.addEventListener("click", () => {
    pendingExport = true;
    if (toastEl) {
      toastEl.textContent = "已导出高清 PNG 壁纸 ✓";
      toastEl.classList.add("is-show");
      window.setTimeout(() => toastEl.classList.remove("is-show"), 2200);
    }
  });

  let lastT = performance.now();
  let frameCount = 0;
  let fpsStamp = lastT;

  const MIN_FRAME_MS = 1000 / 122;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (now - lastT < MIN_FRAME_MS) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (!paused) simTime += dt;

    // Frame-rate independent smoothing (silky 240fps!)
    const mk = 1 - Math.exp(-5.0 * dt);
    smoothMx += (mouseX - smoothMx) * mk;
    smoothMy += (mouseY - smoothMy) * mk;

    const [cA, cB, cC] = PALETTES[paletteKey] || PALETTES.jade;
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniform1f(uni.uTime, simTime);
    gl.uniform2f(uni.uMouse, smoothMx, smoothMy);
    gl.uniform1i(uni.uMode, mode);
    gl.uniform1f(uni.uDensity, valDensity);
    gl.uniform1f(uni.uSpeed, valSpeed);
    gl.uniform1f(uni.uWarp, valWarp);
    gl.uniform1f(uni.uGlow, valGlow);
    gl.uniform3f(uni.uColA, cA[0], cA[1], cA[2]);
    gl.uniform3f(uni.uColB, cB[0], cB[1], cB[2]);
    gl.uniform3f(uni.uColC, cC[0], cC[1], cC[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (pendingExport) {
      pendingExport = false;
      try {
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `gushu-webgl2-shader-m${mode}.png`;
        a.click();
      } catch {
        /* ignore */
      }
    }

    frameCount++;
    if (now - fpsStamp >= 500) {
      if (fpsEl) fpsEl.textContent = `${Math.round((frameCount * 1000) / (now - fpsStamp))} FPS`;
      frameCount = 0;
      fpsStamp = now;
    }
  };
  requestAnimationFrame(loop);
}
