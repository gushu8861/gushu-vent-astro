---
title: 山茧 · 柞蚕织造
category: WebGL2 参数化非遗交互系统
order: 5
featured: true
role: 独立视觉、交互与全栈图形开发
timeline: "2026.12"
year: "2026"
tools:
  - WebGL2 五层 GLSL Shader
  - Three.js & Postprocessing
  - React / TypeScript / Electron
  - WIF 1.1 提花织机导出
overview: 《山茧 · TUSSAH GENOME LOOM》是面向辽宁丹东、岫岩非遗柞蚕丝绸与满族纹样打造的参数化生成与沉浸式交互艺术系统（v3.0 展厅版）。将 300 年野放柞蚕纤维的天然竹节肌理与满族剪纸、刺绣母题转译为可实时编织、育种与 3D 展陈的「数字基因织机」。
challenge: 如何在零外网、纯代码驱动的离线客户端内，同时呈现真实丝绸的各向异性光学光泽、湿绸毛细渗透染色、8 重对称盘金绣绘以及工业级提花点纸图直出，并让非专业观众在 30 秒内无需教程即能沉浸上手。
solution: 经过 V1 → V2 → V3 三轮设计迭代，将界面收束为「一·破茧 → 二·化锦 → 三·登堂」三幕长卷：单一 WebGL2 着色器完成 SDF 母题、对称构成、工艺变形、织造竹节与丝光五层渲染；在 Three.js 展厅中构建《五幕垂纱》背光光影装置，并支持 4K PNG、SVG、离线 QR 钤印卡及工业 WIF 1.1 / 24 位 BMP 意匠图一键导出。
results: 交付 100% 离线运行的 Windows 独立桌面端应用与 Web 版、54 款馆藏纹样基因库、6 张高清展陈展板、85 秒原创五声配乐演示视频与完整答辩交付体系。
cover: /assets/works/tussah/hero.webp
coverAlt: 山茧柞蚕丝绸参数化交互系统主展板
showcase: /assets/works/tussah/interface.webp
showcaseAlt: 山茧实时织造工坊与参数交互界面
heroImage: /assets/works/tussah/hero.webp
heroAlt: 山茧参数化非遗交互主视觉
gallery:
  - src: /assets/works/tussah/interface.webp
    alt: 山茧交互界面与八重盘金绣
    caption: 实时交互工坊 · 29 维基因空间、四季轮盘、4.5× 微距镜与 8× 对称盘金笔
  - src: /assets/works/tussah/atlas.webp
    alt: 山茧馆藏纹样图谱标本
    caption: 藏珍阁 54 款纹样基因图谱 · 满族剪纸、盘长绣与柞蚕眼斑转译
  - src: /assets/works/tussah/application.webp
    alt: 山茧文创衍生品与实体落地效果
    caption: 实体落地应用 · 丝巾、礼盒包装与展厅垂幔的暗奢质感延展
  - src: /assets/works/tussah/architecture.webp
    alt: 山茧技术架构与五层着色器管线
    caption: 系统架构 · WebGL2 五层着色器管线与 WIF 1.1 提花织机工业对接
  - src: /assets/works/tussah/research.webp
    alt: 辽宁柞蚕地域文化与色彩体系调研
    caption: 地域文化调研 · 锁定 7 枚来自柞林与柞蚕丝的 OKLCH 感知均匀色票
---
从文化考据、色票建构到 GLSL 图形学底层编写，《山茧》探索了「**非遗传统工艺 × 生成式交互艺术 × 现代纺织工业直出**」的完整可能。
