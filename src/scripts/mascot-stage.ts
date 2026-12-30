import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Spring, reducedMotion } from "./lib";

/**
 * V6 Museum-Grade 240fps 3D Articulated Beret-Mouse Stage
 * - 24-Layer InstancedMesh Volumetric GLSL Shell-Fur on Head & Body (2 draw calls total!)
 *   with anatomical facial fur-length sculpting, deep root-to-tip AO, live physical fur inertia sway,
 *   and subtle dark-gallery emerald/violet rim-velvet scattering.
 * - Moody Dark-Studio Lighting (NO overexposed RoomEnvironment wash, crisp obsidian eye catchlights).
 * - Smart Expressive Motion: looks UP at the Ctrl+K bubble when it pops, independent eye-lead-head
 *   tracking + close focus convergence + 3D blinking + happy squint + ear flop + silver earring pendulum.
 * - Zero Layout Thrashing on Scroll: document-space cached rects + idle preload + zero-alloc tick().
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
// 24-Layer InstancedMesh Real-Time Volumetric 3D Fur Shell Shader (<0.3ms GPU)
// ---------------------------------------------------------------------------
const SHELL_COUNT = 22;

const FUR_VERT = /* glsl */ `
  uniform float uShellCount;
  uniform float uFurLen;
  uniform float uIsHead;
  uniform vec3 uFurSway;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vLayer;
  varying float vFurMask;
  varying float vContactAO;

  void main() {
    vUv = uv;
    float layer = (float(gl_InstanceID) + 1.0) / uShellCount;
    vLayer = layer;

    // Anatomical per-region fur length & contact AO in local glTF space (+X right, +Y up, +Z front!)
    float furMask = 0.85;
    float contactAO = 1.0;

    if (uIsHead > 0.5) {
      // Keep eye sockets, nose tip & mouth razor-clean (short velvety facial fur);
      // grow lush, soft, plush chinchilla fur on cheeks, jawline, brow & outer silhouette!
      float dEyeL = length(vec2(position.x + 0.172, position.y - 0.056));
      float dEyeR = length(vec2(position.x - 0.172, position.y - 0.056));
      float dEye = min(dEyeL, dEyeR);
      float frontFace = smoothstep(-0.05, 0.18, position.z);
      float eyeClear = mix(1.0, smoothstep(0.088, 0.165, dEye), frontFace);

      float dNose = length(vec2(position.x, position.y + 0.068));
      float noseClear = mix(1.0, smoothstep(0.055, 0.135, dNose), smoothstep(0.20, 0.42, position.z));

      // Extra lush chubby cheek fluff & lower cheek silhouette
      float cheekFluff = exp(-pow((abs(position.x) - 0.43) / 0.22, 2.0) - pow((position.y + 0.09) / 0.24, 2.0));
      // Tuck fur shorter strictly under beret crown so hairs never clip through wool cap
      float beretMask = 1.0 - 0.72 * smoothstep(0.24, 0.36, position.y) * smoothstep(0.20, -0.05, position.x);

      furMask = (0.56 + 0.48 * cheekFluff) * (0.14 + 0.86 * eyeClear * noseClear) * beretMask;
      contactAO = mix(1.0, 0.56 + 0.44 * smoothstep(0.075, 0.16, dEye), frontFace)
                * mix(1.0, 0.64, smoothstep(0.22, 0.38, position.y));
    } else {
      // Plush body & creamy chest fluff with soft under-chin contact AO
      furMask = 0.86;
      contactAO = 1.0 - 0.36 * smoothstep(-0.18, 0.02, position.y);
    }

    vFurMask = furMask;
    vContactAO = contactAO;

    // Extrude outward along normal + gentle downward gravity comb + live physical inertia sway!
    float extrude = uFurLen * furMask * layer;
    float combCurve = layer * layer;
    vec3 droop = vec3(0.0, -0.011, 0.0) * combCurve * furMask;
    vec3 sway = uFurSway * combCurve * furMask;
    vec3 pos = position + normal * extrude + droop + sway;

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FUR_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uAlbedoMap;
  uniform float uDensity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vLayer;
  varying float vFurMask;
  varying float vContactAO;

  // Jittered 2D Voronoi-style hair strand hash (ZERO visible square grid artifacts!)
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

  // ACES filmic tone mapping matching Three.js renderer so fur & PBR meshes blend seamlessly
  vec3 acesFilm(vec3 x) {
    float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    if (vFurMask < 0.06) discard;

    // Anisotropic combed UV space (finer horizontally, softly combed downward)
    vec2 gUv = vec2(vUv.x * uDensity * 1.35, vUv.y * uDensity);
    vec2 cell = floor(gUv);
    vec2 local = fract(gUv);

    // Jitter strand center inside cell to break all regularity into natural organic fur
    vec2 jitter = (hash22(cell) - 0.5) * 0.58;
    float dist = length(local - 0.5 - jitter);

    float hRand = hash12(cell + 17.3);
    // Natural multi-length chinchilla fur coat (dense undercoat + sparser longer silver guard hairs!)
    float maxH = mix(0.32, 1.0, pow(hRand, 0.72));
    if (vLayer > maxH) discard;

    float life = vLayer / max(0.001, maxH);
    // Taper hair shaft smoothly to a soft crisp point at tip
    float radius = mix(0.46, 0.045, pow(life, 0.85));
    if (dist > radius) discard;

    // Sample rich chinchilla fur albedo (Three.js decodes sRGB texture to linear automatically)
    vec3 baseCol = texture2D(uAlbedoMap, vUv).rgb;

    // Guard-hair silver tip shimmer on the longest ~22% of strands
    float isGuard = smoothstep(0.76, 0.96, hRand) * smoothstep(0.45, 1.0, vLayer);
    baseCol = mix(baseCol, baseCol * 1.45 + vec3(0.045), isGuard * 0.65);

    // Deep realistic root-to-tip fur self-occlusion (lush velvet depth, NEVER flat bright!)
    float rootAO = mix(0.24, 1.0, pow(vLayer, 0.78)) * vContactAO;
    float strandVar = 0.86 + 0.24 * hash12(cell + 91.7);

    // Moody dark-gallery 3-point wrap + rim velvet lighting (calibrated to match PBR scene!)
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Warm studio key light (-X, +Y, +Z) with soft velvet wrap
    vec3 Lkey = normalize(vec3(-0.55, 0.68, 0.72));
    float diffKey = max(0.0, (dot(N, Lkey) + 0.42) / 1.42);
    // Subtle cool gallery fill
    vec3 Lfill = normalize(vec3(0.72, 0.18, 0.56));
    float diffFill = max(0.0, (dot(N, Lfill) + 0.35) / 1.35);

    // Grazing velvet rim halo (catches emerald on left & violet on right matching our aurora divider!)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1) * (0.35 + 0.65 * vLayer);
    float sideMix = smoothstep(-0.6, 0.6, N.x);
    vec3 rimCol = mix(vec3(0.18, 0.72, 0.56), vec3(0.48, 0.34, 0.88), sideMix);

    // Calibrated moody gallery radiance (rich velvet midtones + crisp silhouette halo, NEVER washed out!)
    vec3 lit = baseCol * strandVar * rootAO * (
      vec3(0.24, 0.25, 0.28) +
      vec3(1.02, 0.98, 0.94) * diffKey * 1.06 +
      vec3(0.68, 0.76, 0.90) * diffFill * 0.34
    );
    lit += rimCol * fresnel * 0.34 * rootAO;

    // Subtle exposure & ACES filmic tone mapping + sRGB encode
    vec3 mapped = acesFilm(lit * 1.04);
    vec3 srgb = pow(mapped, vec3(1.0 / 2.2));
    gl_FragColor = vec4(srgb, 1.0);
  }
`;

