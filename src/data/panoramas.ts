export interface PanoramaHotspot {
  id: string;
  type: "scene" | "info";
  yaw: number; // degrees (-180..180)
  pitch: number; // degrees (-85..85)
  label: string;
  targetSceneId?: string;
  targetYaw?: number;
  targetPitch?: number;
  detail?: string;
}

export interface PanoramaScene {
  id: string;
  venueId: string;
  venueName: string;
  title: string;
  subtitle: string;
  year: string;
  sourceSpec: string;
  preview: string;
  highRes: string;
  thumb: string;
  initialYaw: number;
  initialPitch: number;
  initialFov: number;
  hotspots: PanoramaHotspot[];
}

export interface PanoramaVenue {
  id: string;
  name: string;
  tag: string;
  summary: string;
  defaultSceneId: string;
}

export const PANORAMA_VENUES: PanoramaVenue[] = [
  {
    id: "lotus",
    name: "荷花品牌宴会厅",
    tag: "3 机位漫游",
    summary: "Blender Cycles 渲染的沉浸式森林荷花品牌宴会与品鉴空间，支持入口席间、中央大厅与月洞主舞台三点无缝漫游。",
    defaultSceneId: "lotus-center",
  },
  {
    id: "jinye",
    name: "金叶吉祥体验馆",
    tag: "8K 源图 · 2 机位",
    summary: "深胡桃木、白大理石与拉丝鎏金阶梯中岛结合的现代轻奢烟酒茶旗舰体验空间。",
    defaultSceneId: "jinye-island",
  },
  {
    id: "warmwood",
    name: "新中式暖木展厅",
    tag: "8K 源图 · 3 机位",
    summary: "暖木饰面、黄铜波纹艺术背景墙与环形精品酒廊构成的新中式名烟名酒旗舰展厅。",
    defaultSceneId: "warmwood-counter",
  },
  {
    id: "guochao",
    name: "国潮烟酒茶专卖",
    tag: "5K 源图",
    summary: "朱砂红与翡翠绿撞色的新中式商业零售空间，结合金色浮雕主题墙与品茗区。",
    defaultSceneId: "guochao-store",
  },
  {
    id: "vault",
    name: "拱顶天窗旗舰店",
    tag: "双配色方案切换",
    summary: "弧形采光天窗架构下的现代旗舰空间，支持「翠绿明净」与「暖橙木韵」两套配色方案实时同位切换。",
    defaultSceneId: "vault-emerald",
  },
];

