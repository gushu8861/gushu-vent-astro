---
title: 暗牌扑克 · 软硬件博弈
category: Arduino 硬件 × Unity 跨端游戏
order: 7
featured: false
role: 规则设计 · 硬件通信 · Unity 3D 美术与程序
timeline: 2026.09 – 10
year: "2026"
tools:
  - Unity 2022.3 URP
  - Arduino 实体手柄
  - Processing 串口中转
  - UDP 双向实时通信
overview: 一款结合自制物理控制器与暗调赌场美学的原创策略博弈游戏《暗牌扑克》（PokerProject v83）。打破传统扑克规则——玩家默认看不见自己的手牌，需要支付筹码才能翻看或依靠对手出牌反推局势，构建出极高心理张力的赌桌体验。
challenge: 除了原创盲牌博弈规则与 AI 对手逻辑平衡外，核心工程难点在于稳定打通「Arduino 三按钮 + 旋钮 + 蜂鸣器 → 115200 串口 → Processing 翻译中转 → UDP 7000/7001 双向同步 → Unity 3D 牌桌演出」的零延迟低抖动软硬件链路。
solution: 设计清晰的解耦三层协议栈，硬件旋钮对应赌桌押注刻度与卡牌切换，蜂鸣器回传翻牌与胜负触觉声效；在 v83 版本全面重构「午夜烫金」视觉美术，以深墨绿绒布、顶光聚光灯与金箔牌面营造克制的电影感赌桌氛围。
results: 稳定落地 v83 实机运行版本，完整覆盖待机序幕、暗金牌桌博弈、遗物道具商店、胜负结算与实体手柄联调，并沉淀 244 KB 完整架构交接与道具规格文档。
cover: /assets/works/poker/hero.webp
coverAlt: 暗牌扑克 v83 午夜烫金牌桌实机截图
showcase: /assets/works/poker/shop.webp
showcaseAlt: 暗牌扑克 3D 暖光遗物卡包商店界面
heroImage: /assets/works/poker/hero.webp
heroAlt: 暗牌扑克跨端游戏主视觉
gallery:
  - src: /assets/works/poker/hero.webp
    alt: 暗牌扑克烫金手牌与筹码局内画面
    caption: 牌桌实机 v83 · 顶光聚光灯、深墨绿绒布与金箔手牌视觉体系
  - src: /assets/works/poker/shop.webp
    alt: 暗牌扑克 3D 遗物与卡包商店
    caption: 局间构筑商店 · 3D 暖光木质柜台与道具牌组升级
  - src: /assets/works/poker/table.webp
    alt: 牌桌全局交互与筹码界面
    caption: 对局实景 · 筹码下注、付费偷看与倍率 HUD 信息层级
  - src: /assets/works/poker/idle.webp
    alt: 暗牌扑克黑色电影风待机序幕
    caption: 「一点青灯，两盏心事」· 极简黑色电影风待机序幕屏
---
《暗牌扑克》通过 **Arduino 物理旋钮按键 + Unity 3D 画面演出**，让数字卡牌博弈拥有了实体触感与桌面仪式感。
