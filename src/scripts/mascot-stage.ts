import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Spring, reducedMotion } from "./lib";

/**
 * 240fps Real-Time 3D Articulated Beret-Mouse Stage (Blender PBR GLB + Three.js)
 * + Secondary Spring-Damper Physics (ears, silver earring pendulum, hair swish, nose sniff,
 *   real 3D blinking eyelids, spherical eyeball tracking + micro-saccades + close convergence,
 *   breathing torso & ledge-peeking paws, squash-and-stretch click hop)
 * + High-Probability Bold Enlarged Clickable "Ctrl + K" Search Bubble
 * + Zero-Layout-Thrash 10×10px Pixel Grid Cursor Trail
 */
const TRAIL_PALETTE = [
  "#34d399", // emerald
  "#10b981", // deep jade
  "#38bdf8", // sky cyan
  "#6366f1", // indigo
  "#a855f7", // violet
  "#ec4899", // rose
  "#f59e0b", // amber gold
];

interface BubbleOption {
  html: string;
  isCmdk: boolean;
  weight: number;
}

// High-weight (~70%) bold enlarged Ctrl + K search prompts!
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
  base: Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>;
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

  // --- 1) Pixel Sparks Burst around Beret & Ears ---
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

  const showBubble = (forceCmdk = false, durationMs = 4200) => {
    if (!bubble) return;
    // Guarantee Ctrl+K never stays away for long (~70% weighted, forced after 1 non-cmdk)
    const opt = pickWeightedBubble(forceCmdk || nonCmdkStreak >= 1);
    nonCmdkStreak = opt.isCmdk ? 0 : nonCmdkStreak + 1;
    activeBubbleIsCmdk = opt.isCmdk;
    bubble.innerHTML = opt.html;
    bubble.classList.toggle("is-cmdk", opt.isCmdk);
    bubble.classList.add("is-show");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      bubble.classList.remove("is-show");
    }, opt.isCmdk ? Math.max(durationMs, 4600) : 3200);
  };

  bubble?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (activeBubbleIsCmdk) {
      window.dispatchEvent(new CustomEvent("gushu:open-cmdk"));
    } else {
      showBubble(true, 4600);
    }
  });

  // --- 3) Three.js High-Precision 240fps PBR Renderer & Studio Rig ---
  let renderer: THREE.WebGLRenderer | null = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 520 / 390, 0.1, 20);
  // Framed cleanly so paws & chest meet the 4px aurora divider line while beret & ears breathe above!
  camera.position.set(0, 0.12, 2.72);
  camera.lookAt(0, 0.04, 0);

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
    renderer.toneMappingExposure = 1.14;
    renderer.setClearColor(0x000000, 0);
  } catch {
    renderer = null;
  }

  let rig: MouseRig | null = null;
  let modelLoaded = false;

  if (renderer) {
    // Studio softbox PMREM environment (instant procedural generation, zero extra network requests!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.58;
    pmrem.dispose();

    // 5-Point Dark-Luxury Gallery Studio Lighting (matching our Blender AgX render + aurora bounce!)
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x3b4856, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff8f0, 2.35);
    keyLight.position.set(-2.2, 2.8, 3.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.95);
    fillLight.position.set(2.5, 1.0, 2.4);
    scene.add(fillLight);

    // Subtle upward bounce light from the glowing aurora divider bar below the chin!
    const auroraBounce = new THREE.PointLight(0xa7f3d0, 1.15, 5.0);
    auroraBounce.position.set(0.0, -1.35, 1.45);
    scene.add(auroraBounce);

    // Crisp emerald & violet gallery rim lights catching the velvet fur & silver hoop earring
    const rimEmerald = new THREE.DirectionalLight(0x34d399, 1.45);
    rimEmerald.position.set(-2.4, 1.6, -2.1);
    scene.add(rimEmerald);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 1.35);
    rimViolet.position.set(2.4, 1.7, -2.0);
    scene.add(rimViolet);

    // Dedicated crisp catchlight glint directly for the obsidian eyes & glossy glasses!
    const catchLight = new THREE.PointLight(0xffffff, 2.4, 6.0);
    catchLight.position.set(-0.62, 0.96, 2.35);
    scene.add(catchLight);

    const loader = new GLTFLoader();
    loader.load(
      "/assets/site/mascot-mouse.glb",
      (gltf) => {
        const model = gltf.scene;
        // Rest lower torso flush behind the 4px aurora divider while cute paws & face peek cleanly above!
        model.position.set(0, -0.09, 0);
        scene.add(model);

        const base = new Map<string, { pos: THREE.Vector3; rot: THREE.Euler }>();
        const find = (name: string) => {
          const obj = model.getObjectByName(name) || undefined;
          if (obj) {
            base.set(name, { pos: obj.position.clone(), rot: obj.rotation.clone() });
          }
          return obj;
        };

        // Ensure crisp PBR physical rendering on all meshes
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.frustumCulled = false; // always inside tiny mascot canvas -> skips per-frame culling overhead
            const mat = m.material as THREE.MeshPhysicalMaterial;
            if (mat && mat.name === "Mat_GlassesLens") {
              mat.depthWrite = false;
              mat.transparent = true;
              mat.opacity = 0.08;
              mat.roughness = 0.04;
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
        // Render one crisp initial frame immediately
        renderer?.render(scene, camera);
      },
      undefined,
      () => {
        /* graceful fallback if GLB fails */
      }
    );
  }

  // --- 4) 240fps Second-Order Spring-Damper Physics (dt-independent!) ---
  // Head follows cursor with lively natural inertia & micro-overshoot
  const headYaw = new Spring(0, 155, 16, 1.0);
  const headPitch = new Spring(0, 165, 17, 1.0);
  const headRoll = new Spring(0, 120, 14, 1.0);

  // Eyes dart faster than head (authentic biological eye-lead-head motion!)
  const eyeX = new Spring(0, 380, 26, 0.8);
  const eyeY = new Spring(0, 380, 26, 0.8);

  // Secondary overlapping action: ears flop/perk, earring swings like a silver pendulum, hair swishes!
  const earLFlop = new Spring(0, 190, 12, 1.0);
  const earRFlop = new Spring(0, 180, 11.5, 1.0);
  const earringSwing = new Spring(0, 140, 5.2, 1.0); // low damping -> playful metallic dangle!
  const hairSwish = new Spring(0, 170, 11, 1.0);

  // Peek lift & joyous click hop (squash & stretch!)
  const liftY = new Spring(0, 240, 15, 1.0);
  const squashY = new Spring(1, 310, 16, 1.0);
  const happySquint = new Spring(0, 260, 19, 1.0);

  // Autonomous organic behaviors (blinking, saccades, nose sniff, random ear flick!)
  let blinkVal = 0; // 0 = open, 1 = closed
  let blinkPhase = 0; // 0 = idle, 1 = closing, 2 = opening
  let blinkDoublePending = false;
  let nextBlinkAt = performance.now() + 1800;

  let saccadeX = 0;
  let saccadeY = 0;
  let nextSaccadeAt = performance.now() + 1400;

  let sniffEndAt = 0;
  let nextSniffAt = performance.now() + 2600;
  let nextEarTwitchAt = performance.now() + 3800;

  let targetNx = 0;
  let targetNy = 0;
  let hoveringMascot = false;
  let pointerActive = false;
  let lastPointerMoveAt = 0;
  let clickCount = 0;
  let hoverBubbleShown = false;

  trigger.addEventListener("pointerenter", () => {
    hoveringMascot = true;
    liftY.set(0.11); // peeks curiously up over the aurora bar!
    happySquint.set(0.26);
    earLFlop.v += 2.2;
    earRFlop.v += 2.4;
    if (!hoverBubbleShown) {
      hoverBubbleShown = true;
      showBubble(true, 4800); // bold Ctrl+K prompt greets user on first hover!
    }
  });
  trigger.addEventListener("pointerleave", () => {
    hoveringMascot = false;
    liftY.set(0);
    happySquint.set(0);
  });

  trigger.addEventListener("click", () => {
    clickCount += 1;
    // Joyous Pixar squash-and-stretch hop + ear perk + earring jingle + sparks!
    liftY.v = 3.1;
    squashY.v = 2.6;
    earLFlop.v = 5.4;
    earRFlop.v = 5.8;
    earringSwing.v += (clickCount % 2 === 0 ? 1 : -1) * 7.5;
    hairSwish.v += 3.2;
    happySquint.jump(0.55);
    happySquint.set(hoveringMascot ? 0.25 : 0);
    // Quick joyful blink
    blinkPhase = 1;
    blinkDoublePending = false;
    spawnSparks(14);
    showBubble(false, 4600);
  });

  // --- 5) Zero-Layout-Thrash Cached Rects & 10×10px Pixel Grid Trail ---
  const CELL = 10;
  const trailCtx = trailCanvas?.getContext("2d") ?? null;
  let cw = 0;
  let ch = 0;
  let trailDirty = false;
  const cells = new Map<string, TrailCell>();
  let lastGx = -999;
  let lastGy = -999;
  let colorCursor = 0;

  // Cached bounding boxes updated ONLY on resize / scroll (NEVER per pointermove / rAF!)
  let trigCx = 0;
  let trigCy = 0;
  let trailRect = { left: 0, top: 0, width: 0, height: 0 };

  const updateCachedRects = () => {
    const mr = trigger.getBoundingClientRect();
    trigCx = mr.left + mr.width * 0.5;
    trigCy = mr.top + mr.height * 0.58;
    if (trailCanvas) {
      const tr = trailCanvas.getBoundingClientRect();
      trailRect.left = tr.left;
      trailRect.top = tr.top;
      trailRect.width = tr.width;
      trailRect.height = tr.height;
    }
  };

  const resizeAll = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Resize 3D mascot renderer
    if (renderer) {
      const rw = Math.max(1, Math.round(trigger.clientWidth || 260));
      const rh = Math.max(1, Math.round(trigger.clientHeight || 195));
      renderer.setPixelRatio(dpr);
      renderer.setSize(rw, rh, false);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
    }
    // Resize 2D pixel trail canvas
    if (trailCanvas && trailCtx && trailCanvas.parentElement) {
      const r = trailCanvas.parentElement.getBoundingClientRect();
      cw = Math.max(1, Math.round(r.width));
      ch = Math.max(1, Math.round(r.height));
      trailCanvas.width = Math.round(cw * dpr);
      trailCanvas.height = Math.round(ch * dpr);
      trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    updateCachedRects();
  };

  let scrollRectRaf = 0;
  const onScrollCache = () => {
    if (scrollRectRaf) return;
    scrollRectRaf = requestAnimationFrame(() => {
      scrollRectRaf = 0;
      if (inView) updateCachedRects();
    });
  };
  window.addEventListener("scroll", onScrollCache, { passive: true });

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

    const dx = e.clientX - trigCx;
    const dy = e.clientY - trigCy;
    targetNx = Math.max(-1, Math.min(1, dx / Math.max(240, window.innerWidth * 0.34)));
    targetNy = Math.max(-1, Math.min(1, dy / Math.max(210, window.innerHeight * 0.36)));

    if (!calm && trailCanvas && gridZone) {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("[data-pano-stage]")) return;
      const lx = e.clientX - trailRect.left;
      const ly = e.clientY - trailRect.top;
      if (lx >= 0 && lx <= trailRect.width && ly >= 0 && ly <= trailRect.height) {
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

  // --- 6) Unified Native-Refresh-Rate (240fps+) Animation Loop ---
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

    // 1. Lively Idle Curiosity when cursor hasn't moved recently (never sits like a dead statue!)
    const idleTime = now - lastPointerMoveAt;
    let lookX = targetNx;
    let lookY = targetNy;
    if (!calm && (!pointerActive || idleTime > 4200)) {
      const blend = !pointerActive ? 1 : Math.min(1, (idleTime - 4200) / 1800);
      const wanderX = Math.sin(tSec * 0.85) * 0.36 + Math.sin(tSec * 0.31) * 0.16;
      const wanderY = Math.cos(tSec * 0.62) * 0.18 - 0.05;
      lookX = lookX * (1 - blend) + wanderX * blend;
      lookY = lookY * (1 - blend) + wanderY * blend;
    }

    // 2. Micro-saccades (quick realistic eye glances)
    if (!calm && now >= nextSaccadeAt) {
      saccadeX = (Math.random() - 0.5) * 0.16;
      saccadeY = (Math.random() - 0.5) * 0.10;
      nextSaccadeAt = now + 1100 + Math.random() * 2400;
    }

    // 3. Autonomous Natural 3D Blinking (fast close ~75ms, organic open ~125ms, occasional double blink!)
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

      // 4. Periodic adorable nose sniff & random curious ear twitch!
      if (now >= nextSniffAt) {
        sniffEndAt = now + 420;
        nextSniffAt = now + 3400 + Math.random() * 4200;
      }
      if (now >= nextEarTwitchAt) {
        if (Math.random() < 0.5) earLFlop.v += 2.9;
        else earRFlop.v += 2.9;
        nextEarTwitchAt = now + 3200 + Math.random() * 4500;
      }
    }

    // 5. Step all 2nd-order physics springs (internally sub-stepped at 240Hz -> identical feel at any Hz!)
    const curiousTilt = hoveringMascot ? 0.11 * Math.sin(tSec * 2.4) : 0;
    headYaw.set(lookX * 0.44);
    headPitch.set(lookY * 0.26 - (hoveringMascot ? 0.05 : 0));
    headRoll.set(-lookX * 0.15 + curiousTilt);

    eyeX.set(lookX * 0.36 + saccadeX);
    eyeY.set(lookY * 0.24 + saccadeY);

    const hy = headYaw.step(dt);
    const hp = headPitch.step(dt);
    const hr = headRoll.step(dt);
    const ex = eyeX.step(dt);
    const ey = eyeY.step(dt);

    // Derive head angular acceleration to drive secondary overlapping physics!
    const headAccX = (headYaw.v - prevHeadYawV) / dt;
    const headAccY = (headPitch.v - prevHeadPitchV) / dt;
    prevHeadYawV = headYaw.v;
    prevHeadPitchV = headPitch.v;

    // Ears react with elastic lag + perk up eagerly on hover
    const earBasePerk = hoveringMascot ? 0.12 : 0;
    earLFlop.set(earBasePerk - headYaw.v * 0.08 + headPitch.v * 0.06);
    earRFlop.set(earBasePerk + headYaw.v * 0.08 + headPitch.v * 0.06);
    const eL = earLFlop.step(dt);
    const eR = earRFlop.step(dt);

    // Silver earring swings physically like a miniature metallic pendulum!
    earringSwing.v += Math.max(-18, Math.min(18, -headAccX * 0.018)) * dt * 60;
    const swing = Math.max(-0.65, Math.min(0.65, earringSwing.step(dt)));

    // Hair tuft gently swishes against head velocity
    hairSwish.set(-headYaw.v * 0.07 - headAccY * 0.002);
    const hSw = hairSwish.step(dt);

    const ly = liftY.step(dt);
    const sqY = Math.max(0.86, Math.min(1.16, squashY.step(dt)));
    const sqXZ = 1 / Math.sqrt(sqY); // volume-preserving squash & stretch!
    const squint = happySquint.step(dt);

    // 6. Apply articulated pose to the 3D Blender Mouse Rig & Render at 240fps!
    if (rig && modelLoaded && renderer) {
      const breath = calm ? 0 : Math.sin(tSec * 2.15);
      const breathSlow = calm ? 0 : Math.sin(tSec * 1.1);

      // Root vertical peek + subtle breathing + Pixar squash-and-stretch hop
      rig.root.position.y = -0.09 + ly + breath * 0.014;
      rig.root.position.x = hy * 0.055;
      rig.root.scale.set(sqXZ, sqY, sqXZ);

      if (rig.body) {
        const b = rig.base.get("Body")!;
        rig.body.rotation.y = b.rot.y + hy * 0.24;
        rig.body.rotation.z = b.rot.z + hr * 0.22;
      }

      if (rig.headRig) {
        const b = rig.base.get("HeadRig")!;
        rig.headRig.rotation.y = b.rot.y + hy;
        rig.headRig.rotation.x = b.rot.x + hp + breath * 0.022;
        rig.headRig.rotation.z = b.rot.z + hr + breathSlow * 0.018;
      }

      // Independent 3D spherical eye rotation + subtle cute close-focus convergence when hovered!
      const conv = hoveringMascot ? 0.065 : 0;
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

      // Real 3D eyelids: blink + look-down droop + happy smile squint!
      const droop = Math.max(0, ey) * 0.28;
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
        rig.lidLL.rotation.x = b.rot.x - Math.min(1, blinkVal + squint * 0.48) * Math.abs(b.rot.x);
      }
      if (rig.lidRL) {
        const b = rig.base.get("Eyelid_R_Lower")!;
        rig.lidRL.rotation.x = b.rot.x - Math.min(1, blinkVal + squint * 0.48) * Math.abs(b.rot.x);
      }

      // Expressive springy ears + metallic swinging earring + hair swish
      if (rig.earL) {
        const b = rig.base.get("EarPivot_L")!;
        rig.earL.rotation.z = b.rot.z + eL * 0.22 + breath * 0.015;
        rig.earL.rotation.x = b.rot.x - eL * 0.14;
      }
      if (rig.earR) {
        const b = rig.base.get("EarPivot_R")!;
        rig.earR.rotation.z = b.rot.z - eR * 0.22 - breath * 0.015;
        rig.earR.rotation.x = b.rot.x - eR * 0.14;
      }
      if (rig.earringR) {
        const b = rig.base.get("EarringPivot_R")!;
        rig.earringR.rotation.z = b.rot.z + swing;
        rig.earringR.rotation.x = b.rot.x + Math.abs(swing) * 0.15;
      }
      if (rig.hair) {
        const b = rig.base.get("HairPivot")!;
        rig.hair.rotation.z = b.rot.z + hSw * 0.45 + breath * 0.018;
      }
      if (rig.beret) {
        const b = rig.base.get("BeretPivot")!;
        rig.beret.rotation.z = b.rot.z + hSw * 0.12;
      }

      // Adorable periodic sniff-sniff nose twitch + whisker quiver!
      const sniffing = now < sniffEndAt;
      const sniffWave = sniffing ? Math.sin(tSec * 44) : 0;
      if (rig.nose) {
        const b = rig.base.get("NosePivot")!;
        rig.nose.position.y = b.pos.y + sniffWave * 0.008;
        rig.nose.rotation.x = b.rot.x + sniffWave * 0.12;
      }
      if (rig.whiskersL) {
        const b = rig.base.get("Whiskers_L")!;
        rig.whiskersL.rotation.z = b.rot.z + sniffWave * 0.065 + breath * 0.018;
      }
      if (rig.whiskersR) {
        const b = rig.base.get("Whiskers_R")!;
        rig.whiskersR.rotation.z = b.rot.z - sniffWave * 0.065 - breath * 0.018;
      }

      // Little pink paws gently tapping/resting on the aurora ledge & rising excitedly on hover/hop!
      const pawTapL = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15)) * 0.06;
      const pawTapR = calm ? 0 : Math.max(0, Math.sin(tSec * 2.15 + 1.2)) * 0.06;
      if (rig.pawL) {
        const b = rig.base.get("PawPivot_L")!;
        rig.pawL.position.y = b.pos.y + ly * 0.25 + pawTapL * 0.08;
        rig.pawL.rotation.x = b.rot.x - pawTapL - (hoveringMascot ? 0.16 : 0);
      }
      if (rig.pawR) {
        const b = rig.base.get("PawPivot_R")!;
        rig.pawR.position.y = b.pos.y + ly * 0.25 + pawTapR * 0.08;
        rig.pawR.rotation.x = b.rot.x - pawTapR - (hoveringMascot ? 0.16 : 0);
      }

      renderer.render(scene, camera);
    }

    // 7. Draw 10×10px fading pixel trail ONLY when dirty (0 CPU work when empty!)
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
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeAll).observe(root);
  }
  window.addEventListener("resize", resizeAll, { passive: true });

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          updateCachedRects();
          if (!hasEntered) {
            hasEntered = true;
            root.classList.add("is-ready");
            window.setTimeout(() => spawnSparks(12), 260);
            // Automatically greet the visitor with the bold enlarged Ctrl + K search bubble!
            window.setTimeout(() => {
              if (inView) showBubble(true, 5200);
            }, 950);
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