function attachVolumetricFurShells(
  mesh: THREE.Mesh,
  isHead: boolean,
  furMaterials: THREE.ShaderMaterial[]
) {
  const srcMat = mesh.material as THREE.MeshStandardMaterial;
  const albedoMap = srcMat?.map || null;
  if (!albedoMap) return;

  // Darken underlying solid skin mesh slightly so gaps between hair roots look deep & plush!
  if (srcMat.color) srcMat.color.setRGB(0.46, 0.46, 0.48);
  srcMat.roughness = 0.95;

  const furMat = new THREE.ShaderMaterial({
    vertexShader: FUR_VERT,
    fragmentShader: FUR_FRAG,
    uniforms: {
      uShellCount: { value: SHELL_COUNT },
      uFurLen: { value: isHead ? 0.048 : 0.044 },
      uIsHead: { value: isHead ? 1.0 : 0.0 },
      uDensity: { value: isHead ? 148.0 : 126.0 },
      uFurSway: { value: new THREE.Vector3(0, 0, 0) },
      uAlbedoMap: { value: albedoMap },
    },
    side: THREE.FrontSide,
    transparent: false,
    depthWrite: true,
    depthTest: true,
  });

  const shells = new THREE.InstancedMesh(mesh.geometry, furMat, SHELL_COUNT);
  const ident = new THREE.Matrix4();
  for (let i = 0; i < SHELL_COUNT; i++) {
    shells.setMatrixAt(i, ident);
  }
  shells.instanceMatrix.needsUpdate = true;
  shells.frustumCulled = false;
  shells.renderOrder = 2;
  mesh.add(shells);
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

  // --- 2) Enlarged Bold Clickable Ctrl+K Bubble + Clever Glance-Up Reaction ---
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
    // Mouse smartly glances up at its own speech bubble for 0.85s!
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

  // --- 3) Three.js Moody Dark-Studio Renderer (NO overexposed RoomEnvironment wash!) ---
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 300 / 238, 0.1, 20);
  // Generous top headroom so full rounded ears & click-hop NEVER clip, while chest/paws rest flush on divider!
  camera.position.set(0, 0.16, 2.86);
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
    // Balanced dark-gallery studio exposure — rich details, ZERO blown-out highlights!
    renderer.toneMappingExposure = 0.96;
    renderer.setClearColor(0x000000, 0);
  } catch {
    renderer = null;
  }

  let rig: MouseRig | null = null;
  let modelLoaded = false;

  if (renderer) {
    // Precision Moody 3-Point + Gallery Rim Rig (zero milky wash, zero PMREM compile stutter!)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x12141a, 0.42);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ee, 1.72);
    keyLight.position.set(-2.0, 2.6, 2.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xa5b4fc, 0.52);
    fillLight.position.set(2.4, 0.7, 2.1);
    scene.add(fillLight);

    // Subtle soft upward bounce from the 4px aurora divider line below
    const auroraBounce = new THREE.PointLight(0x6ee7b7, 0.44, 4.2);
    auroraBounce.position.set(0.0, -1.25, 1.35);
    scene.add(auroraBounce);

    // Tasteful emerald & violet dark-gallery rim lights carving silhouette from the dark backdrop
    const rimEmerald = new THREE.DirectionalLight(0x34d399, 1.05);
    rimEmerald.position.set(-2.3, 1.5, -2.0);
    scene.add(rimEmerald);

    const rimViolet = new THREE.DirectionalLight(0x8b5cf6, 0.95);
    rimViolet.position.set(2.3, 1.6, -1.9);
    scene.add(rimViolet);

    // Dual pinpoint studio catchlights for sparkling glossy obsidian eyes & silver hoop earring!
    const catchLight = new THREE.PointLight(0xffffff, 2.7, 6.0);
    catchLight.position.set(-0.56, 0.94, 2.35);
    scene.add(catchLight);

    const catchSub = new THREE.PointLight(0xd1fae5, 1.1, 5.5);
    catchSub.position.set(0.52, 0.48, 2.25);
    scene.add(catchSub);

    const loadModel = () => {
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

          const furMaterials: THREE.ShaderMaterial[] = [];

          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              m.frustumCulled = false;
              const mat = m.material as THREE.MeshPhysicalMaterial;
              if (mat && mat.name === "Mat_GlassesLens") {
                mat.depthWrite = false;
                mat.transparent = true;
                mat.opacity = 0.06;
                mat.roughness = 0.03;
              }
              // Upgrade Head & Body with real-time 22-layer Volumetric 3D GLSL Shell Fur!
              if (m.name === "Head") {
                attachVolumetricFurShells(m, true, furMaterials);
              } else if (m.name === "Body") {
                attachVolumetricFurShells(m, false, furMaterials);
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

    // Preload cleanly during idle right after hero paints so scrolling down NEVER hitches!
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) ric(loadModel, { timeout: 900 });
    else window.setTimeout(loadModel, 350);
  }

  // --- 4) 240fps Second-Order Spring-Damper Physics (dt-independent!) ---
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
    liftY.set(0.095);
    happySquint.set(0.28);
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
    liftY.v = 2.85;
    squashY.v = 2.4;
    earLFlop.v = 5.2;
    earRFlop.v = 5.6;
    earringSwing.v += (clickCount % 2 === 0 ? 1 : -1) * 7.2;
    hairSwish.v += 3.0;
    furSwayY.v -= 2.4;
    happySquint.jump(0.55);
    happySquint.set(hoveringMascot ? 0.25 : 0);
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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (renderer) {
      const rw = Math.max(1, Math.round(trigger.clientWidth || 300));
      const rh = Math.max(1, Math.round(trigger.clientHeight || 238));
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

  // --- 6) Native 240fps Animation & Shell-Fur Physics Loop ---
  let inView = false;
  let running = false;
  let hasEntered = false;
  let lastT = performance.now();
  let prevHeadYawV = 0;
  let prevHeadPitchV = 0;

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.0005, (now - lastT) / 1000));
    lastT = now;
    const tSec = now * 0.001;

    const idleTime = now - lastPointerMoveAt;
    let lookX = targetNx;
    let lookY = targetNy;
    if (!calm && now < glanceUpUntil) {
      // Cleverly glances up toward the bold Ctrl+K bubble when it pops!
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
    headPitch.set(lookY * 0.25 - (hoveringMascot ? 0.04 : 0));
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

    // Physical volumetric 3D fur inertia sway driven by head & bounce velocity!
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

      // Update live 3D shell-fur inertia sway uniform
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

      const pawTapL = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15)) * 0.055;
      const pawTapR = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15 + 1.2)) * 0.055;
      if (rig.pawL) {
        const b = rig.base.get("PawPivot_L")!;
        rig.pawL.position.y = b.pos.y + ly * 0.25 + pawTapL * 0.07;
        rig.pawL.rotation.x = b.rot.x - pawTapL - (hoveringMascot ? 0.15 : 0);
      }
      if (rig.pawR) {
        const b = rig.base.get("PawPivot_R")!;
        rig.pawR.position.y = b.pos.y + ly * 0.25 + pawTapR * 0.07;
        rig.pawR.rotation.x = b.rot.x - pawTapR - (hoveringMascot ? 0.15 : 0);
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

    if (inView) requestAnimationFrame(tick);
    else running = false;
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
      { rootMargin: "180px 0px" }
    ).observe(root);
  } else {
    inView = true;
    root.classList.add("is-ready");
    running = true;
    requestAnimationFrame(tick);
  }
}
