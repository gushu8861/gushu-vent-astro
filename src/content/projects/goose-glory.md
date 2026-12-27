---
title: 鹅族：重振荣光
category: Unity 3D 太空飞行战斗游戏
order: 2
featured: true
role: 独立策划 · 程序与美术整合
timeline: 2026.11 – 12
year: "2026"
tools:
  - Unity 2022.3 URP
  - C# 游戏架构
  - 360° 球面重力系统
  - 3D 全息 Shader UI
overview: 一款基于 Unity URP 打造的第三人称 3D 太空飞行战斗与多星球探索游戏。玩家操控身披机甲的鹅族战士，从星港圣域出发，通过喷气背包升空、星际航道高速跃迁与大气俯冲着陆，在多颗完整球面星球上展开 360° 无死角战斗与全息卡包构筑。
challenge: 传统平面关卡难以承载「从星港起飞 → 星际巡航 → 俯冲降落不同生态星球 → 球面战斗」的无缝尺度跨度；同时需要在保持流畅帧率的前提下，让角色重力方向、第三人称跟随相机与敌人寻路在 360° 球面上稳定自然过渡。
solution: 自主搭建基于球心引力场的 360° 球面重力控制器与姿态平滑对齐系统，实现大气层俯冲至地表战斗的丝滑衔接；设计星港圣域、冰霜哨站、炽焰圣堂与终焉裂星等多套星球生态，并引入 3D 全息镭射卡包开卡与三选一祝福构筑系统强化局内正反馈。
results: "完成从实时 3D 动态主界面、跨星球飞行跃迁、敌潮战斗到卡包构筑的完整玩法闭环，产出免安装 Windows 独立可游玩包，并开源共享底层战斗框架（GitHub: gushu8861/duck）。"
cover: /assets/works/goose/hero.webp
coverAlt: 鹅族重振荣光实时 3D 主界面
showcase: /assets/works/goose/warp.webp
showcaseAlt: 星际航道高速巡航与霓虹跃迁光环
heroImage: /assets/works/goose/hero.webp
heroAlt: 鹅族重振荣光主视觉
gallery:
  - src: /assets/works/goose/starport.webp
    alt: 星港圣域主基地场景
    caption: 星港圣域主基地 · 整备广场与多星球航道入口
  - src: /assets/works/goose/warp.webp
    alt: 星际航道高速巡航画面
    caption: 星际航道高速巡航 · 穿过光环加速跃迁的太空飞行体验
  - src: /assets/works/goose/dive.webp
    alt: 大气俯冲球面着陆
    caption: 大气俯冲着陆 · 从轨道视角切入球面生态的无缝重力过渡
  - src: /assets/works/goose/combat.webp
    alt: 360度球面战斗与敌潮
    caption: 360° 球面战斗 · 完整球面地形上的法术射击与敌潮对抗
  - src: /assets/works/goose/cards.webp
    alt: 3D 全息镭射卡包构筑界面
    caption: 3D 全息镭射卡包 · 带光泽偏转表现的局内流派构筑体验
  - src: /assets/works/goose/fractured.webp
    alt: 终焉裂星奇观生态
    caption: 终焉裂星奇观生态 · 高反差碎裂星球与终极关卡氛围
---
《鹅族：重振荣光》从早期的 Kiroween 共享战斗底座（`duck`）一路迭代至完整可玩的 3D 太空球面冒险游戏，验证了个人独立统筹「玩法机制 + 关卡生态 + 3D 动效 UI」的全栈游戏开发能力。
