import type { PanoramaHotspot, PanoramaScene } from "../data/panoramas";
import { clamp } from "./lib";

/**
 * 720yun-Pro WebGL Equirectangular 360°/720° Panorama Viewer.
 * Features:
 * - Zero-pinch fragment shader ray projection with smooth Rectilinear / Fisheye / Little Planet transitions
 * - Real-time Exposure & FOV monitor controls (uExposure uniform)
 * - Auto-Tour mode (auto-rotates and seamlessly glides across venue scenes)
 * - Instant PNG Snapshot capture directly from the WebGL render frame
 * - Deep-Link Share (?scene=&yaw=&pitch=&fov=) for exact viewpoint bookmarking
 * - Dynamic FOV Radar Cone inside the live compass HUD
 * - Progressive preview -> 4K WebP swap via createImageBitmap
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vNdc;
void main() {
  vNdc = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vNdc;

uniform sampler2D uTex;
uniform float uAspect;
uniform float uYaw;
uniform float uPitch;
uniform float uFov;
uniform float uPlanet;
uniform float uFisheye;
uniform float uFade;
uniform float uExposure;

const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;

vec3 dirRectilinear(vec2 ndc, float aspect, float yaw, float pitch, float fov) {
  float halfTan = tan(fov * 0.5);
  vec2 p = vec2(ndc.x * aspect * halfTan, ndc.y * halfTan);
  float cp = cos(pitch);
  float sp = sin(pitch);
  float cy = cos(yaw);
  float sy = sin(yaw);
  vec3 F = vec3(sy * cp, sp, cy * cp);
  vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), F));
  vec3 U = cross(F, R);
  return normalize(F + p.x * R + p.y * U);
}

vec3 dirFisheye(vec2 ndc, float aspect, float yaw, float pitch, float fov) {
  float scale = fov * 0.72;
  vec2 p = vec2(ndc.x * aspect, ndc.y) * scale;
  float r = length(p);
  float theta = min(r, PI * 0.62);
  vec2 d2 = r > 1e-5 ? (p / r) * sin(theta) : vec2(0.0);
  float cz = cos(theta);
  float cp = cos(pitch);
  float sp = sin(pitch);
  float cy = cos(yaw);
  float sy = sin(yaw);
  vec3 F = vec3(sy * cp, sp, cy * cp);
  vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), F));
  vec3 U = cross(F, R);
  return normalize(F * cz + R * d2.x + U * d2.y);
}

vec3 dirLittlePlanet(vec2 ndc, float aspect, float yaw, float fov) {
  float zoom = clamp(fov / 1.35, 0.55, 1.85);
  vec2 q = vec2(ndc.x * aspect, ndc.y) * (1.28 * zoom);
  float d2 = dot(q, q);
  float sx = (2.0 * q.x) / (1.0 + d2);
  float sz = (2.0 * q.y) / (1.0 + d2);
  float sy = (d2 - 1.0) / (1.0 + d2);
  float cy = cos(-yaw);
  float syw = sin(-yaw);
  vec3 dir = vec3(sx * cy - sz * syw, sy, sx * syw + sz * cy);
  return normalize(dir);
}

void main() {
  vec3 dRect = dirRectilinear(vNdc, uAspect, uYaw, uPitch, uFov);
  vec3 dBase = dRect;
  if (uFisheye > 0.001) {
    vec3 dFish = dirFisheye(vNdc, uAspect, uYaw, uPitch, uFov);
    dBase = normalize(mix(dRect, dFish, uFisheye));
  }
  vec3 dir = dBase;
  if (uPlanet > 0.001) {
    vec3 dPlan = dirLittlePlanet(vNdc, uAspect, uYaw, uFov);
    dir = normalize(mix(dBase, dPlan, smoothstep(0.0, 1.0, uPlanet)));
  }
  float lon = atan(dir.x, dir.z);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  vec2 uv = vec2(0.5 + lon / TWO_PI, 0.5 - lat / PI);
  vec3 col = clamp(texture2D(uTex, uv).rgb * uExposure, 0.0, 1.0) * uFade;
  gl_FragColor = vec4(col, 1.0);
}
`;

const DEG = Math.PI / 180;

export function initPanoramaViewer(root: HTMLElement) {
  const scenes: PanoramaScene[] = JSON.parse(root.dataset.scenes || "[]");
  if (!scenes.length) return;

  const stage = root.querySelector<HTMLElement>("[data-pano-stage]")!;
  const canvas = root.querySelector<HTMLCanvasElement>("[data-pano-canvas]")!;
  const hotspotLayer = root.querySelector<HTMLElement>("[data-pano-hotspots]")!;
  const titleEl = root.querySelector<HTMLElement>("[data-pano-title]");
  const subEl = root.querySelector<HTMLElement>("[data-pano-subtitle]");
  const specEl = root.querySelector<HTMLElement>("[data-pano-spec]");
  const qualityEl = root.querySelector<HTMLElement>("[data-pano-quality]");
  const compassNeedle = root.querySelector<HTMLElement>("[data-pano-compass-needle]");
  const compassCone = root.querySelector<SVGPathElement>("[data-pano-radar-cone]");
  const compassDeg = root.querySelector<HTMLElement>("[data-pano-compass-deg]");
  const hintEl = root.querySelector<HTMLElement>("[data-pano-hint]");
  const toastEl = root.querySelector<HTMLElement>("[data-pano-toast]");
  const popover = root.querySelector<HTMLElement>("[data-pano-popover]");
  const popTitle = root.querySelector<HTMLElement>("[data-pano-pop-title]");
  const popBody = root.querySelector<HTMLElement>("[data-pano-pop-body]");
  const popClose = root.querySelector<HTMLButtonElement>("[data-pano-pop-close]");
  const dockEl = root.querySelector<HTMLElement>("[data-pano-dock]");
  const tunePanel = root.querySelector<HTMLElement>("[data-pano-tune-panel]");
  const expInput = root.querySelector<HTMLInputElement>("[data-pano-exposure]");
  const expValEl = root.querySelector<HTMLElement>("[data-pano-exposure-val]");
  const fovInput = root.querySelector<HTMLInputElement>("[data-pano-fov]");
  const fovValEl = root.querySelector<HTMLElement>("[data-pano-fov-val]");

  const btnAuto = root.querySelector<HTMLButtonElement>("[data-pano-auto]");
  const btnTour = root.querySelector<HTMLButtonElement>("[data-pano-tour]");
  const btnPlanet = root.querySelector<HTMLButtonElement>("[data-pano-planet]");
  const btnFisheye = root.querySelector<HTMLButtonElement>("[data-pano-fisheye]");
  const btnTune = root.querySelector<HTMLButtonElement>("[data-pano-tune]");
  const btnSnap = root.querySelector<HTMLButtonElement>("[data-pano-snapshot]");
  const btnShare = root.querySelector<HTMLButtonElement>("[data-pano-share]");
  const btnZoomIn = root.querySelector<HTMLButtonElement>("[data-pano-zoom-in]");
  const btnZoomOut = root.querySelector<HTMLButtonElement>("[data-pano-zoom-out]");
  const btnReset = root.querySelector<HTMLButtonElement>("[data-pano-reset]");
  const btnHotspots = root.querySelector<HTMLButtonElement>("[data-pano-toggle-hotspots]");
  const btnGyro = root.querySelector<HTMLButtonElement>("[data-pano-gyro]");
  const btnClean = root.querySelector<HTMLButtonElement>("[data-pano-clean]");
  const btnFull = root.querySelector<HTMLButtonElement>("[data-pano-fullscreen]");
  const btnDockToggle = root.querySelector<HTMLButtonElement>("[data-pano-dock-toggle]");
  const btnEngage = root.querySelector<HTMLButtonElement>("[data-pano-engage]");
  const isEmbedded = stage.dataset.panoEmbedded === "true";
  let engaged = !isEmbedded;
  const engageViewer = () => {
    if (engaged) return;
    engaged = true;
    root.classList.add("is-engaged");
    if (btnEngage) btnEngage.setAttribute("aria-hidden", "true");
  };
  btnEngage?.addEventListener("click", () => {
    engageViewer();
    markInteracted();
    showToast("已激活 720° 交互：拖拽环视，按住 Ctrl / ⌘ + 滚轮缩放");
  });

  const venueBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-pano-venue]"));
  const sceneBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-pano-scene]"));

  let toastTimer = 0;
  const showToast = (msg: string) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-show"), 2400);
  };

  // Parse deep-link URL params (?scene=&yaw=&pitch=&fov=)
  let initialId = root.dataset.initialScene || scenes[0].id;
  let urlYaw: number | undefined;
  let urlPitch: number | undefined;
  let urlFov: number | undefined;
  if (root.dataset.readUrl === "true") {
    const sp = new URLSearchParams(window.location.search);
    const qScene = sp.get("scene");
    if (qScene && scenes.some((s) => s.id === qScene)) initialId = qScene;
    const qy = Number(sp.get("yaw"));
    const qp = Number(sp.get("pitch"));
    const qf = Number(sp.get("fov"));
    if (sp.has("yaw") && !Number.isNaN(qy)) urlYaw = qy;
    if (sp.has("pitch") && !Number.isNaN(qp)) urlPitch = clamp(qp, -80, 80);
    if (sp.has("fov") && !Number.isNaN(qf)) urlFov = clamp(qf, 36, 108);
  }

  let currentScene = scenes.find((s) => s.id === initialId) || scenes[0];

  // Camera state
  let yaw = urlYaw ?? currentScene.initialYaw;
  let pitch = urlPitch ?? currentScene.initialPitch;
  let fov = urlFov ?? currentScene.initialFov;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetFov = fov;
  let exposure = 1.0;

  // View modes
  let autoRotate = root.dataset.autoRotate !== "false";
  let autoTour = false;
  let tourTimer = 0;
  let planetMode = root.dataset.startPlanet === "true";
  let fisheyeMode = false;
  let planetAnim = planetMode ? 1 : 0;
  let fisheyeAnim = 0;
  let hotspotsVisible = true;
  let tuneOpen = false;
  let cleanUi = false;
  let gyroEnabled = false;
  let pendingSnapshot = false;
  let fade = 0;
  let targetFade = 1;
  let interacted = false;
  let inView = true;
  let glReady = false;

  // WebGL setup
  let gl: WebGLRenderingContext | null = null;
  let tex: WebGLTexture | null = null;
  let uni: Record<string, WebGLUniformLocation | null> = {};
  const texCache = new Map<string, { w: number; h: number; img: HTMLImageElement | ImageBitmap }>();

  const setupGL = () => {
    try {
      gl = (canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" }) ||
        canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl) {
      root.classList.add("pano-nogl");
      return false;
    }
    const compile = (type: number, src: string) => {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      root.classList.add("pano-nogl");
      return false;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    uni = {
      uTex: gl.getUniformLocation(prog, "uTex"),
      uAspect: gl.getUniformLocation(prog, "uAspect"),
      uYaw: gl.getUniformLocation(prog, "uYaw"),
      uPitch: gl.getUniformLocation(prog, "uPitch"),
      uFov: gl.getUniformLocation(prog, "uFov"),
      uPlanet: gl.getUniformLocation(prog, "uPlanet"),
      uFisheye: gl.getUniformLocation(prog, "uFisheye"),
      uFade: gl.getUniformLocation(prog, "uFade"),
      uExposure: gl.getUniformLocation(prog, "uExposure"),
    };

    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([18, 18, 22, 255]));
    glReady = true;
    return true;
  };

  let viewW = 1;
  let viewH = 1;
  const resize = () => {
    const rect = stage.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width));
    viewH = Math.max(1, Math.round(rect.height));
    // Cap full-width 720° canvas DPR at 1.5 for silky 120fps with zero GPU bottleneck!
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const uploadTexture = (source: TexImageSource) => {
    if (!gl || !tex) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };

  const loadImgEl = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        texCache.set(url, { w: img.naturalWidth, h: img.naturalHeight, img });
        resolve(img);
      };
      img.onerror = reject;
      img.src = url;
    });

  const fetchBitmap = (url: string): Promise<HTMLImageElement | ImageBitmap> => {
    const cached = texCache.get(url);
    if (cached) return Promise.resolve(cached.img);
    if (typeof createImageBitmap === "function" && typeof fetch === "function") {
      return fetch(url)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("HTTP " + r.status))))
        .then((b) => createImageBitmap(b))
        .then((bmp) => {
          texCache.set(url, { w: bmp.width, h: bmp.height, img: bmp });
          return bmp;
        })
        .catch(() => loadImgEl(url));
    }
    return loadImgEl(url);
  };

  type HotspotRef = { hs: PanoramaHotspot; el: HTMLButtonElement };
  let activeHotspots: HotspotRef[] = [];

  const closePopover = () => {
    popover?.classList.remove("is-open");
    popover?.setAttribute("aria-hidden", "true");
  };

  const openPopover = (hs: PanoramaHotspot) => {
    if (!popover || !popTitle || !popBody) return;
    popTitle.textContent = hs.label;
    popBody.textContent = hs.detail || "";
    popover.classList.add("is-open");
    popover.setAttribute("aria-hidden", "false");
  };

  popClose?.addEventListener("click", closePopover);

  const rebuildHotspots = (scene: PanoramaScene) => {
    hotspotLayer.replaceChildren();
    activeHotspots = [];
    closePopover();
    for (const hs of scene.hotspots) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `pano-hs pano-hs--${hs.type}`;
      b.setAttribute("aria-label", hs.label);
      b.innerHTML =
        hs.type === "scene"
          ? `<span class="pano-hs-pulse"></span><span class="pano-hs-dot"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg></span><span class="pano-hs-label">${hs.label}</span>`
          : `<span class="pano-hs-pulse"></span><span class="pano-hs-dot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/></svg></span><span class="pano-hs-label">${hs.label}</span>`;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        markInteracted();
        if (hs.type === "scene" && hs.targetSceneId) {
          walkToScene(hs.targetSceneId, hs.yaw, hs.pitch, hs.targetYaw, hs.targetPitch);
        } else {
          targetYaw = hs.yaw;
          targetPitch = clamp(hs.pitch, -65, 65);
          openPopover(hs);
        }
      });
      hotspotLayer.appendChild(b);
      activeHotspots.push({ hs, el: b });
    }
  };

  let loadToken = 0;
  const loadScene = (sceneId: string, overrideYaw?: number, overridePitch?: number, overrideFov?: number) => {
    const next = scenes.find((s) => s.id === sceneId);
    if (!next) return;
    currentScene = next;
    const token = ++loadToken;

    if (titleEl) titleEl.textContent = next.title;
    if (subEl) subEl.textContent = next.subtitle;
    if (specEl) specEl.textContent = next.sourceSpec;
    if (qualityEl) {
      qualityEl.textContent = "加载 4K 纹理…";
      qualityEl.classList.remove("is-hd");
    }

    venueBtns.forEach((b) => {
      const active = b.dataset.panoVenue === next.venueId;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    sceneBtns.forEach((b) => {
      const active = b.dataset.panoScene === next.id;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-current", active ? "true" : "false");
    });

    if (root.dataset.readUrl === "true" && window.history?.replaceState) {
      const u = new URL(window.location.href);
      u.searchParams.set("scene", next.id);
      u.searchParams.delete("yaw");
      u.searchParams.delete("pitch");
      u.searchParams.delete("fov");
      window.history.replaceState(null, "", u.toString());
    }

    targetYaw = overrideYaw ?? next.initialYaw;
    targetPitch = overridePitch ?? next.initialPitch;
    targetFov = overrideFov ?? next.initialFov;
    yaw = targetYaw;
    pitch = targetPitch;
    fov = targetFov;
    if (fovInput) fovInput.value = String(Math.round(targetFov));
    if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;

    rebuildHotspots(next);

    const fbImg = root.querySelector<HTMLImageElement>("[data-pano-fallback]");
    if (fbImg) fbImg.src = next.preview;

    const highCached = texCache.get(next.highRes);
    if (highCached) {
      uploadTexture(highCached.img);
      targetFade = 1;
      if (qualityEl) {
        qualityEl.textContent = "4K 高清全景";
        qualityEl.classList.add("is-hd");
      }
      return;
    }

    fetchBitmap(next.preview)
      .then((bmp) => {
        if (token !== loadToken) return;
        uploadTexture(bmp);
        targetFade = 1;
        return fetchBitmap(next.highRes);
      })
      .then((hdBmp) => {
        if (!hdBmp || token !== loadToken) return;
        uploadTexture(hdBmp);
        if (qualityEl) {
          qualityEl.textContent = "4K 高清全景";
          qualityEl.classList.add("is-hd");
        }
      })
      .catch(() => {
        if (qualityEl && token === loadToken) qualityEl.textContent = "预览模式";
      });
  };

  const walkToScene = (
    targetId: string,
    portalYaw: number,
    portalPitch: number,
    landYaw?: number,
    landPitch?: number
  ) => {
    planetMode = false;
    fisheyeMode = false;
    syncModeBtns();
    targetYaw = portalYaw;
    targetPitch = clamp(portalPitch, -60, 60);
    targetFov = 46;
    targetFade = 0.25;
    window.setTimeout(() => {
      loadScene(targetId, landYaw, landPitch);
      fade = 0.25;
      targetFade = 1;
    }, 260);
  };

  const markInteracted = () => {
    if (!interacted) {
      interacted = true;
      hintEl?.classList.add("is-hidden");
    }
  };

  const stopTour = () => {
    if (!autoTour) return;
    autoTour = false;
    window.clearInterval(tourTimer);
    syncModeBtns();
  };

  // Pointer drag + pinch zoom
  const pointers = new Map<number, { x: number; y: number }>();
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastPinchDist = 0;

  stage.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button, a, input, .pano-popover, .pano-tune-panel")) return;
    markInteracted();
    stopTour();
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      stage.classList.add("is-dragging");
      closePopover();
    } else if (pointers.size === 2) {
      dragging = false;
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        const delta = lastPinchDist - dist;
        targetFov = clamp(targetFov + delta * 0.16, 36, 108);
      }
      lastPinchDist = dist;
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const sens = (fov / 75) * 0.22;
    targetYaw -= dx * sens;
    if (!planetMode) targetPitch = clamp(targetPitch + dy * sens, -82, 82);
  });

  const endPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
    if (pointers.size === 0) {
      dragging = false;
      stage.classList.remove("is-dragging");
    }
  };
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  let lastWheelHintAt = 0;
  stage.addEventListener(
    "wheel",
    (e) => {
      const inFs = document.fullscreenElement === root;
      // Never hijack normal page scroll on embedded viewers unless Ctrl/Meta is held or fullscreen!
      if (isEmbedded && !inFs && !e.ctrlKey && !e.metaKey) {
        if (engaged) {
          const now = performance.now();
          if (now - lastWheelHintAt > 2600) {
            lastWheelHintAt = now;
            showToast("按住 Ctrl / ⌘ + 滚轮缩放视角，或直接继续滚动页面");
          }
        }
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      engageViewer();
      markInteracted();
      targetFov = clamp(targetFov + Math.sign(e.deltaY) * 4.5, 36, 108);
      if (fovInput) fovInput.value = String(Math.round(targetFov));
      if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;
    },
    { passive: false }
  );

  btnZoomIn?.addEventListener("click", () => {
    engageViewer();
    markInteracted();
    targetFov = clamp(targetFov - 8, 36, 108);
    if (fovInput) fovInput.value = String(Math.round(targetFov));
    if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;
  });
  btnZoomOut?.addEventListener("click", () => {
    engageViewer();
    markInteracted();
    targetFov = clamp(targetFov + 8, 36, 108);
    if (fovInput) fovInput.value = String(Math.round(targetFov));
    if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;
  });

  stage.addEventListener("dblclick", (e) => {
    if ((e.target as HTMLElement).closest("button, a, input, .pano-popover, .pano-tune-panel")) return;
    markInteracted();
    if (planetMode) {
      planetMode = false;
      targetFov = currentScene.initialFov;
      targetPitch = currentScene.initialPitch;
      syncModeBtns();
    } else {
      targetFov = targetFov > 56 ? 48 : currentScene.initialFov;
    }
  });

  root.addEventListener("keydown", (e) => {
    const step = 10;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { targetYaw -= step; markInteracted(); }
    else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { targetYaw += step; markInteracted(); }
    else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { targetPitch = clamp(targetPitch + step * 0.7, -82, 82); markInteracted(); }
    else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { targetPitch = clamp(targetPitch - step * 0.7, -82, 82); markInteracted(); }
    else if (e.key === "+" || e.key === "=") { targetFov = clamp(targetFov - 6, 36, 108); }
    else if (e.key === "-") { targetFov = clamp(targetFov + 6, 36, 108); }
    else if (e.key === " ") { e.preventDefault(); autoRotate = !autoRotate; syncModeBtns(); }
    else if (e.key === "Escape") { closePopover(); tuneOpen = false; syncModeBtns(); }
  });

  const syncModeBtns = () => {
    btnAuto?.classList.toggle("is-active", autoRotate);
    btnAuto?.setAttribute("aria-pressed", String(autoRotate));
    btnTour?.classList.toggle("is-active", autoTour);
    btnTour?.setAttribute("aria-pressed", String(autoTour));
    btnPlanet?.classList.toggle("is-active", planetMode);
    btnPlanet?.setAttribute("aria-pressed", String(planetMode));
    btnFisheye?.classList.toggle("is-active", fisheyeMode);
    btnFisheye?.setAttribute("aria-pressed", String(fisheyeMode));
    btnTune?.classList.toggle("is-active", tuneOpen);
    tunePanel?.classList.toggle("is-open", tuneOpen);
    tunePanel?.setAttribute("aria-hidden", String(!tuneOpen));
    btnHotspots?.classList.toggle("is-active", hotspotsVisible);
    btnHotspots?.setAttribute("aria-pressed", String(hotspotsVisible));
    btnGyro?.classList.toggle("is-active", gyroEnabled);
    btnClean?.classList.toggle("is-active", cleanUi);
    root.classList.toggle("is-clean-ui", cleanUi);
    hotspotLayer.style.opacity = hotspotsVisible ? "1" : "0";
    hotspotLayer.style.pointerEvents = hotspotsVisible ? "" : "none";
  };

  btnAuto?.addEventListener("click", () => {
    autoRotate = !autoRotate;
    if (!autoRotate) stopTour();
    syncModeBtns();
  });

  btnTour?.addEventListener("click", () => {
    markInteracted();
    if (autoTour) {
      stopTour();
      showToast("已暂停自动巡游导览");
    } else {
      autoTour = true;
      autoRotate = true;
      planetMode = false;
      fisheyeMode = false;
      syncModeBtns();
      showToast("已开启全馆自动巡游导览（每 12 秒切换机位）");
      tourTimer = window.setInterval(() => {
        if (!autoTour || !inView) return;
        const idx = scenes.findIndex((s) => s.id === currentScene.id);
        const next = scenes[(idx + 1) % scenes.length];
        if (next) {
          fade = 0.25;
          loadScene(next.id);
        }
      }, 12000);
    }
  });

  btnPlanet?.addEventListener("click", () => {
    markInteracted();
    stopTour();
    planetMode = !planetMode;
    if (planetMode) { fisheyeMode = false; targetFov = 95; }
    else { targetFov = currentScene.initialFov; targetPitch = currentScene.initialPitch; }
    syncModeBtns();
  });

  btnFisheye?.addEventListener("click", () => {
    markInteracted();
    stopTour();
    fisheyeMode = !fisheyeMode;
    if (fisheyeMode) { planetMode = false; targetFov = 92; }
    else { targetFov = currentScene.initialFov; }
    syncModeBtns();
  });

  btnTune?.addEventListener("click", () => {
    tuneOpen = !tuneOpen;
    syncModeBtns();
  });

  expInput?.addEventListener("input", () => {
    exposure = Number(expInput.value) || 1.0;
    if (expValEl) expValEl.textContent = `${exposure.toFixed(2)}×`;
  });

  fovInput?.addEventListener("input", () => {
    targetFov = clamp(Number(fovInput.value) || 75, 36, 108);
    if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;
  });

  btnSnap?.addEventListener("click", () => {
    if (!glReady) return;
    pendingSnapshot = true;
    showToast("正在导出当前视角高清截图 PNG…");
  });

  btnShare?.addEventListener("click", async () => {
    const base = `${window.location.origin}/panorama/`;
    const u = new URL(base);
    u.searchParams.set("scene", currentScene.id);
    u.searchParams.set("yaw", String(Math.round(((yaw % 360) + 360) % 360)));
    u.searchParams.set("pitch", String(Math.round(pitch)));
    u.searchParams.set("fov", String(Math.round(fov)));
    const link = u.toString();
    try {
      await navigator.clipboard.writeText(link);
      showToast("已复制精准视角分享链接 ✓");
    } catch {
      showToast(link);
    }
  });

  btnReset?.addEventListener("click", () => {
    stopTour();
    planetMode = false;
    fisheyeMode = false;
    exposure = 1.0;
    if (expInput) expInput.value = "1";
    if (expValEl) expValEl.textContent = "1.00×";
    targetYaw = currentScene.initialYaw;
    targetPitch = currentScene.initialPitch;
    targetFov = currentScene.initialFov;
    if (fovInput) fovInput.value = String(Math.round(targetFov));
    if (fovValEl) fovValEl.textContent = `${Math.round(targetFov)}°`;
    closePopover();
    syncModeBtns();
  });

  btnHotspots?.addEventListener("click", () => {
    hotspotsVisible = !hotspotsVisible;
    if (!hotspotsVisible) closePopover();
    syncModeBtns();
  });

  btnClean?.addEventListener("click", () => {
    cleanUi = !cleanUi;
    syncModeBtns();
  });

  btnDockToggle?.addEventListener("click", () => {
    const collapsed = dockEl?.classList.toggle("is-collapsed");
    btnDockToggle.setAttribute("aria-expanded", String(!collapsed));
  });

  btnFull?.addEventListener("click", () => {
    if (!document.fullscreenElement) root.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    const isFs = document.fullscreenElement === root;
    root.classList.toggle("is-fullscreen", isFs);
    btnFull?.classList.toggle("is-active", isFs);
    window.setTimeout(resize, 60);
  });

  // Mobile Gyroscope
  let gyroHandler: ((ev: DeviceOrientationEvent) => void) | null = null;
  let lastBeta: number | null = null;
  let lastAlpha: number | null = null;
  btnGyro?.addEventListener("click", async () => {
    if (gyroEnabled) {
      gyroEnabled = false;
      if (gyroHandler) window.removeEventListener("deviceorientation", gyroHandler);
      syncModeBtns();
      return;
    }
    try {
      const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof DOE?.requestPermission === "function") {
        const res = await DOE.requestPermission();
        if (res !== "granted") return;
      }
      gyroEnabled = true;
      autoRotate = false;
      stopTour();
      lastBeta = null;
      lastAlpha = null;
      gyroHandler = (ev: DeviceOrientationEvent) => {
        if (ev.alpha == null || ev.beta == null) return;
        if (lastAlpha !== null && lastBeta !== null) {
          let da = ev.alpha - lastAlpha;
          if (da > 180) da -= 360;
          if (da < -180) da += 360;
          const db = ev.beta - lastBeta;
          targetYaw -= da * 0.7;
          targetPitch = clamp(targetPitch + db * 0.6, -75, 75);
        }
        lastAlpha = ev.alpha;
        lastBeta = ev.beta;
      };
      window.addEventListener("deviceorientation", gyroHandler);
      syncModeBtns();
    } catch {
      gyroEnabled = false;
    }
  });

  venueBtns.forEach((b) => {
    b.addEventListener("click", () => {
      const vid = b.dataset.panoVenue!;
      const first = scenes.find((s) => s.venueId === vid);
      if (first) {
        markInteracted();
        stopTour();
        planetMode = false;
        fisheyeMode = false;
        syncModeBtns();
        fade = 0.25;
        loadScene(first.id);
      }
    });
  });

  sceneBtns.forEach((b) => {
    b.addEventListener("click", () => {
      const sid = b.dataset.panoScene!;
      if (sid === currentScene.id) return;
      markInteracted();
      stopTour();
      planetMode = false;
      fisheyeMode = false;
      syncModeBtns();
      fade = 0.25;
      loadScene(sid);
    });
  });

  const updateHotspots = () => {
    if (!hotspotsVisible || planetAnim > 0.35 || fisheyeAnim > 0.35) {
      for (const item of activeHotspots) item.el.style.display = "none";
      return;
    }
    const aspect = viewW / viewH;
    const yawR = yaw * DEG;
    const pitchR = pitch * DEG;
    const cp = Math.cos(pitchR);
    const sp = Math.sin(pitchR);
    const cy = Math.cos(yawR);
    const sy = Math.sin(yawR);
    const Fx = sy * cp, Fy = sp, Fz = cy * cp;
    const rLen = Math.hypot(Fz, Fx) || 1;
    const Rx = Fz / rLen, Ry = 0, Rz = -Fx / rLen;
    const Ux = Fy * Rz - Fz * Ry;
    const Uy = Fz * Rx - Fx * Rz;
    const Uz = Fx * Ry - Fy * Rx;
    const halfTan = Math.tan((fov * DEG) * 0.5);

    for (const { hs, el } of activeHotspots) {
      const hy = hs.yaw * DEG;
      const hp = hs.pitch * DEG;
      const Hx = Math.sin(hy) * Math.cos(hp);
      const Hy = Math.sin(hp);
      const Hz = Math.cos(hy) * Math.cos(hp);

      const z = Hx * Fx + Hy * Fy + Hz * Fz;
      if (z <= 0.12) { el.style.display = "none"; continue; }
      const x = Hx * Rx + Hy * Ry + Hz * Rz;
      const y = Hx * Ux + Hy * Uy + Hz * Uz;
      const ndcX = x / (z * halfTan * aspect);
      const ndcY = y / (z * halfTan);
      if (Math.abs(ndcX) > 1.15 || Math.abs(ndcY) > 1.15) { el.style.display = "none"; continue; }
      const px = (ndcX * 0.5 + 0.5) * viewW;
      const py = (0.5 - ndcY * 0.5) * viewH;
      el.style.display = "flex";
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  };

  let lastT = performance.now();
  let running = false;
  let initialized = false;
  let lastConeFov = -1;
  let lastCompassDeg = -1;

  const MIN_FRAME_MS = 1000 / 122; // Clean 120fps lock!
  const tick = (now: number) => {
    if (!inView) {
      running = false;
      return;
    }
    requestAnimationFrame(tick);
    const elapsedMs = now - lastT;
    if (elapsedMs < MIN_FRAME_MS) return;
    const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
    lastT = now;

    if (autoRotate && !dragging && !gyroEnabled) {
      targetYaw += (planetMode ? 10 : autoTour ? 7.5 : 4.2) * dt;
    }

    const k = 1 - Math.exp(-10 * dt);
    yaw += (targetYaw - yaw) * k;
    pitch += (targetPitch - pitch) * k;
    fov += (targetFov - fov) * k;
    planetAnim += ((planetMode ? 1 : 0) - planetAnim) * (1 - Math.exp(-5.5 * dt));
    fisheyeAnim += ((fisheyeMode ? 1 : 0) - fisheyeAnim) * (1 - Math.exp(-6 * dt));
    fade += (targetFade - fade) * (1 - Math.exp(-9 * dt));

    if (glReady && gl) {
      gl.uniform1i(uni.uTex, 0);
      gl.uniform1f(uni.uAspect, viewW / viewH);
      gl.uniform1f(uni.uYaw, yaw * DEG);
      gl.uniform1f(uni.uPitch, pitch * DEG);
      gl.uniform1f(uni.uFov, fov * DEG);
      gl.uniform1f(uni.uPlanet, planetAnim);
      gl.uniform1f(uni.uFisheye, fisheyeAnim);
      gl.uniform1f(uni.uFade, fade);
      gl.uniform1f(uni.uExposure, exposure);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (pendingSnapshot) {
        pendingSnapshot = false;
        try {
          const url = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = url;
          a.download = `gushu-720-${currentScene.id}.png`;
          a.click();
          showToast("截图已保存 PNG ✓");
        } catch {
          showToast("当前浏览器不支持导出截图");
        }
      }
    }

    // Update Radar Cone Compass (zero redundant SVG path/DOM churn at 240fps!)
    const normYaw = ((yaw % 360) + 360) % 360;
    if (compassNeedle) compassNeedle.style.transform = `rotate(${(-normYaw).toFixed(1)}deg)`;
    if (compassCone) {
      if (Math.abs(fov - lastConeFov) > 0.25) {
        lastConeFov = fov;
        const halfAngle = clamp(fov * 0.55, 22, 65) * DEG;
        const r = 18;
        const x1 = 20 - Math.sin(halfAngle) * r;
        const y1 = 20 - Math.cos(halfAngle) * r;
        const x2 = 20 + Math.sin(halfAngle) * r;
        const y2 = 20 - Math.cos(halfAngle) * r;
        compassCone.setAttribute("d", `M20,20 L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`);
        compassCone.style.transformOrigin = "20px 20px";
      }
      compassCone.style.transform = `rotate(${(-normYaw).toFixed(1)}deg)`;
    }
    const roundedDeg = Math.round(normYaw);
    if (compassDeg && roundedDeg !== lastCompassDeg) {
      lastCompassDeg = roundedDeg;
      compassDeg.textContent = `${roundedDeg}°`;
    }

    updateHotspots();
  };

  const boot = () => {
    if (!initialized) {
      initialized = true;
      setupGL();
      resize();
      if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(stage);
      syncModeBtns();
      loadScene(currentScene.id, urlYaw, urlPitch, urlFov);
    }
    if (!running) {
      running = true;
      lastT = performance.now();
      requestAnimationFrame(tick);
    }
  };

  if (typeof IntersectionObserver !== "undefined") {
    // Pre-decode & upload initial panorama during idle BEFORE user scrolls down to avoid texImage2D scroll hitch!
    const prewarm = () => {
      if (!initialized) {
        initialized = true;
        setupGL();
        resize();
        if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(stage);
        syncModeBtns();
        loadScene(currentScene.id, urlYaw, urlPitch, urlFov);
      }
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) ric(prewarm, { timeout: 1400 });
    else window.setTimeout(prewarm, 900);

    new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) boot();
      },
      { rootMargin: "40px 0px" }
    ).observe(root);
  } else {
    boot();
  }

  window.addEventListener("resize", resize);
}

export function initAllPanoramas() {
  document.querySelectorAll<HTMLElement>("[data-pano-viewer]").forEach(initPanoramaViewer);
}
