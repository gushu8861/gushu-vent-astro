export interface ShowreelItem {
  id: string;
  title: string;
  category: string;
  duration: string;
  tech: string[];
  description: string;
  video: string;
  poster: string;
  hasAudio?: boolean;
  projectHref?: string;
}

export interface ComparePair {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  beforeSrc: string;
  beforeLabel: string;
  afterSrc: string;
  afterLabel: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export const SHOWREEL_ITEMS: ShowreelItem[] = [
  {
    id: "reel-hdrp-vfx",
    title: "Unity HDRP 14 实时刀光与飞剑阵列特效",
    category: "实时 VFX · HLSL",
    duration: "00:10",
    tech: ["Unity HDRP 14", "12 套 HLSL Shader", "CustomPass 后处理"],
    description: "实机录屏剪辑：水墨刀光拖尾与 36 单位贝塞尔齐射飞剑阵列，展示高帧率 HDR 泛光、空间扭曲与打击顿帧。",
    video: "/assets/videos/vfx-hdrp-reel.mp4",
    poster: "/assets/videos/vfx-hdrp-poster.webp",
    projectHref: "/projects/xinghe-vfx",
  },
  {
    id: "reel-webgl2-loom",
    title: "WebGL2 参数化丝绸织造与 3D 展陈系统",
    category: "WebGL2 · Three.js",
    duration: "00:12",
    tech: ["WebGL2 GLSL", "Three.js", "Electron 离线端"],
    description: "实机运行演示：29 维参数化基因实时驱动丝绸各向异性丝光、对称绘制与 3D 物理垂纱展厅（含原创配乐）。",
    video: "/assets/videos/webgl2-loom-reel.mp4",
    poster: "/assets/videos/webgl2-loom-poster.webp",
    hasAudio: true,
    projectHref: "/projects/tussah-loom",
  },
  {
    id: "reel-webgl2-tide",
    title: "WebGL2 实时生态潮汐流体与生物发光着色器",
    category: "WebGL2 · 流体仿真",
    duration: "00:11",
    tech: ["WebGL2 GLSL", "水文盐度驱动", "生物发光着色"],
    description: "实机运行演示：熔金落日至蓝眼泪生物发光态的实时切换，展示潮汐分形脉络、粒子飞鸟与零延迟参数调校。",
    video: "/assets/videos/webgl2-tide-reel.mp4",
    poster: "/assets/videos/webgl2-tide-poster.webp",
    projectHref: "/projects/webgl-interactive-matrix",
  },
  {
    id: "reel-guofeng-game",
    title: "Unity 2.5D 国风节气物候交互与场景演出实录",
    category: "Unity · 国风交互",
    duration: "00:10",
    tech: ["Unity 2022.3", "节气气象粒子", "东方像素美术"],
    description: "2K 高帧率实机截取：展现江南春谷花瓣飘落、飞鸟动态路径、水上乌篷船与朱金亭台光影交互流程。",
    video: "/assets/videos/guofeng-game-reel.mp4",
    poster: "/assets/videos/guofeng-game-poster.webp",
    projectHref: "/projects/jingzhe",
  },
  {
    id: "reel-flower-interactive",
    title: "Arduino 传感 × Processing 实时水墨花卉交互",
    category: "传感交互 · 生成艺术",
    duration: "00:11",
    tech: ["Processing 4", "Arduino 传感器", "实时粒子视差"],
    description: "实体温湿度与旋钮传感驱动的水墨花卉实时绽放影像装置，展示粒子花粉流场、景深层次与东方留白构图。",
    video: "/assets/videos/interactive-flower-reel.mp4",
    poster: "/assets/videos/interactive-flower-poster.webp",
    projectHref: "/lab",
  },
  {
    id: "reel-lacquer-fluid",
    title: "Processing 实时流体漂漆生成交互系统",
    category: "流体仿真 · 数字工艺",
    duration: "00:11",
    tech: ["Processing 4", "实时流体纹理", "Arduino 旋钮联动"],
    description: "模拟传统大漆入水扩散与漂漆纹理的实时交互可视化系统，支持硬件旋钮控制流体扰动与色带交融。",
    video: "/assets/videos/interactive-lacquer-reel.mp4",
    poster: "/assets/videos/interactive-lacquer-poster.webp",
    projectHref: "/lab",
  },
];

export const COMPARE_PAIRS: ComparePair[] = [
  {
    id: "cmp-vault-scheme",
    label: "空间双配色方案",
    title: "Blender 8K 同壳体旗舰空间 · 翠绿明净 vs 暖橙木韵",
    subtitle: "同一建筑结构壳体下的两套完整材质灯光提案，拖动中轴即可实时比对空间氛围、反射质感与色彩情绪。",
    beforeSrc: "/assets/panoramas/vault-emerald-preview.webp",
    beforeLabel: "方案 A · 翠绿明净",
    afterSrc: "/assets/panoramas/vault-amber-preview.webp",
    afterLabel: "方案 B · 暖橙木韵",
    ctaLabel: "进入 720° 同位全景切换",
    ctaHref: "/panorama?scene=vault-emerald",
  },
  {
    id: "cmp-hdrp-vfx",
    label: "HDRP 实时渲染对比",
    title: "Unity HDRP 14 · 基础月夜环境 vs 36 飞剑全特效渲染",
    subtitle: "对比纯环境光照与叠加自定义 HLSL 剑阵粒子、星盘着色器及 HDR 泛光后的实时视觉冲击力提升。",
    beforeSrc: "/assets/works/vfx/courtyard.webp",
    beforeLabel: "基础 HDRP 环境光照",
    afterSrc: "/assets/works/vfx/swords.webp",
    afterLabel: "全特效 + HLSL 剑阵",
    ctaLabel: "查看 HDRP 特效案例",
    ctaHref: "/projects/xinghe-vfx",
  },
  {
    id: "cmp-millet-unbox",
    label: "商业礼盒开箱对照",
    title: "高端商业礼盒设计 · 朱红烫金立体外观 vs 俯拍开箱五袋内构",
    subtitle: "展示从外盒结构烫金版画到内部五袋分装、原木量勺与随盒食谱卡的一体化商业包装落地细节。",
    beforeSrc: "/assets/works/brand/millet-red-hero.webp",
    beforeLabel: "礼盒立体外观",
    afterSrc: "/assets/works/brand/millet-red-open.webp",
    afterLabel: "开箱内构陈列",
    ctaLabel: "查看品牌与包装全案",
    ctaHref: "/projects/brand-visuals",
  },
  {
    id: "cmp-pack-colorway",
    label: "商业包装配色对照",
    title: "高端商业包装视觉 · 朱红金箔 vs 深翠鎏金延展",
    subtitle: "同一视觉构图骨架在不同品牌情绪色系下的延展落地对比，方便企业客户在提案阶段直观决策。",
    beforeSrc: "/assets/works/brand/lotus-pack-red.webp",
    beforeLabel: "提案 A · 朱红金箔",
    afterSrc: "/assets/works/brand/lotus-pack-green.webp",
    afterLabel: "提案 B · 深翠鎏金",
    ctaLabel: "查看品牌与包装全案",
    ctaHref: "/projects/brand-visuals",
  },
];

export const RESUME_DATA = {
  headline: "数字媒体技术美术 · 3D 空间全景 · 实时交互与商业视觉",
  summary:
    "深耕数字媒体艺术与实时图形工程的跨界创作者。兼具商业视觉审美与全栈技术落地能力，覆盖 Blender 4K/8K 720° 空间全景与会展特装表现、Unity URP/HDRP 3D 游戏与 HLSL 实时特效、Unreal Engine 5.7 C++ 原型、WebGL2 / Three.js 流体与无人机编队仿真，以及 Python + FunASR ONNX + FFmpeg AI 视频自动化工具研发。",
  metrics: [
    { value: "11", label: "线上 4K/8K 720° 全景机位" },
    { value: "10+", label: "完整跨领域落地案例" },
    { value: "6", label: "组实机动态视频演示" },
    { value: "12", label: "自研 HDRP HLSL 着色器" },
  ],
  skills: [
    {
      group: "3D 空间表现与 720° 全景",
      level: 94,
      items: ["Blender 5.0 Cycles", "4K/8K 等距圆柱全景", "商业展厅与宴会空间", "企业会展特装", "PBR 材质与体积布光"],
    },
    {
      group: "实时引擎 · 游戏与 VFX",
      level: 90,
      items: ["Unity 2022.3 URP / HDRP 14", "HLSL 自定义着色器", "CustomPass 屏幕后处理", "Unreal Engine 5.7 C++ / Lumen", "360° 球面重力与战斗系统"],
    },
    {
      group: "前端图形 · AI 工具与硬件联动",
      level: 88,
      items: ["WebGL2 GLSL / Three.js", "Astro / TypeScript / Electron", "Python / PyQt / FunASR ONNX / FFmpeg", "Processing 4 生成艺术", "Arduino 串口 / UDP 跨端通信"],
    },
    {
      group: "商业品牌包装与实体工艺",
      level: 86,
      items: ["Photoshop / Illustrator 印前规范", "高端礼盒与农产品包装全案", "活动主视觉 KV 与展墙导视", "影棚商业静物布光", "掐丝珐琅与铜版金属手作"],
    },
  ],
  engineeringHighlights: [
    {
      title: "AI 知识类视频自动剪辑桌面系统（V3.0）",
      stack: "Python 3.12 · PyQt Studio · FunASR ONNX · FFmpeg · 多 Agent 协议",
      desc: "独立研发离线便携版智能剪辑桌面软件：集成 Paraformer-zh + FSMN-VAD 字词时间戳、10ms 波形去气口精校、动态 BGM 闪避、多平台合规门禁与机器硬检自动返修链路。",
    },
    {
      title: "零依赖 WebGL 720° 全景漫游引擎（本站核心）",
      stack: "TypeScript · WebGL Fragment Ray Projection · Progressive WebP",
      desc: "自研等距圆柱球面光线投影引擎，内置热点漫游、小行星/鱼眼实时变形、FOV 雷达罗盘、曝光焦距微调、自动巡游导览与任意视角高清截图/深链接分享。",
    },
    {
      title: "Unreal Engine 5.7 C++ / Lumen 东方动作肉鸽原型",
      stack: "UE 5.7 C++ · Lumen 动态全局光照 · 招式乘区架构",
      desc: "探索 UE5 C++ 动作战斗机制与多流派乘区构筑公式（泼花/拍花联动引爆、精准弹反窗口、子弹时间与 3 阶段 Boss 状态机）。",
    },
  ],
};
