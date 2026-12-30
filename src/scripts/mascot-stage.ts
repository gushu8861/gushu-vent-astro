import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { Spring, reducedMotion } from "./lib";

/**
 * V8 Collectible-Grade 120fps 3D Beret-Mouse Stage
 * - Real CC0 Poly Haven `studio_small_02` Dark-Backdrop Studio Softbox HDRI (crisp natural eye/glasses/silver reflections)
 * - Real CC0 Poly Haven `poly_wool_herringbone` Charcoal Wool Beret + Alpha-Feathered Hair-Card Bangs
 * - Smooth Anti-Aliased `fwidth()` Directional Combed 24-Layer Shell Fur on Lightweight `*_FurProxy` Meshes
 *   (4x fewer tris, ZERO TV-static binary discard noise, Kajiya-Kay dual-lobe specular + warm terminator SSS!)
 * - Clean 120fps Frame Pacing + Document-Space Cached Rects (ZERO getBoundingClientRect on scroll!)
 */
const TRAIL_PALETTE = [
  "#34d399",
  "#10b981",
  "#38bdf8",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#f59e0b",
];

interface BubbleOption {
  html: string;
  isCmdk: boolean;
  weight: number;
}

const BUBBLE_OPTIONS: BubbleOption[] = [
  {
    html: `<span class="mb-cmdk-row"><kbd class="mb-kbd">Ctrl</kbd><span class="mb-plus">+</span><kbd class="mb-kbd">K</kbd><span class="mb-strong">全站秒搜作品与全景</span><span class="mb-arrow">↗</span></span>`,
    isCmdk: true,
    weight: 4.5,
  },
  {
    html: `<span class="mb-cmdk-row"><span class="mb-strong">找作品太慢？按</span><kbd class="mb-kbd">Ctrl</kbd><span class="mb-plus">+</span><kbd class="mb-kbd">K</kbd><span class="mb-strong">一键直达</span><span class="mb-arrow">⌘</span></span>`,
    isCmdk: true,
    weight: 2.5,
  },
  {
    html: `<span>拖拽下方 <b>720° 荷花展厅</b> 自由漫游 ✨</span>`,
    isCmdk: false,
    weight: 1.2,
  },
  {
    html: `<span>光标划过下方网格，会留下极光像素轨迹 ✦</span>`,
    isCmdk: false,
    weight: 1.0,
  },
  {
    html: `<span>去顶部「图形 Lab」还能导 4K 着色器壁纸 🎨</span>`,
    isCmdk: false,
    weight: 0.8,
  },
];

interface TrailCell {
  gx: number;
  gy: number;
  color: string;
  born: number;
  life: number;
}

interface MouseRig {
  root: THREE.Object3D;
  body?: THREE.Object3D;
  headRig?: THREE.Object3D;
  eyeL?: THREE.Object3D;
  eyeR?: THREE.Object3D;
  lidLU?: THREE.Object3D;
  lidLL?: THREE.Object3D;
  lidRU?: THREE.Object3D;
  lidRL?: THREE.Object3D;
  earL?: THREE.Object3D;
  earR?: THREE.Object3D;
  earringR?: THREE.Object3D;
  beret?: THREE.Object3D;
  hair?: THREE.Object3D;
  nose?: THREE.Object3D;
  whiskersL?: THREE.Object3D;
  whiskersR?: THREE.Object3D;
  pawL?: THREE.Object3D;
  pawR?: THREE.Object3D;
  furMaterials: THREE.ShaderMaterial[];
  base: Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>;
}