export const PANORAMA_SCENES: PanoramaScene[] = [
  // === Venue 1: 荷花品牌宴会厅 (3-node walkthrough) ===
  {
    id: "lotus-center",
    venueId: "lotus",
    venueName: "荷花品牌宴会厅",
    title: "荷花宴会厅 · 中央全景",
    subtitle: "森林树拱、荷叶伞阵与月洞旋转楼梯主舞台",
    year: "2026",
    sourceSpec: "Blender Cycles · 4K 2:1 等距圆柱",
    preview: "/assets/panoramas/lotus-center-preview.webp",
    highRes: "/assets/panoramas/lotus-center-4k.webp",
    thumb: "/assets/panoramas/lotus-center-thumb.webp",
    initialYaw: 0,
    initialPitch: -2,
    initialFov: 74,
    hotspots: [
      {
        id: "lotus-c-to-stage",
        type: "scene",
        yaw: 0,
        pitch: -5,
        label: "前往 · 主舞台阶梯视角",
        targetSceneId: "lotus-stage",
        targetYaw: 180,
        targetPitch: -2,
      },
      {
        id: "lotus-c-to-entry",
        type: "scene",
        yaw: 178,
        pitch: -6,
        label: "返回 · 入口席间视角",
        targetSceneId: "lotus-entry",
        targetYaw: 0,
        targetPitch: -2,
      },
      {
        id: "lotus-c-info-canopy",
        type: "info",
        yaw: -26,
        pitch: 28,
        label: "荷叶伞阵与飞鸟吊饰",
        detail: "顶部采用参数化分布的巨幅荷叶伞与粉荷灯笼，配合白色纸鸢飞鸟与珠帘垂幕，营造通透梦幻的「荷塘林境」顶面层次。",
      },
      {
        id: "lotus-c-info-stage",
        type: "info",
        yaw: 14,
        pitch: 6,
        label: "月洞木环旋转主舞台",
        detail: "以多层同心发光木环构成月洞门式主视觉背景，衔接白色弧形阶梯，强化品牌发布会与宴会入场的仪式焦点。",
      },
    ],
  },
  {
    id: "lotus-stage",
    venueId: "lotus",
    venueName: "荷花品牌宴会厅",
    title: "荷花宴会厅 · 舞台阶梯视角",
    subtitle: "立于主舞台阶梯回望全厅穹顶、水晶珠帘与宴席阵列",
    year: "2026",
    sourceSpec: "Blender Cycles · 4K 2:1 等距圆柱",
    preview: "/assets/panoramas/lotus-stage-preview.webp",
    highRes: "/assets/panoramas/lotus-stage-4k.webp",
    thumb: "/assets/panoramas/lotus-stage-thumb.webp",
    initialYaw: 180,
    initialPitch: -4,
    initialFov: 76,
    hotspots: [
      {
        id: "lotus-s-to-center",
        type: "scene",
        yaw: 180,
        pitch: -8,
        label: "步入 · 中央宴席通道",
        targetSceneId: "lotus-center",
        targetYaw: 180,
        targetPitch: -2,
      },
      {
        id: "lotus-s-info-arch",
        type: "info",
        yaw: 145,
        pitch: 18,
        label: "珠光有机树干拱柱",
        detail: "定制雕塑感珍珠白仿生树枝立柱与真实绿植垂挂融合，配合暖冷双色氛围灯光柔化大型宴会厅的柱体压迫感。",
      },
    ],
  },
  {
    id: "lotus-entry",
    venueId: "lotus",
    venueName: "荷花品牌宴会厅",
    title: "荷花宴会厅 · 入口席间视角",
    subtitle: "宾客入场第一视角，近览青花荷韵桌花与纵深轴线",
    year: "2026",
    sourceSpec: "Blender Cycles · 4K 2:1 等距圆柱",
    preview: "/assets/panoramas/lotus-entry-preview.webp",
    highRes: "/assets/panoramas/lotus-entry-4k.webp",
    thumb: "/assets/panoramas/lotus-entry-thumb.webp",
    initialYaw: 0,
    initialPitch: -2,
    initialFov: 74,
    hotspots: [
      {
        id: "lotus-e-to-center",
        type: "scene",
        yaw: 2,
        pitch: -4,
        label: "前行 · 中央全景机位",
        targetSceneId: "lotus-center",
        targetYaw: 0,
        targetPitch: -2,
      },
      {
        id: "lotus-e-info-table",
        type: "info",
        yaw: -42,
        pitch: -18,
        label: "青花荷韵餐台细节",
        detail: "中式青花瓷瓶搭配荷叶荷花桌艺、晶透杯具与白瓷餐盘，在近景展现 PBR 材质反射与暖光漫射质感。",
      },
    ],
  },

  // === Venue 2: 金叶吉祥体验馆 (8K 2-node walkthrough) ===
  {
    id: "jinye-island",
    venueId: "jinye",
    venueName: "金叶吉祥体验馆",
    title: "金叶吉祥 · 鎏金中岛展区",
    subtitle: "胡桃木陈列墙、白色大理石与弧形拉丝黄铜阶梯展台",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/jinye-island-preview.webp",
    highRes: "/assets/panoramas/jinye-island-4k.webp",
    thumb: "/assets/panoramas/jinye-island-thumb.webp",
    initialYaw: 10,
    initialPitch: -4,
    initialFov: 75,
    hotspots: [
      {
        id: "jinye-i-to-rec",
        type: "scene",
        yaw: -125,
        pitch: -6,
        label: "前往 · 入口接待前台",
        targetSceneId: "jinye-reception",
        targetYaw: 20,
        targetPitch: -3,
      },
      {
        id: "jinye-i-info-island",
        type: "info",
        yaw: 18,
        pitch: -14,
        label: "弧形鎏金阶梯中岛",
        detail: "流线型拉丝香槟金阶梯展岛陈列高端礼盒与青瓷器皿，与顶面巨型圆形灯膜形成上下呼应的空间雕塑中心。",
      },
    ],
  },
  {
    id: "jinye-reception",
    venueId: "jinye",
    venueName: "金叶吉祥体验馆",
    title: "金叶吉祥 · 入口接待前台",
    subtitle: "弧形白石前台与通透玻璃幕墙动线引导",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/jinye-reception-preview.webp",
    highRes: "/assets/panoramas/jinye-reception-4k.webp",
    thumb: "/assets/panoramas/jinye-reception-thumb.webp",
    initialYaw: 15,
    initialPitch: -3,
    initialFov: 75,
    hotspots: [
      {
        id: "jinye-r-to-island",
        type: "scene",
        yaw: 48,
        pitch: -5,
        label: "步入 · 鎏金中岛展区",
        targetSceneId: "jinye-island",
        targetYaw: 10,
        targetPitch: -4,
      },
      {
        id: "jinye-r-info-desk",
        type: "info",
        yaw: -15,
        pitch: -12,
        label: "弧形双材质接待台",
        detail: "哑光爵士白石材与深色胡桃木格栅拼接，内置隐藏暖色洗墙灯带，兼顾迎宾礼仪与收银动线。",
      },
    ],
  },

  // === Venue 3: 新中式暖木展厅 (8K 3-node walkthrough) ===
  {
    id: "warmwood-counter",
    venueId: "warmwood",
    venueName: "新中式暖木展厅",
    title: "暖木旗舰厅 · 弧形主展台",
    subtitle: "金色丝带浮雕形象墙、阶梯木质柜台与暖光酒廊",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/warmwood-counter-preview.webp",
    highRes: "/assets/panoramas/warmwood-counter-4k.webp",
    thumb: "/assets/panoramas/warmwood-counter-thumb.webp",
    initialYaw: 0,
    initialPitch: -3,
    initialFov: 75,
    hotspots: [
      {
        id: "ww-c-to-gal",
        type: "scene",
        yaw: -145,
        pitch: -6,
        label: "前往 · 精品酒廊陈列区",
        targetSceneId: "warmwood-gallery",
        targetYaw: 10,
        targetPitch: -3,
      },
      {
        id: "ww-c-to-side",
        type: "scene",
        yaw: 125,
        pitch: -6,
        label: "前往 · 侧厅展岛通道",
        targetSceneId: "warmwood-side",
        targetYaw: -15,
        targetPitch: -3,
      },
      {
        id: "ww-c-info-relief",
        type: "info",
        yaw: 5,
        pitch: 8,
        label: "黄铜丝带艺术背景墙",
        detail: "以流动的金色金属丝带浮雕作为收银台主视觉背墙，在暖白洗墙灯光下形成温润克制的新中式格调。",
      },
    ],
  },
  {
    id: "warmwood-gallery",
    venueId: "warmwood",
    venueName: "新中式暖木展厅",
    title: "暖木旗舰厅 · 精品酒廊陈列区",
    subtitle: "中庭黑曜阶梯展岛与环绕式背光酒柜",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/warmwood-gallery-preview.webp",
    highRes: "/assets/panoramas/warmwood-gallery-4k.webp",
    thumb: "/assets/panoramas/warmwood-gallery-thumb.webp",
    initialYaw: 12,
    initialPitch: -3,
    initialFov: 75,
    hotspots: [
      {
        id: "ww-g-to-cnt",
        type: "scene",
        yaw: 35,
        pitch: -5,
        label: "前往 · 弧形主展台",
        targetSceneId: "warmwood-counter",
        targetYaw: 0,
        targetPitch: -3,
      },
      {
        id: "ww-g-to-side",
        type: "scene",
        yaw: -80,
        pitch: -6,
        label: "前往 · 侧厅展岛通道",
        targetSceneId: "warmwood-side",
        targetYaw: 0,
        targetPitch: -3,
      },
    ],
  },
  {
    id: "warmwood-side",
    venueId: "warmwood",
    venueName: "新中式暖木展厅",
    title: "暖木旗舰厅 · 侧厅展岛通道",
    subtitle: "双黑色阶梯中岛与纵深橱窗空间透视",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/warmwood-side-preview.webp",
    highRes: "/assets/panoramas/warmwood-side-4k.webp",
    thumb: "/assets/panoramas/warmwood-side-thumb.webp",
    initialYaw: -10,
    initialPitch: -3,
    initialFov: 75,
    hotspots: [
      {
        id: "ww-s-to-cnt",
        type: "scene",
        yaw: -48,
        pitch: -5,
        label: "返回 · 弧形主展台",
        targetSceneId: "warmwood-counter",
        targetYaw: 0,
        targetPitch: -3,
      },
      {
        id: "ww-s-to-gal",
        type: "scene",
        yaw: 82,
        pitch: -5,
        label: "前往 · 精品酒廊陈列区",
        targetSceneId: "warmwood-gallery",
        targetYaw: 12,
        targetPitch: -3,
      },
    ],
  },

  // === Venue 4: 国潮红绿烟酒茶专卖 ===
  {
    id: "guochao-store",
    venueId: "guochao",
    venueName: "国潮烟酒茶专卖",
    title: "国潮烟酒茶专卖 · 室内全景",
    subtitle: "朱砂红与翡翠绿新中式拱顶空间与金色烟叶浮雕墙",
    year: "2026",
    sourceSpec: "Blender Cycles · 5K 源图优化 4K",
    preview: "/assets/panoramas/guochao-store-preview.webp",
    highRes: "/assets/panoramas/guochao-store-4k.webp",
    thumb: "/assets/panoramas/guochao-store-thumb.webp",
    initialYaw: 0,
    initialPitch: -2,
    initialFov: 76,
    hotspots: [
      {
        id: "gc-info-leaf",
        type: "info",
        yaw: 4,
        pitch: 8,
        label: "金色烟叶浮雕主背墙",
        detail: "结合「烟酒茶专卖」品牌识别，在收银弧台后方打造立体鎏金叶片肌理浮雕，配合朱红漆面与翠绿饰条强化记忆点。",
      },
      {
        id: "gc-info-tea",
        type: "info",
        yaw: -115,
        pitch: -12,
        label: "实木茶艺品鉴区",
        detail: "预留独立茶桌与接待席位，将传统零售终端升级为可停留、可洽谈的复合体验店型。",
      },
    ],
  },

  // === Venue 5: 拱顶天窗旗舰店 (Dual-colorway comparison switcher) ===
  {
    id: "vault-emerald",
    venueId: "vault",
    venueName: "拱顶天窗旗舰店",
    title: "拱顶旗舰店 · 翠绿明净方案",
    subtitle: "拱形天窗自然漫射照明 × 翡翠绿门头 × 红木玻璃展岛",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/vault-emerald-preview.webp",
    highRes: "/assets/panoramas/vault-emerald-4k.webp",
    thumb: "/assets/panoramas/vault-emerald-thumb.webp",
    initialYaw: 8,
    initialPitch: -2,
    initialFov: 75,
    hotspots: [
      {
        id: "vault-e-to-a",
        type: "scene",
        yaw: 24,
        pitch: 4,
        label: "同位切换 · 暖橙木韵配色方案",
        targetSceneId: "vault-amber",
        targetYaw: 8,
        targetPitch: -2,
      },
      {
        id: "vault-e-info-sky",
        type: "info",
        yaw: -18,
        pitch: 34,
        label: "弧形软膜天窗穹顶",
        detail: "大尺度弧形发光天窗均匀模拟柔和自然天光，减少玻璃展柜眩光，让木质与绿色饰面呈现干净的通透质感。",
      },
    ],
  },
  {
    id: "vault-amber",
    venueId: "vault",
    venueName: "拱顶天窗旗舰店",
    title: "拱顶旗舰店 · 暖橙木韵方案",
    subtitle: "同构空间第二视觉提案 · 陶土暖橙与温润木饰面",
    year: "2026",
    sourceSpec: "Blender Cycles · 8K 源图优化 4K",
    preview: "/assets/panoramas/vault-amber-preview.webp",
    highRes: "/assets/panoramas/vault-amber-4k.webp",
    thumb: "/assets/panoramas/vault-amber-thumb.webp",
    initialYaw: 8,
    initialPitch: -2,
    initialFov: 75,
    hotspots: [
      {
        id: "vault-a-to-e",
        type: "scene",
        yaw: 24,
        pitch: 4,
        label: "同位切换 · 翠绿明净配色方案",
        targetSceneId: "vault-emerald",
        targetYaw: 8,
        targetPitch: -2,
      },
      {
        id: "vault-a-info-scheme",
        type: "info",
        yaw: -24,
        pitch: 2,
        label: "双套色彩提案对照",
        detail: "在完全一致的建筑壳体下为客户提供「暖橙木韵」与「翠绿明净」双色系 720° 全景比选，帮助现场快速定案。",
      },
    ],
  },
];

export function getScenesByVenue(venueId: string) {
  return PANORAMA_SCENES.filter((s) => s.venueId === venueId);
}
