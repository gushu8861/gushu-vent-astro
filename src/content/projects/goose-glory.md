---
title: 基于 Unity 制作的 3D 肉鸽游戏
category: Unity URP · 360° 球面重力与动作构筑
order: 2
featured: true
role: 独立系统设计 · Unity 程序与美术整合
timeline: 2026.11 – 12
year: "2026"
tools:
  - Unity 2022.3 URP
  - C# 玩法与战斗框架
  - 360° 球面重力控制
  - 3D 全息 Shader UI
overview: 基于 Unity 2022.3 URP 管线独立开发的第三人称 3D 太空飞行肉鸽游戏。项目打通从星港整备、喷气升空、星际航道高速巡航到大气俯冲着陆的跨尺度场景切换，玩家可在多颗完整球面星球上展开 360° 无死角弹幕战斗与局内流派卡包构筑。
challenge: 传统平面场景架构难以承载「轨道飞行 → 大气层俯冲 → 球面地形战斗」的无缝过渡；同时需要在稳定帧率下保证角色法线朝向、第三人称跟随相机与敌群寻路在 360° 球体表面平滑响应且不产生视角抖动。
solution: 基于球心引力场自研 360° 球面重力控制器与四元数姿态插值系统，实现跨星球跃迁与地表着陆的连续衔接；构建星港、冰霜、炽焰与碎裂星球等多套生态关卡，并结合自定义 Shader 打造 3D 镭射卡包开卡与三选一肉鸽构筑系统。
results: 完成涵盖多星球无缝飞行、360° 球面战斗循环、卡包构筑与多生态探索的完整玩法闭环，产出免安装 Windows 独立可游玩构建包，并开源共享核心战斗系统底座。
cover: /assets/works/goose/hero.webp
coverAlt: 基于 Unity 制作的 3D 肉鸽游戏星际航道实机画面
showcase: /assets/works/goose/cards.webp
showcaseAlt: 3D 全息镭射卡包肉鸽构筑界面
heroImage: /assets/works/goose/hero.webp
heroAlt: 基于 Unity 制作的 3D 肉鸽游戏实机画面
gallery:
  - src: /assets/works/goose/cards.webp
    alt: 3D 全息镭射卡包构筑界面
    caption: 肉鸽流派构筑 · 3D 全息镭射 Shader 卡包与三选一祝福交互
  - src: /assets/works/goose/warp.webp
    alt: 星际航道高速巡航画面
    caption: 轨道高速巡航 · 穿过加速光环的跨星球星际飞行实机表现
  - src: /assets/works/goose/dive.webp
    alt: 大气俯冲与球面重力切换
    caption: 跨尺度着陆 · 从太空轨道切入球面生态的无缝重力过渡
  - src: /assets/works/goose/combat.webp
    alt: 360度球面战斗与敌潮对抗
    caption: 360° 球面战斗 · 球体表面无死角法术弹幕与多波次敌潮系统
  - src: /assets/works/goose/starport.webp
    alt: 星港整备基地场景
    caption: 星港整备广场 · 局外成长系统与多星球航线调度入口
  - src: /assets/works/goose/fractured.webp
    alt: 碎裂星球生态关卡
    caption: 多生态关卡 · 高反差碎裂行星地形与空间视觉氛围
---
该项目从底层共享战斗架构迭代为完整可玩的 3D 太空球面肉鸽原型，系统性验证了 Unity URP 下的球面物理控制、多场景动态切换与 3D 动效 UI 开发能力。
