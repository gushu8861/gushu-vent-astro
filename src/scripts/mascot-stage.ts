import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { Spring, reducedMotion } from "./lib";

/**
 * V11 Collectible-Grade 120fps 3D Creative-Director Mouse Stage
 * - Zero-Dough Studio Sculpt: 1536px 23-step silky chinchilla fur + real CC0 Poly Haven
 *   herringbone tweed newsboy cap + solid sculpted 3D espresso hair curls + ribbed-knit
 *   charcoal designer sweater with emerald studio pin & cuff accents + peeking paws!
 * - Cinema-Grade WebGL PBR (Three.js r188):
 *   - AgX Tone Mapping (1:1 match with Blender 5.0 AgX color science)
 *   - Real CC0 Poly Haven `studio_small_02` Dark Studio Softbox HDRI Reflections
 *   - Real-Time 1024px PCFSoftShadowMap Self-Shadowing (visor -> brow, glasses -> cheeks, chin -> sweater!)
 *   - Physical Charlie-Sheen velvet microfiber scattering on fur, ears, tweed & ribbed knit
 *   - Optical Iridescent Anti-Reflective Coating on Wayfarer glasses lenses
 *   - Live Interactive Aurora Ledge Bounce Light syncing subtly with cursor X across the aurora divider!
 * - Clean 120fps Frame Pacing + Document-Space Cached Rects (ZERO getBoundingClientRect on scroll!)
 */
const TRAIL_PALETTE = [
  "#6D9F82",
  "#8EC2A3",
  "#56846B",
  "#C9A46B",
  "#B59461",
  "#476C58",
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
    html: `<span>光标划过下方网格，留下铜绿与年轮琥珀轨迹 ✦</span>`,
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
  base: Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>;
}