// ---------------------------------------------------------------------------
// Soft Anti-Aliased `fwidth()` Directional Combed Volumetric Shell Fur Shader
// (ZERO binary discard salt-and-pepper noise! Silky Pixar chinchilla velvet!)
// ---------------------------------------------------------------------------
const FUR_VERT = /* glsl */ `
  uniform float uShellCount;
  uniform float uFurLen;
  uniform float uIsHead;
  uniform vec3 uFurSway;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldPos;
  varying float vLayer;
  varying float vFurMask;
  varying float vContactAO;

  void main() {
    vUv = uv;
    float layer = (float(gl_InstanceID) + 1.0) / uShellCount;
    vLayer = layer;

    float furMask = 0.82;
    float contactAO = 1.0;
    vec3 combLocal = vec3(0.0, -1.0, 0.0);

    if (uIsHead > 0.5) {
      // Short velvety fuzz around smaller refined eyes & nose button; lush plush fur on cheeks, brow & jaw!
      float dEyeL = length(vec2(position.x + 0.156, position.y - 0.044));
      float dEyeR = length(vec2(position.x - 0.156, position.y - 0.044));
      float dEye = min(dEyeL, dEyeR);
      float frontFace = smoothstep(-0.04, 0.18, position.z);
      float eyeClear = mix(1.0, smoothstep(0.068, 0.135, dEye), frontFace);

      float dNose = length(vec2(position.x, position.y + 0.056));
      float noseClear = mix(1.0, smoothstep(0.045, 0.115, dNose), smoothstep(0.22, 0.42, position.z));

      // Plush chubby cheek fluff & outer facial halo
      float cheekFluff = exp(-pow((abs(position.x) - 0.41) / 0.22, 2.0) - pow((position.y + 0.06) / 0.24, 2.0));
      // Keep fur trimmed cleanly under lifted beret crown
      float beretMask = 1.0 - 0.72 * smoothstep(0.29, 0.40, position.y) * smoothstep(0.18, -0.06, position.x);

      furMask = (0.52 + 0.48 * cheekFluff) * (0.14 + 0.86 * eyeClear * noseClear) * beretMask;
      contactAO = mix(1.0, 0.62 + 0.38 * smoothstep(0.062, 0.14, dEye), frontFace)
                * mix(1.0, 0.72, smoothstep(0.28, 0.42, position.y));

      // Anatomical directional comb vector: radial outward across cheeks & gently downward!
      vec3 fromNose = position - vec3(0.0, -0.05, 0.42);
      vec3 radial = normalize(vec3(fromNose.x * 1.25, fromNose.y * 0.75 - 0.45, fromNose.z * 0.4) + 1e-4);
      // Project onto surface tangent plane so hairs lie sleekly combed, never straight spikes!
      combLocal = normalize(radial - normal * dot(radial, normal) + vec3(0.0, -0.25, 0.0));
    } else {
      // Dedicated vertical downward gravity-combed chest & shoulder fur!
      furMask = 0.84;
      contactAO = 1.0 - 0.22 * smoothstep(-0.14, 0.05, position.y);
      vec3 downDir = vec3(position.x * 0.22, -1.0, 0.0);
      combLocal = normalize(downDir - normal * dot(downDir, normal) + vec3(0.0, -0.35, 0.0));
    }

    vFurMask = furMask;
    vContactAO = contactAO;

    // Quadratic root-locked combing bend + live physical inertia sway!
    float bend = layer * layer;
    vec3 extrude = normal * (uFurLen * furMask * layer);
    vec3 combDisp = combLocal * (uFurLen * 0.62 * furMask * bend);
    vec3 sway = uFurSway * bend * furMask;
    vec3 pos = position + extrude + combDisp + sway;

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vWorldTangent = normalize(mat3(modelMatrix) * combLocal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FUR_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uAlbedoMap;
  uniform float uDensity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldPos;
  varying float vLayer;
  varying float vFurMask;
  varying float vContactAO;

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Smooth continuous 2D value noise for ZERO-SCALE silky anisotropic fur fibers!
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  vec3 acesFilm(vec3 x) {
    float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    if (vFurMask < 0.06) discard;

    // 2-Octave Anisotropic Stretched Continuous Fur Fibers (ZERO circular fish-scales, ZERO TV-static!)
    vec2 warp = vec2(vnoise(vUv * 18.0) - 0.5, vnoise(vUv * 18.0 + 31.7) - 0.5) * 0.025;
    vec2 sUv = vUv + warp;
    float fFine = vnoise(vec2(sUv.x * uDensity * 3.1, sUv.y * uDensity * 0.82));
    float fClump = vnoise(vec2(sUv.x * uDensity * 1.15, sUv.y * uDensity * 0.38) + 17.3);
    float strandVal = 0.62 * fFine + 0.38 * fClump;

    // Smooth velvet threshold rising gently with shell layer -> gossamer tapered hair tips!
    float cutoff = mix(0.24, 0.82, pow(vLayer, 0.86));
    float softEdge = 0.14 + 0.06 * vLayer;
    float alpha = smoothstep(cutoff - softEdge, cutoff + softEdge, strandVal);
    alpha *= smoothstep(1.04, 0.66, vLayer);
    if (alpha < 0.02) discard;

    // Sample luminous dove-silver chinchilla & warm snowy-cream albedo
    vec3 baseCol = texture2D(uAlbedoMap, vUv).rgb;
    float isGuard = smoothstep(0.68, 0.90, fFine) * smoothstep(0.38, 1.0, vLayer);
    baseCol = mix(baseCol, baseCol * 1.24 + vec3(0.032), isGuard * 0.52);

    float rootAO = mix(0.42, 1.0, pow(vLayer, 0.72)) * vContactAO;
    float strandVar = 0.92 + 0.16 * fFine;

    vec3 N = normalize(vWorldNormal);
    vec3 T = normalize(vWorldTangent);
    vec3 V = normalize(cameraPosition - vWorldPos);

    vec3 Lkey = normalize(vec3(-0.55, 0.68, 0.72));
    vec3 Lfill = normalize(vec3(0.72, 0.22, 0.56));
    vec3 Lrim = normalize(vec3(-0.15, 0.72, -0.75));
    float NdotL = dot(N, Lkey);
    float diffKey = max(0.0, (NdotL + 0.48) / 1.48);
    float diffFill = max(0.0, (dot(N, Lfill) + 0.40) / 1.40);

    vec3 H = normalize(Lkey + V);
    vec3 T1 = normalize(T + N * (0.14 + (fFine - 0.5) * 0.10));
    float sinTH = sqrt(max(0.0, 1.0 - pow(dot(T1, H), 2.0)));
    float visMask = smoothstep(-0.15, 0.45, NdotL);
    vec3 specHair = vec3(0.96, 0.95, 0.94) * pow(sinTH, 36.0) * 0.22 * visMask * vLayer;

    float terminator = smoothstep(-0.35, 0.22, NdotL) * (1.0 - smoothstep(0.08, 0.58, NdotL));
    vec3 warmSSS = baseCol * vec3(0.22, 0.16, 0.14) * terminator * (0.35 + 0.65 * vLayer);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.75) * (0.35 + 0.65 * vLayer);
    float backLit = max(0.25, dot(N, Lrim) * 0.5 + 0.5);
    vec3 rimHalo = vec3(0.78, 0.82, 0.90) * fresnel * backLit * 0.34;

    vec3 lit = baseCol * strandVar * rootAO * (
      vec3(0.26, 0.27, 0.30) +
      vec3(1.00, 0.97, 0.94) * diffKey * 0.98 +
      vec3(0.72, 0.78, 0.90) * diffFill * 0.32
    ) + specHair * rootAO + warmSSS + rimHalo * rootAO;

    vec3 mapped = acesFilm(lit * 1.04);
    vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
    gl_FragColor = vec4(srgb, alpha * 0.68);
  }
`;

