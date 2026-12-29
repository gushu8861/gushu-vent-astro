---
title: Arduino × Unity 跨端 3D 策略游戏
category: 串口 / UDP 实时通信 · Unity URP 交互
order: 8
featured: false
role: 玩法系统 · 硬件通信 · Unity 3D 视觉表现
timeline: 2026.09 – 10
year: "2026"
tools:
  - Unity 2022.3 URP
  - Arduino 实体旋钮与按键
  - Processing 串口中转
  - UDP 双向实时通信
overview: 结合自制物理控制器与暗调 3D 桌面渲染的软硬件联动策略博弈游戏。通过「盲牌付费查验」机制重构信息不对称博弈逻辑，并打通实体旋钮按键到 Unity 3D 场景的低延迟双向交互。
challenge: 除策略规则与 AI 决策平衡外，核心工程难点在于稳定贯通「Arduino 实体按键/旋钮/蜂鸣器 → 115200 串口协议 → Processing 数据转发 → UDP 7000/7001 双向同步 → Unity 3D 实时反馈」的跨端通信链路。
solution: 构建解耦的三层通信架构：实体旋钮实时映射 3D 赌桌筹码刻度与选牌切换，蜂鸣器同步回传状态触觉声效；视觉端采用暗墨绿绒布、顶光聚光灯与烫金材质构建克制的高反差桌面氛围。
results: 稳定落地完整可交互实机版本，贯通待机序幕、实时牌局博弈、3D 局间商店、胜负结算与实体硬件联调，并沉淀完整架构设计文档。
cover: /assets/works/poker/hero.webp
coverAlt: Arduino 与 Unity 跨端 3D 策略博弈游戏桌面实机画面
showcase: /assets/works/poker/idle.webp
showcaseAlt: 暗调烫金视觉风格序幕界面
heroImage: /assets/works/poker/hero.webp
heroAlt: Arduino 与 Unity 跨端 3D 策略游戏实机画面
gallery:
  - src: /assets/works/poker/hero.webp
    alt: Unity 3D 暗金桌面与手牌交互画面
    caption: 实机博弈界面 · 顶光聚光灯、深绿绒布与烫金卡面视觉层级
  - src: /assets/works/poker/idle.webp
    alt: 暗调电影感序幕界面
    caption: 视觉基调设计 · 克制的暗绿与烫金质感序幕屏
  - src: /assets/works/poker/shop.webp
    alt: 3D 局间道具构筑商店界面
    caption: 局间构筑系统 · 3D 暖光桌面柜台与策略道具升级流程
  - src: /assets/works/poker/table.webp
    alt: 3D 牌桌全局交互与倍率界面
    caption: 全局交互布局 · 筹码押注、盲牌查验与倍率 HUD 信息架构
---
项目通过 **Arduino 实体外设 × UDP 实时协议 × Unity URP 3D 渲染**，验证了软硬件一体化互动娱乐装置的完整工程实现。