/** Upgrade a MeshStandardMaterial from GLTF into a full MeshPhysicalMaterial preserving all maps. */
function upgradeToPhysical(
  src: THREE.Material | THREE.Material[]
): THREE.MeshPhysicalMaterial | null {
  const mat = Array.isArray(src) ? src[0] : src;
  if (!mat) return null;
  if ((mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
    return mat as THREE.MeshPhysicalMaterial;
  }
  const std = mat as THREE.MeshStandardMaterial;
  const phys = new THREE.MeshPhysicalMaterial({
    name: std.name,
    color: std.color?.clone() ?? new THREE.Color(0xffffff),
    map: std.map ?? null,
    normalMap: std.normalMap ?? null,
    normalScale: std.normalScale?.clone() ?? new THREE.Vector2(1, 1),
    roughnessMap: std.roughnessMap ?? null,
    metalnessMap: std.metalnessMap ?? null,
    aoMap: std.aoMap ?? null,
    roughness: std.roughness ?? 0.7,
    metalness: std.metalness ?? 0.0,
    transparent: std.transparent,
    opacity: std.opacity,
    side: std.side,
    depthWrite: std.depthWrite,
  });
  std.dispose();
  return phys;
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

  // --- 3) Three.js r188 Cinema-Grade PBR Renderer + AgX + Soft Shadows + CC0 Studio HDRI ---
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(27.5, 300 / 242, 0.1, 20);
  // Crisp hero framing: generous top headroom for newsboy cap & cupped ears, rosy paws flush on aurora bar!
  camera.position.set(0, 0.145, 2.86);
  camera.lookAt(0, 0.085, 0);

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas3d,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
  } catch {
    renderer = null;
  }

  let rig: MouseRig | null = null;
  let modelLoaded = false;
  let auroraBounce: THREE.PointLight | null = null;
  const auroraColor = new THREE.Color(0x6d9f82);
  const cLeft = new THREE.Color(0x56846b);   // Patina moss left side of divider
  const cMid = new THREE.Color(0x8ec2a3);    // Celadon mist center of divider
  const cRight = new THREE.Color(0xc9a46b);  // Growth-ring amber right side of divider

  if (renderer) {
    // Real CC0 Poly Haven `studio_small_02` Dark Studio Softbox HDRI for genuine curved specular reflections!
    const loadEnv = () => {
      if (!renderer) return;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      new RGBELoader().load(
        "/assets/site/studio-dark.hdr",
        (hdrTex) => {
          const envRT = pmrem.fromEquirectangular(hdrTex);
          scene.environment = envRT.texture;
          scene.environmentIntensity = 0.78;
          if (scene.environmentRotation) {
            scene.environmentRotation.set(0.08, Math.PI * 0.30, 0);
          }
          hdrTex.dispose();
          pmrem.dispose();
          if (modelLoaded) renderer?.render(scene, camera);
        },
        undefined,
        () => pmrem.dispose()
      );
    };

    // --- 4-Point Collectible Showcase Studio Lighting Rig (High-Contrast Sculptural Chiaroscuro) ---
    // 1) Controlled studio hemisphere wrap (deep velvet shadows, zero chalky washout!)
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x10131c, 0.34);
    scene.add(hemi);

    // 2) Warm-White Softbox Main Key Light with Ultra-Crisp 1024px PCFSoftShadowMap!
    const keyLight = new THREE.DirectionalLight(0xfff6eb, 2.38);
    keyLight.position.set(-1.72, 2.40, 2.70);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.8;
    keyLight.shadow.camera.far = 7.5;
    keyLight.shadow.camera.left = -0.92;
    keyLight.shadow.camera.right = 0.92;
    keyLight.shadow.camera.top = 0.95;
    keyLight.shadow.camera.bottom = -0.85;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.015;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    // 3) Refined Cool Studio Fill (sculptural key-to-fill ratio -> crisp 3D depth on cheeks & sweater ribs!)
    const fillLight = new THREE.DirectionalLight(0xcfe4ff, 0.50);
    fillLight.position.set(2.40, 0.72, 2.10);
    scene.add(fillLight);

    // 4) Crisp Cool-Silver Hair & Edge Rim Light (carves dark cap, ears & ribbed shoulders sharply off #111!)
    const rimSilver = new THREE.DirectionalLight(0xe6eef8, 2.18);
    rimSilver.position.set(-0.25, 2.25, -2.40);
    scene.add(rimSilver);

    // 5) Subtle Side Accent Kickers matching Gushu Patina-Moss & Growth-Ring Amber palette
    const rimEmerald = new THREE.DirectionalLight(0x6d9f82, 0.54);
    rimEmerald.position.set(-2.5, 0.85, -1.55);
    scene.add(rimEmerald);

    const rimViolet = new THREE.DirectionalLight(0xc9a46b, 0.48);
    rimViolet.position.set(2.5, 0.95, -1.55);
    scene.add(rimViolet);

    // 6) Live Interactive Patina-Amber Ledge Bounce Light kissing rosy paws & knitted cuffs!
    auroraBounce = new THREE.PointLight(0x6d9f82, 0.86, 2.5, 2.0);
    auroraBounce.position.set(0, -0.56, 0.86);
    scene.add(auroraBounce);

    // 7) Single Crisp Studio Pinpoint Catchlight for living obsidian eyes & glossy glasses!
    const catchLight = new THREE.PointLight(0xffffff, 3.1, 6.0);
    catchLight.position.set(-0.56, 0.96, 2.42);
    scene.add(catchLight);

    const loadModel = () => {
      loadEnv();
      const loader = new GLTFLoader();
      loader.load(
        "/assets/site/mascot-mouse.glb",
        (gltf) => {
          const model = gltf.scene;
          model.position.set(0, -0.055, 0);
          scene.add(model);

          const base = new Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>();
          const find = (name: string) => {
            const obj = model.getObjectByName(name) || undefined;
            if (obj) base.set(name, { pos: obj.position.clone(), rot: obj.rotation.clone() });
            return obj;
          };

          // Upgrade every mesh to optical MeshPhysicalMaterial + tuned self-shadowing!
          const maxAniso = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 4);

          model.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh) return;
            const m = child as THREE.Mesh;
            m.frustumCulled = false;

            const phys = upgradeToPhysical(m.material);
            if (!phys) return;
            m.material = phys;

            // Boost texture sharpness on grazing angles (herringbone cap, ribbed knit, silky fur!)
            for (const tex of [phys.map, phys.normalMap, phys.roughnessMap]) {
              if (tex) {
                tex.anisotropy = maxAniso;
                tex.needsUpdate = true;
              }
            }

            // Default crisp shadow participation
            m.castShadow = true;
            m.receiveShadow = true;

            switch (phys.name) {
              case "Mat_HeadFur": {
                // Velvety Charlie-Sheen Chinchilla Microfiber Scattering (rich tonal depth, ZERO dough!)
                phys.color.setHex(0xe8edf4);
                phys.roughness = 0.88;
                phys.sheen = 1.0;
                phys.sheenRoughness = 0.40;
                phys.sheenColor = new THREE.Color(0xdbe8f8);
                phys.normalScale.set(0.32, 0.32);
                phys.envMapIntensity = 0.42;
                break;
              }
              case "Mat_Ear": {
                // Warm milky-peach subsurface inner ear glow
                phys.color.setHex(0xfce1dc);
                phys.roughness = 0.72;
                phys.sheen = 0.76;
                phys.sheenRoughness = 0.44;
                phys.sheenColor = new THREE.Color(0xffd2cc);
                phys.emissive = new THREE.Color(0x3c1216);
                phys.emissiveIntensity = 0.18;
                phys.normalScale.set(0.24, 0.24);
                phys.envMapIntensity = 0.38;
                break;
              }
              case "Mat_BeretTweed": {
                // Deep tailored charcoal CC0 Poly Haven Herringbone Wool — rich matte weave contrast!
                phys.color.setHex(0xc4cbd6);
                phys.roughness = 0.93;
                phys.sheen = 0.56;
                phys.sheenRoughness = 0.68;
                phys.sheenColor = new THREE.Color(0x5b6475);
                phys.normalScale.set(1.85, 1.85);
                phys.envMapIntensity = 0.42;
                break;
              }
              case "Mat_CapTrim": {
                phys.roughness = 0.78;
                phys.sheen = 0.38;
                phys.sheenColor = new THREE.Color(0x475569);
                phys.envMapIntensity = 0.48;
                break;
              }
              case "Mat_Hair3D": {
                // Silky Pixar sculpted espresso curls catching broad curved studio hair sheen!
                phys.roughness = 0.34;
                phys.clearcoat = 0.58;
                phys.clearcoatRoughness = 0.22;
                phys.sheen = 0.42;
                phys.sheenRoughness = 0.42;
                phys.sheenColor = new THREE.Color(0x8c6452);
                phys.normalScale.set(1.05, 1.05);
                phys.envMapIntensity = 1.2;
                m.castShadow = false; // Avoid dark shadow blotch onto right inner ear!
                break;
              }
              case "Mat_SweaterKnit": {
                // Deep midnight charcoal-slate ribbed knit studio sweater with unmistakable 3D rib relief!
                phys.color.setHex(0xd0d7e3);
                phys.roughness = 0.95;
                phys.sheen = 0.72;
                phys.sheenRoughness = 0.64;
                phys.sheenColor = new THREE.Color(0x5c6880);
                phys.normalScale.set(1.95, 1.95);
                phys.envMapIntensity = 0.38;
                break;
              }
              case "Mat_EmeraldAccent": {
                // Refined celadon-patina enamel studio lapel gem & cuff accent matching Gushu brand!
                phys.color.setHex(0x6d9f82);
                phys.roughness = 0.14;
                phys.metalness = 0.22;
                phys.clearcoat = 1.0;
                phys.clearcoatRoughness = 0.05;
                phys.emissive = new THREE.Color(0x2f5e46);
                phys.emissiveIntensity = 0.42;
                phys.envMapIntensity = 2.0;
                break;
              }
              case "Mat_Eye": {
                // Living wet cornea with razor-sharp curved HDRI studio catchlights!
                phys.roughness = 0.015;
                phys.clearcoat = 1.0;
                phys.clearcoatRoughness = 0.01;
                phys.ior = 1.48;
                phys.reflectivity = 1.0;
                phys.envMapIntensity = 2.35;
                m.castShadow = false;
                m.receiveShadow = false;
                m.renderOrder = 2;
                break;
              }
              case "Mat_GlassesOmbre": {
                // High-gloss beveled piano-black -> crystal-clear designer acetate frames!
                phys.transparent = true;
                phys.depthWrite = false;
                phys.roughness = 0.035;
                phys.clearcoat = 1.0;
                phys.clearcoatRoughness = 0.015;
                phys.ior = 1.52;
                phys.envMapIntensity = 2.15;
                m.castShadow = true;
                m.receiveShadow = false;
                m.renderOrder = 5;
                break;
              }
              case "Mat_GlassesLens": {
                // Optical Crystal Lenses with authentic Iridescent Anti-Reflective emerald/violet sheen!
                phys.transparent = true;
                phys.depthWrite = false;
                phys.opacity = 0.085;
                phys.roughness = 0.016;
                phys.clearcoat = 1.0;
                phys.clearcoatRoughness = 0.01;
                phys.iridescence = 0.65;
                phys.iridescenceIOR = 1.38;
                phys.iridescenceThicknessRange = [180, 440];
                phys.envMapIntensity = 2.4;
                m.castShadow = false;
                m.receiveShadow = false;
                m.renderOrder = 6;
                break;
              }
              case "Mat_Silver": {
                // Polished sterling silver hoop, glasses rivets & studio pin bezel!
                phys.metalness = 1.0;
                phys.roughness = 0.09;
                phys.clearcoat = 0.45;
                phys.clearcoatRoughness = 0.06;
                phys.envMapIntensity = 2.5;
                break;
              }
              case "Mat_Nose": {
                // True sRGB->Linear warm satin blush-pink heart nose (NO chalky linear washout!)
                phys.color.setRGB(0.95, 0.56, 0.60, THREE.SRGBColorSpace);
                phys.roughness = 0.30;
                phys.clearcoat = 0.48;
                phys.clearcoatRoughness = 0.18;
                phys.sheen = 0.38;
                phys.sheenColor = new THREE.Color(0xffc7ce);
                phys.envMapIntensity = 1.05;
                break;
              }
              case "Mat_Paw": {
                // True sRGB->Linear rosy blush-pink peeking paws (warm & lifelike, NOT white!)
                phys.color.setRGB(0.96, 0.64, 0.67, THREE.SRGBColorSpace);
                phys.roughness = 0.46;
                phys.clearcoat = 0.18;
                phys.clearcoatRoughness = 0.32;
                phys.sheen = 0.45;
                phys.sheenColor = new THREE.Color(0xffd0d6);
                phys.envMapIntensity = 0.72;
                break;
              }
              case "Mat_Nail": {
                phys.color.setRGB(0.96, 0.85, 0.85, THREE.SRGBColorSpace);
                phys.roughness = 0.18;
                phys.clearcoat = 0.80;
                phys.clearcoatRoughness = 0.08;
                phys.envMapIntensity = 1.25;
                break;
              }
              case "Mat_Whisker": {
                phys.transparent = true;
                phys.opacity = 0.80;
                phys.color.setHex(0xf1f5f9);
                phys.emissive = new THREE.Color(0x64748b);
                phys.emissiveIntensity = 0.38;
                phys.roughness = 0.28;
                m.castShadow = false;
                m.receiveShadow = false;
                m.renderOrder = 4;
                break;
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
    liftY.set(0.075);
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
    liftY.v = 2.45;
    squashY.v = 2.2;
    earLFlop.v = 5.0;
    earRFlop.v = 5.4;
    earringSwing.v += (clickCount % 2 === 0 ? 1 : -1) * 7.2;
    hairSwish.v += 3.0;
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
    // Crisp 2.0 DPR on tiny 300x242 mascot canvas (zero shell fur -> razor-sharp Retina detail at 120fps!)
    const dpr3d = Math.min(window.devicePixelRatio || 1, 2.0);
    const dprTrail = Math.min(window.devicePixelRatio || 1, 1.5);
    if (renderer) {
      const rw = Math.max(1, Math.round(trigger.clientWidth || 300));
      const rh = Math.max(1, Math.round(trigger.clientHeight || 242));
      renderer.setPixelRatio(dpr3d);
      renderer.setSize(rw, rh, false);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
    }
    if (trailCanvas && trailCtx && trailCanvas.parentElement) {
      const r = trailCanvas.parentElement.getBoundingClientRect();
      cw = Math.max(1, Math.round(r.width));
      ch = Math.max(1, Math.round(r.height));
      trailCanvas.width = Math.round(cw * dprTrail);
      trailCanvas.height = Math.round(ch * dprTrail);
      trailCtx.setTransform(dprTrail, 0, 0, dprTrail, 0, 0);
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

  // --- 6) Clean 120fps Animation & Optical Reflection Loop ---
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
    headYaw.set(lookX * 0.44);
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

    const ly = liftY.step(dt);
    const sqY = Math.max(0.88, Math.min(1.14, squashY.step(dt)));
    const sqXZ = 1 / Math.sqrt(sqY);
    const squint = happySquint.step(dt);

    // Subtle live Aurora Ledge bounce light shifts softly across emerald -> cyan -> violet with gaze!
    if (auroraBounce) {
      const u = Math.max(0, Math.min(1, (lookX + 1) * 0.5));
      if (u < 0.5) auroraColor.copy(cLeft).lerp(cMid, u * 2);
      else auroraColor.copy(cMid).lerp(cRight, (u - 0.5) * 2);
      auroraBounce.color.copy(auroraColor);
      auroraBounce.position.x = lookX * 0.45;
      auroraBounce.intensity = hoveringMascot ? 1.18 : 0.85;
    }

    if (rig && modelLoaded && renderer) {
      const breath = calm ? 0 : Math.sin(tSec * 2.15);
      const breathSlow = calm ? 0 : Math.sin(tSec * 1.1);

      rig.root.position.y = -0.055 + ly + breath * 0.011;
      rig.root.position.x = hy * 0.045;
      rig.root.scale.set(sqXZ, sqY, sqXZ);

      if (rig.body) {
        const b = rig.base.get("Body")!;
        rig.body.rotation.y = b.rot.y + hy * 0.22;
        rig.body.rotation.z = b.rot.z + hr * 0.18;
      }

      if (rig.headRig) {
        const b = rig.base.get("HeadRig")!;
        rig.headRig.rotation.y = b.rot.y + hy;
        rig.headRig.rotation.x = b.rot.x + hp + breath * 0.018;
        rig.headRig.rotation.z = b.rot.z + hr + breathSlow * 0.015;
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
        rig.hair.rotation.z = b.rot.z + hSw * 0.36 + breath * 0.014;
      }
      if (rig.beret) {
        const b = rig.base.get("BeretPivot")!;
        rig.beret.rotation.z = b.rot.z + hSw * 0.10;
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

      // Cute peeking paws stay planted cleanly near the aurora ledge while pressing gently on hover/breath!
      const pawTapL = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15)) * 0.04;
      const pawTapR = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15 + 1.2)) * 0.04;
      if (rig.pawL) {
        const b = rig.base.get("PawPivot_L")!;
        rig.pawL.position.y = b.pos.y - ly * 0.32 + pawTapL * 0.05;
        rig.pawL.rotation.x = b.rot.x + pawTapL * 0.8 + (hoveringMascot ? 0.10 : 0);
      }
      if (rig.pawR) {
        const b = rig.base.get("PawPivot_R")!;
        rig.pawR.position.y = b.pos.y - ly * 0.32 + pawTapR * 0.05;
        rig.pawR.rotation.x = b.rot.x + pawTapR * 0.8 + (hoveringMascot ? 0.10 : 0);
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