function attachVolumetricFurShells(
  hostMesh: THREE.Mesh,
  proxyGeo: THREE.BufferGeometry,
  isHead: boolean,
  shellCount: number,
  furMaterials: THREE.ShaderMaterial[]
) {
  const srcMat = hostMesh.material as THREE.MeshStandardMaterial;
  const albedoMap = srcMat?.map || null;
  if (!albedoMap) return;

  // Keep underlying base skin bright & plush (0.82 neutral undercoat so snowy muzzle & belly stay luminous!)
  if (srcMat.color) srcMat.color.setRGB(0.84, 0.84, 0.86);
  srcMat.roughness = 0.92;
  hostMesh.renderOrder = 1;

  const furMat = new THREE.ShaderMaterial({
    vertexShader: FUR_VERT,
    fragmentShader: FUR_FRAG,
    uniforms: {
      uShellCount: { value: shellCount },
      uFurLen: { value: isHead ? 0.040 : 0.036 },
      uIsHead: { value: isHead ? 1.0 : 0.0 },
      uDensity: { value: isHead ? 52.0 : 46.0 },
      uFurSway: { value: new THREE.Vector3(0, 0, 0) },
      uAlbedoMap: { value: albedoMap },
    },
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });

  const shells = new THREE.InstancedMesh(proxyGeo, furMat, shellCount);
  const ident = new THREE.Matrix4();
  for (let i = 0; i < shellCount; i++) {
    shells.setMatrixAt(i, ident);
  }
  shells.instanceMatrix.needsUpdate = true;
  shells.frustumCulled = false;
  shells.renderOrder = 2;
  hostMesh.add(shells);
  furMaterials.push(furMat);
}

function pickWeightedBubble(forceCmdk = false): BubbleOption {
  if (forceCmdk) return BUBBLE_OPTIONS[0];
  const total = BUBBLE_OPTIONS.reduce((s, o) => s + o.weight, 0);
  let r = Math.random() * total;
  for (const opt of BUBBLE_OPTIONS) {
    r -= opt.weight;
    if (r <= 0) return opt;
  }
  return BUBBLE_OPTIONS[0];
}

