---
title: 星河庭 · 玄月 VFX
category: Unity HDRP 14 实时视觉特效
order: 4
featured: true
role: 特效技术美术 (TA) · HLSL Shader 开发
timeline: "2026.12"
year: "2026"
tools:
  - Unity 2022.3 HDRP 14
  - 12 套自定义 HLSL Shader
  - HDRP CustomPass 后处理
  - VFX Graph & 粒子系统
overview: 基于 Unity 2022.3 HDRP 14 渲染管线打造的双境东方武侠实时战斗特效展示《星河庭 · 玄月》，并同步收录奥术竞技场特效作品《ArcaneRange》。探索在实时帧率下融合水墨韵味、星辰粒子与动作打击感（Hit Feel）的工业级 VFX 管线。
challenge: 在高动态范围 HDRP 管线中，水墨材质极易因曝光与泛光失去浓淡笔触层次；同时多技能连携需要兼顾「素月墨境」与「周天星河」两套领域环境无缝切换、全屏冲击帧（Impact Frame）及运行时网格切割。
solution: 自主编写 12 套 HDRP HLSL Shader（涵盖水墨刀光拖尾、玄墨 Verlet 飘带、星盘法阵、水面反射、天穹漩涡与 CustomPass 屏幕裂纹/黑白冲击帧），结合 18 米程序化水墨游龙、36 柄贝塞尔齐射飞剑阵与实时竹林平面切割，实现 2K 180fps 录制级实机表现。
results: 完整构建可实时操作与自动导演演示的双境 HDRP 工程及《ArcaneRange》奥术法阵演示包，配套 2K60/180fps 实机录屏与技术交接文档，代码归档于 GitHub 私有仓库。
cover: /assets/works/vfx/hero.webp
coverAlt: 星河庭素月墨境实时水墨刀光特效
showcase: /assets/works/vfx/swords.webp
showcaseAlt: 星河庭周天星河卅六飞剑阵列
heroImage: /assets/works/vfx/hero.webp
heroAlt: 星河庭实时视觉特效主视觉
gallery:
  - src: /assets/works/vfx/swords.webp
    alt: 卅六星剑阵实机特效
    caption: 周天星河领域 · 36 柄飞剑星阵孔雀开屏与金紫泛光
  - src: /assets/works/vfx/dragon.webp
    alt: 程序化水墨游龙特效
    caption: 素月墨境 · 18 米 3D 程序化水墨游龙盘旋庭院
  - src: /assets/works/vfx/courtyard.webp
    alt: 星河庭月夜雨巷 HDRP 环境
    caption: HDRP 14 月夜庭院场景 · 湿滑青石水面反射与体积雾氛围
  - src: /assets/works/vfx/ultimate.webp
    alt: 玄月绝式大招冲击帧
    caption: HDRP CustomPass 屏幕后处理 · 绝式斩屏裂纹与高反差冲击帧
  - src: /assets/works/vfx/arcane-burst.webp
    alt: ArcaneRange 奥术法阵爆发特效
    caption: 姊妹项目《ArcaneRange》· 多层旋转奥术符文阵与能量爆发
  - src: /assets/works/vfx/arcane-beam.webp
    alt: ArcaneRange 冰蓝星束定向发射特效
    caption: 姊妹项目《ArcaneRange》· 冰蓝星轨定向射线与地面残余粒子
---
作品涵盖 **Shader 编写、程序化网格生成（刀光/游龙/切片）、镜头震动与分层顿帧（Hitstop）**，系统性展示了实时渲染管线下的技术美术与视效演出能力。
