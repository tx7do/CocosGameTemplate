# 游戏工程模板（Cocos Creator）

基于 Cocos Creator 3.8 + bundle 的**可直接开工**游戏框架。

拿到手就是一个能进大厅、能进游戏、能玩的完整项目；`assets/bundles/<gameId>/` 里全是你的游戏代码，
每个游戏一个 bundle，天然支持按需加载与远程热更（小游戏平台主包限制下，bundle 拆分是必选项）。

> 容器模型与 [UnityHybridClrTemplate](https://github.com/tx7do/UnityHybridClrTemplate) 同源：
> 同一套代码既支持「单游戏」也支持「多游戏矩阵」，靠 `game_list.json` 的条目数切换，代码零改动。
> 骨架来自真实上线产品 mlgm_game（喵了个咪）的容器实践，是被 21 个小游戏验证过的结构。

## 构建目标

微信小游戏 / 抖音小游戏 / Web / Android / iOS。
平台层已抽象（`libs/platform/integration.ts`），非微信抖音环境自动走通用逻辑；
remote bundle 热更方案天然同时覆盖小游戏与原生 APP（见路线图 P1）。

## 30 秒开始

```
npm install            # 安装小游戏平台类型声明（devDependencies）
```

Cocos Dashboard → 打开本项目 → Preview：
加载页 → 大厅 → 点「开始」进示例游戏 `pig_game`。

## 框架给了什么

| 能力 | 位置 |
|------|------|
| 游戏矩阵清单（等价 games.json） | `resources/common/data/game_list.json` + `configs/game_list.ts` |
| 小游戏启动器（loading → bundle → `scenes/game`） | `resources/common/scripts/games/game_starter.ts` |
| 场景管理（栈式、带参跳转、返回） | `resources/libs/utils/scene_manager.ts` |
| 资源加载 | `resources/libs/utils/res/res_loader.ts` |
| 音频管理 | `resources/libs/utils/audio_manager.ts` |
| 弹窗 | `resources/libs/utils/modal.ts` |
| 对象池 / 补间 / 金币动效 | `object_pool.ts` / `tween.ts` / `coin_flyer.ts` |
| 大厅（游戏列表 / 设置 / 调试面板） | `assets/home/` |
| 加载页（LOGO + 进度） | `assets/loading/` |
| 平台层（微信 / 抖音 + 事件上报） | `resources/libs/platform/integration.ts` |
| 用户数据（storage 封装：积分 / 签到 / 皮肤 / 收藏） | `resources/common/scripts/configs/user_data.ts` |
| 系统设置（音乐 / 音效） | `configs/system_configs.ts` |
| 全屏适配 / 虚拟列表 / Tab 组 | `full_screen_adapter.ts` / `virtual_grid_list/` / `tab_button_group/` |
| 共享游戏资源 bundle | `assets/bundles/___game_resources/` |
| 最小可玩示例（可删可改） | `assets/bundles/pig_game/`（救救这只猪，含关卡编辑器场景） |

## 多游戏矩阵

| | 单游戏 | 多游戏矩阵 |
|---|---|---|
| `game_list.json` | 1 条 | N 条 |
| 新增游戏 | 不需要 | `assets/bundles/` 下新建 `<gameId>/`（标记为 Bundle）+ 清单加一条 |

约定：

- 每个游戏 bundle 的入口场景固定 `scenes/game`（`GameStarter` 加载的就是它）
- 游戏 id = bundle 目录名 = 清单条目的 `scene` 字段
- 删除示例游戏 `pig_game` 时，同步清理：`game_list.json` 条目、`configs/scene_list.ts` 的 `GameScene` 枚举、`home/main.ts` 与 `debug_panel.ts` 里的启动按钮

## 目录约定

```
assets/
├── bundles/                 ← 游戏矩阵（每个游戏一个 bundle）
│   ├── ___game_resources/   ← 各游戏共享的资源
│   └── pig_game/            ← 示例游戏（可删可改）
├── home/                    ← 大厅（入口 main、游戏列表、设置、调试面板）
├── loading/                 ← 加载页（LOGO 是示例资源，换你的）
└── resources/
    ├── common/              ← 配置 / 数据 / 弹窗 / 挂件（游戏清单在这里）
    └── libs/                ← 通用库（场景 / 资源 / 音频 / 平台 / 对象池…）
```

## 路线图（对齐 UnityHybridClrTemplate）

| 阶段 | 内容 |
|------|------|
| P1 热更链路 | bundle 远程化 + 版本清单 + 失败重试 + 离线兜底（同一套链路覆盖小游戏与原生 APP） |
| P2 存档系统 | 原子写 / 备份恢复 / 版本迁移 / 多槽位（对齐 Unity 版 SaveSystem） |
| P3 工程化 | `new_game` 脚手架（纯 Node，复制模板 bundle + 重写 uuid）/ 本地热更服务器 / 环境切换 / 诊断 |
| P4 体验件 | 多语言 / 事件总线 / 暂停 / 返回键统一处理 / 设置补全（震动 / 帧率） |
| P5 安全（可选） | 清单签名——小游戏平台优先级低 |

## 已知边界（当前版本）

- 大厅带业务示例模块（签到 / 皮肤商店 / 排行榜 / 收藏），作为 UI 范例保留，不需要可删
- bundle 均为主包内 bundle（未开远程），热更链路是 P1 要补的
- APP 打包构建模板（Android/iOS 工程与签名配置）未包含，P1 落地时一并补

## 文档

- 平台接入：[assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)
- 微信 / 抖音小游戏类型声明：见 `package.json` devDependencies
