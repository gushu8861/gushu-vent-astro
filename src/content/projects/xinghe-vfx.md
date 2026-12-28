---
title: Unity HDRP 实时视觉特效
category: HDRP 14 · HLSL 自定义着色器与粒子演出
order: 4
featured: true
role: 特效技术美术 (TA) · HLSL Shader 开发
timeline: "2026.12"
year: "2026"
tools:
  - Unity 2022.3 HDRP 14
  - 12 套自定义 HLSL Shader
  - HDRP CustomPass 后处理
  - VFX Graph & 程序化网格
overview: 基于 Unity 2022.3 HDRP 14 渲染管线打造的高帧率实时战斗视觉特效体系，同步涵盖东方水墨/星轨双领域剑术特效与几何法阵能量爆发演示。聚焦实时帧率下的 Shader 定制、空间打击感与镜头演出节奏。
challenge: 在高动态范围 HDRP 管线中，水墨笔触材质极易因 HDR 泛光与色调映射失去浓淡层次；同时多技能连携要求在双套光照领域之间实时切换，并兼顾全屏冲击帧后处理与运行时网格切割的性能开销。
solution: 自主编写 12 套 HDRP HLSL Shader（涵盖剑骨实时采样刀光拖尾、Verlet 物理飘带、星盘法阵、水面反射、天穹漩涡与 CustomPass 屏幕裂纹/高反差冲击帧），结合 18 米程序化龙形轨迹、36 单位贝塞尔齐射飞剑阵列及实时网格切割，实现 2K 高帧率实机渲染。
results: 沉淀完整的 HDRP 14 实时特效工程、可复用 HLSL 着色器库、自动镜头导演系统与 2K 高帧率实机录屏展示。
cover: /assets/works/vfx/hero.webp
coverAlt: Unity HDRP 14 水墨剑术实时刀光视觉特效
showcase: /assets/works/vfx/swords.webp
showcaseAlt: Unity HDRP 36 单位飞剑阵列粒子与法阵光效
heroImage: /assets/works/vfx/hero.webp
heroAlt: Unity HDRP 实时视觉特效实机画面
gallery:
  - src: /assets/works/vfx/swords.webp
    alt: 36 单位飞剑阵列与星盘法阵特效
    caption: 群体粒子与阵列编排 · 36 单位贝塞尔齐射轨迹与金紫 HDR 泛光
  - src: /assets/works/vfx/dragon.webp
    alt: 程序化 3D 水墨龙形粒子轨迹
    caption: 程序化网格驱动 · 18 米 3D 实时水墨动态轨迹与空间体积光效
  - src: /assets/works/vfx/courtyard.webp
    alt: Unity HDRP 月夜庭院湿滑路面环境渲染
    caption: HDRP 14 环境管线 · 湿滑石面镜面反射、暖光灯笼与体积雾照明
  - src: /assets/works/vfx/ultimate.webp
    alt: HDRP CustomPass 全屏斩击冲击帧
    caption: HDRP CustomPass 后处理 · 全屏斩击裂纹与高反差打击冲击帧
  - src: /assets/works/vfx/arcane-burst.webp
    alt: 多层几何符文法阵能量爆发特效
    caption: 法阵着色器体系 · 多层 UV 旋转几何符文与范围能量爆发演出
  - src: /assets/works/vfx/arcane-beam.webp
    alt: 定向能量光束与地面残余粒子特效
    caption: 定向光束特效 · 高能射线着色器、空间扭曲与地面余烬粒子
---
作品系统覆盖 **HLSL 着色器编写、程序化网格生成、CustomPass 屏幕后处理与分层顿帧打击感**，呈现游戏与互动影像领域的实时技术美术能力。
