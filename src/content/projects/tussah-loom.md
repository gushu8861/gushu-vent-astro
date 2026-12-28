---
title: WebGL2 参数化织造交互系统
category: WebGL2 GLSL · Three.js 实时生成艺术
order: 5
featured: true
role: 独立视觉、交互与全栈图形开发
timeline: "2026.12"
year: "2026"
tools:
  - WebGL2 五层 GLSL Shader
  - Three.js & Postprocessing
  - React / TypeScript / Electron
  - WIF 1.1 提花织机数据直出
overview: 基于 WebGL2 与 Three.js 独立研发的参数化丝绸纹样生成与 3D 展陈交互系统。将传统柞蚕丝绸的天然竹节纤维光学特征与非遗几何母题转化为 29 维参数化基因空间，实现零外网依赖的实时编织、对称绘制与工业级提花文件直出。
challenge: 需在纯代码离线运行环境内，同时实现丝绸表面的各向异性光泽模拟、湿绸毛细渗透动态染色、8 重实时对称绘制、3D 垂纱物理展厅，并打通面向真实电子提花织机的标准数据导出格式。
solution: 经过三轮交互减法重构，建立「引导生成 → 参数工坊与实时育种 → Three.js 3D 垂纱光影展厅」三幕体验；单一 WebGL2 管线完成 SDF 母题、对称构成、工艺变形、织造竹节与丝光五层着色，集成 4.5× 微距检视、离线 QR 基因码与 WIF 1.1 / 24 位 BMP 意匠图导出。
results: 交付 100% 离线运行的 Windows 独立桌面客户端与 Web 版本、54 组馆藏参数标本库及全套展陈视觉系统。
cover: /assets/works/tussah/interface.webp
coverAlt: WebGL2 参数化织造交互系统实时界面
showcase: /assets/works/tussah/application.webp
showcaseAlt: Three.js 丝绸材质物理仿真与实体衍生展示
heroImage: /assets/works/tussah/interface.webp
heroAlt: WebGL2 参数化织造交互系统主视觉
gallery:
  - src: /assets/works/tussah/interface.webp
    alt: WebGL2 实时参数化织造工坊界面
    caption: 实时参数工坊 · 29 维纹样基因控制、四季色轮、4.5× 微距镜与 8× 对称绘制
  - src: /assets/works/tussah/atlas.webp
    alt: 54 组参数化丝绸纹样基因图谱
    caption: 生成式纹样图谱 · 基于 SDF 与对称算法衍生的 54 组传统纹样数字标本
  - src: /assets/works/tussah/application.webp
    alt: Three.js 3D 垂纱装置与实体衍生表现
    caption: 3D 展陈与实体落地 · Three.js 丝绸垂幔光影装置及周边包装延展
  - src: /assets/works/tussah/architecture.webp
    alt: WebGL2 五层着色器技术架构图
    caption: 底层图形管线 · WebGL2 五层实时着色架构与 WIF 1.1 提花织机对接链路
  - src: /assets/works/tussah/research.webp
    alt: 丝绸纤维光学与 OKLCH 色彩体系研究
    caption: 色彩与材质研究 · 基于 OKLCH 感知均匀空间构建的东方丝绸色票体系
---
系统探索了「**WebGL2 底层着色器 × 传统工艺参数化建模 × 现代纺织工业数据直出**」的完整创意技术闭环。