export function initMascotStage() {
  const root = document.querySelector<HTMLElement>("[data-mascot-stage]");
  if (!root) return;

  const calm = reducedMotion();
  const isMobile = window.matchMedia("(max-width: 809px)").matches;
  const SHELL_COUNT = isMobile ? 14 : 24;
  const MIN_FRAME_MS = 1000 / 122; // Clean 120fps ceiling!

  const trigger = root.querySelector<HTMLButtonElement>("[data-mascot-trigger]");
  const canvas3d = root.querySelector<HTMLCanvasElement>("[data-mascot-3d]");
  const sparksSvg = root.querySelector<SVGSVGElement>("[data-mascot-sparks]");
  const bubble = root.querySelector<HTMLButtonElement>("[data-mascot-bubble]");
  const gridZone = root.querySelector<HTMLElement>("[data-mascot-grid-zone]");
  const trailCanvas = root.querySelector<HTMLCanvasElement>("[data-mascot-trail]");

  if (!trigger || !canvas3d) return;

  // --- 1) Pixel Sparks Burst ---
  const spawnSparks = (count = 12) => {
    if (!sparksSvg || calm) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = 160 + side * (64 + Math.random() * 68);
      const sy = 56 + Math.random() * 90;
      const dx = side * (22 + Math.random() * 44);
      const dy = -(18 + Math.random() * 46);
      const size = Math.random() > 0.42 ? 10 : 7;
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", sx.toFixed(1));
      rect.setAttribute("y", sy.toFixed(1));
      rect.setAttribute("width", String(size));
      rect.setAttribute("height", String(size));
      rect.setAttribute("rx", "1.5");
      rect.setAttribute("fill", TRAIL_PALETTE[Math.floor(Math.random() * TRAIL_PALETTE.length)]);
      rect.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      rect.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      rect.style.animationDelay = `${(Math.random() * 95).toFixed(0)}ms`;
      rect.classList.add("mascot-spark-px");
      sparksSvg.appendChild(rect);
      window.setTimeout(() => rect.remove(), 860);
    }
  };

  // --- 2) Enlarged Bold Clickable Ctrl+K Bubble ---
  let bubbleTimer = 0;
  let activeBubbleIsCmdk = false;
  let nonCmdkStreak = 0;
  let glanceUpUntil = 0;

  const showBubble = (forceCmdk = false, durationMs = 4600) => {
    if (!bubble) return;
    const opt = pickWeightedBubble(forceCmdk || nonCmdkStreak >= 1);
    nonCmdkStreak = opt.isCmdk ? 0 : nonCmdkStreak + 1;
    activeBubbleIsCmdk = opt.isCmdk;
    bubble.innerHTML = opt.html;
    bubble.classList.toggle("is-cmdk", opt.isCmdk);
    bubble.classList.add("is-show");
    glanceUpUntil = performance.now() + 850;
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      bubble.classList.remove("is-show");
    }, opt.isCmdk ? Math.max(durationMs, 4800) : 3200);
  };

  bubble?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (activeBubbleIsCmdk) {
      window.dispatchEvent(new CustomEvent("gushu:open-cmdk"));
    } else {
      showBubble(true, 4800);
    }
  });

  // --- 3) Three.js Collectible Studio Renderer + Real CC0 Poly Haven Dark HDRI ---
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 300 / 242, 0.1, 20);
  // Generous top headroom so lifted beret, wispy hair & round ears NEVER clip, paws/chest flush on divider!
  camera.position.set(0, 0.16, 2.84);
  camera.lookAt(0, 0.12, 0);

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas3d,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setClearColor(0x000000, 0);
  } catch {
    renderer = null;
  }

  let rig: MouseRig | null = null;
  let modelLoaded = false;

  if (renderer) {
    // Load real CC0 Poly Haven `studio_small_02` dark-backdrop studio HDRI for authentic eye/glasses/silver catchlights!
    const loadEnv = () => {
      if (!renderer) return;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      new RGBELoader().load(
        "/assets/site/studio-dark.hdr",
        (hdrTex) => {
          const envRT = pmrem.fromEquirectangular(hdrTex);
          scene.environment = envRT.texture;
          scene.environmentIntensity = 0.65;
          if (scene.environmentRotation) {
            scene.environmentRotation.set(0, Math.PI * 0.35, 0);
          }
          hdrTex.dispose();
          pmrem.dispose();
          if (modelLoaded) renderer?.render(scene, camera);
        },
        undefined,
        () => pmrem.dispose()
      );
    };

    // Calibrated Collector's Studio Lighting (neutral cool-silver hair rim separates dark beret/ears cleanly!)
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e222a, 0.56);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff8f2, 2.05);
    keyLight.position.set(-2.0, 2.6, 2.9);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.62);
    fillLight.position.set(2.4, 0.8, 2.2);
    scene.add(fillLight);

    // Neutral cool-silver studio hair/edge rim light (cleanly outlines beret, hair cards & ears off #111!)
    const rimSilver = new THREE.DirectionalLight(0xdce4f0, 1.35);
    rimSilver.position.set(-0.2, 2.2, -2.5);
    scene.add(rimSilver);

    // Subtle whisper of aurora emerald & violet accents (no plastic teal wash!)
    const rimEmerald = new THREE.DirectionalLight(0x34d399, 0.28);
    rimEmerald.position.set(-2.4, 1.1, -1.8);
    scene.add(rimEmerald);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 0.26);
    rimViolet.position.set(2.4, 1.2, -1.8);
    scene.add(rimViolet);

    // Single crisp pinpoint studio catchlight for sparkling obsidian eyes (ZERO double-catchlight!)
    const catchLight = new THREE.PointLight(0xffffff, 2.6, 6.0);
    catchLight.position.set(-0.54, 0.92, 2.38);
    scene.add(catchLight);

    const loadModel = () => {
      loadEnv();
      const loader = new GLTFLoader();
      loader.load(
        "/assets/site/mascot-mouse.glb",
        (gltf) => {
          const model = gltf.scene;
          model.position.set(0, -0.145, 0);
          scene.add(model);

          const base = new Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>();
          const find = (name: string) => {
            const obj = model.getObjectByName(name) || undefined;
            if (obj) base.set(name, { pos: obj.position.clone(), rot: obj.rotation.clone() });
            return obj;
          };

          // CRITICAL: locate & HIDE lightweight *_FurProxy meshes (used strictly as geometry for 24-layer shells!)
          const headProxy = model.getObjectByName("Head_FurProxy") as THREE.Mesh | undefined;
          const bodyProxy = model.getObjectByName("Body_FurProxy") as THREE.Mesh | undefined;
          if (headProxy) headProxy.visible = false;
          if (bodyProxy) bodyProxy.visible = false;

          const furMaterials: THREE.ShaderMaterial[] = [];

          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              m.frustumCulled = false;
              const mat = m.material as THREE.MeshPhysicalMaterial;

              if (mat && mat.name === "Mat_Eye") {
                mat.roughness = 0.025;
                mat.clearcoat = 1.0;
                mat.clearcoatRoughness = 0.015;
                mat.envMapIntensity = 1.5;
                m.renderOrder = 3;
              } else if (mat && mat.name === "Mat_HairCard") {
                mat.transparent = true;
                mat.alphaTest = 0.14;
                mat.side = THREE.DoubleSide;
                mat.depthWrite = true;
                m.renderOrder = 3;
              } else if (mat && mat.name === "Mat_GlassesOmbre") {
                mat.transparent = true;
                mat.depthWrite = false;
                mat.roughness = 0.05;
                mat.clearcoat = 1.0;
                mat.clearcoatRoughness = 0.025;
                mat.envMapIntensity = 1.65;
                m.renderOrder = 5;
              } else if (mat && mat.name === "Mat_GlassesLens") {
                mat.transparent = true;
                mat.depthWrite = false;
                mat.opacity = 0.055;
                mat.roughness = 0.03;
                mat.clearcoat = 1.0;
                mat.envMapIntensity = 1.55;
                m.renderOrder = 6;
              } else if (mat && mat.name === "Mat_Silver") {
                mat.metalness = 1.0;
                mat.roughness = 0.14;
                mat.envMapIntensity = 1.8;
              } else if (mat && mat.name === "Mat_BeretTweed") {
                mat.roughness = 0.92;
                mat.sheen = 0.72;
                mat.sheenRoughness = 0.62;
                mat.sheenColor = new THREE.Color(0x6b6f7a);
                mat.envMapIntensity = 0.55;
              }

              if (m.name === "Head") {
                attachVolumetricFurShells(m, headProxy?.geometry || m.geometry, true, SHELL_COUNT, furMaterials);
              } else if (m.name === "Body") {
                attachVolumetricFurShells(m, bodyProxy?.geometry || m.geometry, false, SHELL_COUNT, furMaterials);
              } else if (m.name === "Arm_L" || m.name === "Arm_R") {
                attachVolumetricFurShells(m, m.geometry, false, Math.max(8, Math.floor(SHELL_COUNT * 0.6)), furMaterials);
              }
            }
          });

          rig = {
            root: model,
            body: find("Body"),
            headRig: find("HeadRig"),
            eyeL: find("Eye_L"),
            eyeR: find("Eye_R"),
            lidLU: find("Eyelid_L_Upper"),
            lidLL: find("Eyelid_L_Lower"),
            lidRU: find("Eyelid_R_Upper"),
            lidRL: find("Eyelid_R_Lower"),
            earL: find("EarPivot_L"),
            earR: find("EarPivot_R"),
            earringR: find("EarringPivot_R"),
            beret: find("BeretPivot"),
            hair: find("HairPivot"),
            nose: find("NosePivot"),
            whiskersL: find("Whiskers_L"),
            whiskersR: find("Whiskers_R"),
            pawL: find("PawPivot_L"),
            pawR: find("PawPivot_R"),
            furMaterials,
            base,
          };
          modelLoaded = true;
          renderer?.render(scene, camera);
        },
        undefined,
        () => {
          /* ignore */
        }
      );
    };

    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) ric(loadModel, { timeout: 900 });
    else window.setTimeout(loadModel, 350);
  }

  // --- 4) 120fps Second-Order Spring-Damper Physics (dt-independent!) ---
  const headYaw = new Spring(0, 155, 16, 1.0);
  const headPitch = new Spring(0, 165, 17, 1.0);
  const headRoll = new Spring(0, 120, 14, 1.0);
  const eyeX = new Spring(0, 410, 27, 0.8);
  const eyeY = new Spring(0, 410, 27, 0.8);

  const earLFlop = new Spring(0, 190, 12, 1.0);
  const earRFlop = new Spring(0, 180, 11.5, 1.0);
  const earringSwing = new Spring(0, 140, 5.2, 1.0);
  const hairSwish = new Spring(0, 170, 11, 1.0);

  const liftY = new Spring(0, 240, 15, 1.0);
  const squashY = new Spring(1, 310, 16, 1.0);
  const happySquint = new Spring(0, 260, 19, 1.0);
  const furSwayX = new Spring(0, 160, 11, 1.0);
  const furSwayY = new Spring(0, 160, 11, 1.0);

  let blinkVal = 0;
  let blinkPhase = 0;
  let blinkDoublePending = false;
  let nextBlinkAt = performance.now() + 1800;

  let saccadeX = 0;
  let saccadeY = 0;
  let nextSaccadeAt = performance.now() + 1400;

  let sniffEndAt = 0;
  let nextSniffAt = performance.now() + 2600;
  let nextEarTwitchAt = performance.now() + 3600;

  let targetNx = 0;
  let targetNy = 0;
  let hoveringMascot = false;
  let pointerActive = false;
  let lastPointerMoveAt = 0;
  let clickCount = 0;
  let hoverBubbleShown = false;

  trigger.addEventListener("pointerenter", () => {
    hoveringMascot = true;
    liftY.set(0.088);
    happySquint.set(0.26);
    earLFlop.v += 2.2;
    earRFlop.v += 2.4;
    if (!hoverBubbleShown) {
      hoverBubbleShown = true;
      showBubble(true, 4800);
    }
  });
  trigger.addEventListener("pointerleave", () => {
    hoveringMascot = false;
    liftY.set(0);
    happySquint.set(0);
  });

  trigger.addEventListener("click", () => {
    clickCount += 1;
    liftY.v = 2.65;
    squashY.v = 2.3;
    earLFlop.v = 5.0;
    earRFlop.v = 5.4;
    earringSwing.v += (clickCount % 2 === 0 ? 1 : -1) * 7.2;
    hairSwish.v += 3.0;
    furSwayY.v -= 2.2;
    happySquint.jump(0.52);
    happySquint.set(hoveringMascot ? 0.24 : 0);
    blinkPhase = 1;
    blinkDoublePending = false;
    spawnSparks(14);
    showBubble(false, 4600);
  });

  // --- 5) Document-Space Cached Rects (ZERO getBoundingClientRect() during scroll!) ---
  const CELL = 10;
  const trailCtx = trailCanvas?.getContext("2d") ?? null;
  let cw = 0;
  let ch = 0;
  let trailDirty = false;
  const cells = new Map<string, TrailCell>();
  let lastGx = -999;
  let lastGy = -999;
  let colorCursor = 0;

  let trigDocCx = 0;
  let trigDocCy = 0;
  let trailDocLeft = 0;
  let trailDocTop = 0;
  let trailW = 0;
  let trailH = 0;

  const measureDocRects = () => {
    const sy = window.scrollY || 0;
    const sx = window.scrollX || 0;
    const mr = trigger.getBoundingClientRect();
    trigDocCx = mr.left + sx + mr.width * 0.5;
    trigDocCy = mr.top + sy + mr.height * 0.56;
    if (trailCanvas) {
      const tr = trailCanvas.getBoundingClientRect();
      trailDocLeft = tr.left + sx;
      trailDocTop = tr.top + sy;
      trailW = tr.width;
      trailH = tr.height;
    }
  };

  const resizeAll = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (renderer) {
      const rw = Math.max(1, Math.round(trigger.clientWidth || 300));
      const rh = Math.max(1, Math.round(trigger.clientHeight || 242));
      renderer.setPixelRatio(dpr);
      renderer.setSize(rw, rh, false);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
    }
    if (trailCanvas && trailCtx && trailCanvas.parentElement) {
      const r = trailCanvas.parentElement.getBoundingClientRect();
      cw = Math.max(1, Math.round(r.width));
      ch = Math.max(1, Math.round(r.height));
      trailCanvas.width = Math.round(cw * dpr);
      trailCanvas.height = Math.round(ch * dpr);
      trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    measureDocRects();
  };

  const addTrailCell = (gx: number, gy: number, life = 460) => {
    if (gx < 0 || gy < 0 || gx * CELL > cw || gy * CELL > ch) return;
    const key = `${gx},${gy}`;
    const color = TRAIL_PALETTE[colorCursor % TRAIL_PALETTE.length];
    colorCursor += 1;
    cells.set(key, { gx, gy, color, born: performance.now(), life });
    trailDirty = true;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || !inView) return;
    pointerActive = true;
    lastPointerMoveAt = performance.now();

    const sy = window.scrollY || 0;
    const dx = e.clientX - trigDocCx;
    const dy = e.clientY - (trigDocCy - sy);
    targetNx = Math.max(-1, Math.min(1, dx / Math.max(240, window.innerWidth * 0.34)));
    targetNy = Math.max(-1, Math.min(1, dy / Math.max(210, window.innerHeight * 0.36)));

    if (!calm && trailCanvas && gridZone) {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("[data-pano-stage]")) return;
      const lx = e.clientX - trailDocLeft;
      const ly = e.clientY - (trailDocTop - sy);
      if (lx >= 0 && lx <= trailW && ly >= 0 && ly <= trailH) {
        const gx = Math.floor(lx / CELL);
        const gy = Math.floor(ly / CELL);
        if (gx !== lastGx || gy !== lastGy) {
          if (lastGx !== -999 && Math.hypot(gx - lastGx, gy - lastGy) <= 10) {
            const steps = Math.max(Math.abs(gx - lastGx), Math.abs(gy - lastGy));
            for (let s = 1; s <= steps; s++) {
              const ix = Math.round(lastGx + ((gx - lastGx) * s) / steps);
              const iy = Math.round(lastGy + ((gy - lastGy) * s) / steps);
              addTrailCell(ix, iy, 480 + Math.random() * 160);
            }
          } else {
            addTrailCell(gx, gy, 540);
          }
          if (Math.random() < 0.45) {
            const ox = Math.random() < 0.5 ? 1 : -1;
            const oy = Math.random() < 0.5 ? 1 : -1;
            addTrailCell(gx + ox, gy + oy, 340 + Math.random() * 140);
          }
          lastGx = gx;
          lastGy = gy;
        }
      } else {
        lastGx = -999;
        lastGy = -999;
      }
    }
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", () => {
    targetNx = 0;
    targetNy = 0;
    lastGx = -999;
    lastGy = -999;
  });

  // --- 6) Clean 120fps Animation & Soft Shell-Fur Loop ---
  let inView = false;
  let running = false;
  let hasEntered = false;
  let lastT = performance.now();
  let prevHeadYawV = 0;
  let prevHeadPitchV = 0;

  const tick = (now: number) => {
    if (!inView) {
      running = false;
      return;
    }
    requestAnimationFrame(tick);

    // Clean 120fps cap (saves 50% GPU load on 240Hz displays with silky 120Hz cadence!)
    const elapsedMs = now - lastT;
    if (elapsedMs < MIN_FRAME_MS) return;
    const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
    lastT = now;
    const tSec = now * 0.001;

    const idleTime = now - lastPointerMoveAt;
    let lookX = targetNx;
    let lookY = targetNy;
    if (!calm && now < glanceUpUntil) {
      lookX = lookX * 0.25;
      lookY = -0.68;
    } else if (!calm && (!pointerActive || idleTime > 4000)) {
      const blend = !pointerActive ? 1 : Math.min(1, (idleTime - 4000) / 1600);
      const wanderX = Math.sin(tSec * 0.85) * 0.34 + Math.sin(tSec * 0.31) * 0.14;
      const wanderY = Math.cos(tSec * 0.62) * 0.16 - 0.04;
      lookX = lookX * (1 - blend) + wanderX * blend;
      lookY = lookY * (1 - blend) + wanderY * blend;
    }

    if (!calm && now >= nextSaccadeAt) {
      saccadeX = (Math.random() - 0.5) * 0.15;
      saccadeY = (Math.random() - 0.5) * 0.09;
      nextSaccadeAt = now + 1100 + Math.random() * 2300;
    }

    if (!calm) {
      if (blinkPhase === 0 && now >= nextBlinkAt) {
        blinkPhase = 1;
        blinkDoublePending = Math.random() < 0.24;
        nextBlinkAt = now + 2600 + Math.random() * 3400;
      }
      if (blinkPhase === 1) {
        blinkVal = Math.min(1, blinkVal + dt * 15.5);
        if (blinkVal >= 1) blinkPhase = 2;
      } else if (blinkPhase === 2) {
        blinkVal = Math.max(0, blinkVal - dt * 9.5);
        if (blinkVal <= 0) {
          if (blinkDoublePending) {
            blinkDoublePending = false;
            blinkPhase = 1;
          } else {
            blinkPhase = 0;
          }
        }
      }

      if (now >= nextSniffAt) {
        sniffEndAt = now + 420;
        nextSniffAt = now + 3400 + Math.random() * 4200;
      }
      if (now >= nextEarTwitchAt) {
        if (Math.random() < 0.5) earLFlop.v += 2.8;
        else earRFlop.v += 2.8;
        nextEarTwitchAt = now + 3200 + Math.random() * 4400;
      }
    }

    const curiousTilt = hoveringMascot ? 0.10 * Math.sin(tSec * 2.3) : 0;
    headYaw.set(lookX * 0.42);
    headPitch.set(lookY * 0.24 - (hoveringMascot ? 0.04 : 0));
    headRoll.set(-lookX * 0.14 + curiousTilt);

    eyeX.set(lookX * 0.34 + saccadeX);
    eyeY.set(lookY * 0.22 + saccadeY);

    const hy = headYaw.step(dt);
    const hp = headPitch.step(dt);
    const hr = headRoll.step(dt);
    const ex = eyeX.step(dt);
    const ey = eyeY.step(dt);

    const headAccX = (headYaw.v - prevHeadYawV) / dt;
    const headAccY = (headPitch.v - prevHeadPitchV) / dt;
    prevHeadYawV = headYaw.v;
    prevHeadPitchV = headPitch.v;

    const earBasePerk = hoveringMascot ? 0.11 : 0;
    earLFlop.set(earBasePerk - headYaw.v * 0.08 + headPitch.v * 0.06);
    earRFlop.set(earBasePerk + headYaw.v * 0.08 + headPitch.v * 0.06);
    const eL = earLFlop.step(dt);
    const eR = earRFlop.step(dt);

    earringSwing.v += Math.max(-18, Math.min(18, -headAccX * 0.018)) * dt * 60;
    const swing = Math.max(-0.62, Math.min(0.62, earringSwing.step(dt)));

    hairSwish.set(-headYaw.v * 0.07 - headAccY * 0.002);
    const hSw = hairSwish.step(dt);

    furSwayX.set(Math.max(-0.014, Math.min(0.014, -headYaw.v * 0.008)));
    furSwayY.set(Math.max(-0.014, Math.min(0.014, -liftY.v * 0.006)));
    const fSx = furSwayX.step(dt);
    const fSy = furSwayY.step(dt);

    const ly = liftY.step(dt);
    const sqY = Math.max(0.87, Math.min(1.15, squashY.step(dt)));
    const sqXZ = 1 / Math.sqrt(sqY);
    const squint = happySquint.step(dt);

    if (rig && modelLoaded && renderer) {
      const breath = calm ? 0 : Math.sin(tSec * 2.15);
      const breathSlow = calm ? 0 : Math.sin(tSec * 1.1);

      rig.root.position.y = -0.145 + ly + breath * 0.013;
      rig.root.position.x = hy * 0.05;
      rig.root.scale.set(sqXZ, sqY, sqXZ);

      for (const fm of rig.furMaterials) {
        (fm.uniforms.uFurSway.value as THREE.Vector3).set(fSx, fSy, 0);
      }

      if (rig.body) {
        const b = rig.base.get("Body")!;
        rig.body.rotation.y = b.rot.y + hy * 0.22;
        rig.body.rotation.z = b.rot.z + hr * 0.20;
      }

      if (rig.headRig) {
        const b = rig.base.get("HeadRig")!;
        rig.headRig.rotation.y = b.rot.y + hy;
        rig.headRig.rotation.x = b.rot.x + hp + breath * 0.020;
        rig.headRig.rotation.z = b.rot.z + hr + breathSlow * 0.016;
      }

      const conv = hoveringMascot ? 0.055 : 0;
      if (rig.eyeL) {
        const b = rig.base.get("Eye_L")!;
        rig.eyeL.rotation.y = b.rot.y + ex + conv;
        rig.eyeL.rotation.x = b.rot.x + ey;
      }
      if (rig.eyeR) {
        const b = rig.base.get("Eye_R")!;
        rig.eyeR.rotation.y = b.rot.y + ex - conv;
        rig.eyeR.rotation.x = b.rot.x + ey;
      }

      const droop = Math.max(0, ey) * 0.26;
      if (rig.lidLU) {
        const b = rig.base.get("Eyelid_L_Upper")!;
        rig.lidLU.rotation.x = b.rot.x + blinkVal * Math.abs(b.rot.x) + droop;
      }
      if (rig.lidRU) {
        const b = rig.base.get("Eyelid_R_Upper")!;
        rig.lidRU.rotation.x = b.rot.x + blinkVal * Math.abs(b.rot.x) + droop;
      }
      if (rig.lidLL) {
        const b = rig.base.get("Eyelid_L_Lower")!;
        rig.lidLL.rotation.x = b.rot.x - Math.min(1, blinkVal + squint * 0.45) * Math.abs(b.rot.x);
      }
      if (rig.lidRL) {
        const b = rig.base.get("Eyelid_R_Lower")!;
        rig.lidRL.rotation.x = b.rot.x - Math.min(1, blinkVal + squint * 0.45) * Math.abs(b.rot.x);
      }

      if (rig.earL) {
        const b = rig.base.get("EarPivot_L")!;
        rig.earL.rotation.z = b.rot.z + eL * 0.20 + breath * 0.014;
        rig.earL.rotation.x = b.rot.x - eL * 0.13;
      }
      if (rig.earR) {
        const b = rig.base.get("EarPivot_R")!;
        rig.earR.rotation.z = b.rot.z - eR * 0.20 - breath * 0.014;
        rig.earR.rotation.x = b.rot.x - eR * 0.13;
      }
      if (rig.earringR) {
        const b = rig.base.get("EarringPivot_R")!;
        rig.earringR.rotation.z = b.rot.z + swing;
        rig.earringR.rotation.x = b.rot.x + Math.abs(swing) * 0.15;
      }
      if (rig.hair) {
        const b = rig.base.get("HairPivot")!;
        rig.hair.rotation.z = b.rot.z + hSw * 0.42 + breath * 0.016;
      }
      if (rig.beret) {
        const b = rig.base.get("BeretPivot")!;
        rig.beret.rotation.z = b.rot.z + hSw * 0.11;
      }

      const sniffing = now < sniffEndAt;
      const sniffWave = sniffing ? Math.sin(tSec * 44) : 0;
      if (rig.nose) {
        const b = rig.base.get("NosePivot")!;
        rig.nose.position.y = b.pos.y + sniffWave * 0.007;
        rig.nose.rotation.x = b.rot.x + sniffWave * 0.11;
      }
      if (rig.whiskersL) {
        const b = rig.base.get("Whiskers_L")!;
        rig.whiskersL.rotation.z = b.rot.z + sniffWave * 0.06 + breath * 0.016;
      }
      if (rig.whiskersR) {
        const b = rig.base.get("Whiskers_R")!;
        rig.whiskersR.rotation.z = b.rot.z - sniffWave * 0.06 - breath * 0.016;
      }

      const pawTapL = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15)) * 0.05;
      const pawTapR = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15 + 1.2)) * 0.05;
      if (rig.pawL) {
        const b = rig.base.get("PawPivot_L")!;
        rig.pawL.position.y = b.pos.y + ly * 0.20 + pawTapL * 0.06;
        rig.pawL.rotation.x = b.rot.x - pawTapL - (hoveringMascot ? 0.12 : 0);
      }
      if (rig.pawR) {
        const b = rig.base.get("PawPivot_R")!;
        rig.pawR.position.y = b.pos.y + ly * 0.20 + pawTapR * 0.06;
        rig.pawR.rotation.x = b.rot.x - pawTapR - (hoveringMascot ? 0.12 : 0);
      }

      renderer.render(scene, camera);
    }

    if (trailCtx && trailDirty && cw > 0 && ch > 0) {
      trailCtx.clearRect(0, 0, cw, ch);
      if (cells.size === 0) {
        trailDirty = false;
      } else {
        for (const [key, c] of cells) {
          const age = now - c.born;
          if (age >= c.life) {
            cells.delete(key);
            continue;
          }
          const t = 1 - age / c.life;
          trailCtx.globalAlpha = t * t * 0.94;
          trailCtx.fillStyle = c.color;
          trailCtx.fillRect(c.gx * CELL + 0.5, c.gy * CELL + 0.5, CELL - 1, CELL - 1);
        }
        trailCtx.globalAlpha = 1;
      }
    }
  };

  resizeAll();
  window.addEventListener("load", measureDocRects, { once: true });
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeAll).observe(root);
  }
  window.addEventListener("resize", resizeAll, { passive: true });

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          measureDocRects();
          if (!hasEntered) {
            hasEntered = true;
            root.classList.add("is-ready");
            window.setTimeout(() => spawnSparks(12), 260);
            window.setTimeout(() => {
              if (inView) showBubble(true, 5200);
            }, 900);
          }
          if (!running) {
            running = true;
            lastT = performance.now();
            requestAnimationFrame(tick);
          }
        }
      },
      { rootMargin: "40px 0px" }
    ).observe(root);
  } else {
    inView = true;
    root.classList.add("is-ready");
    running = true;
    requestAnimationFrame(tick);
  }
}
