# CocosGameTemplate（Cocos Creator 游戏工程模板）

[English](README.md) | **简体中文** | [日本語](README.ja.md)

基于 Cocos Creator 3.8 + bundle 的**可直接开工**游戏框架。

拿到手就是一个能进大厅、能进游戏、能玩的完整项目；`assets/bundles/<gameId>/` 里全是你的游戏代码，
每个游戏一个 bundle，天然支持按需加载与远程热更（小游戏平台主包限制下，bundle 拆分是必选项）。

> 同一套代码既支持「单游戏」也支持「多游戏矩阵」，靠 `game_list.json` 的条目数切换，代码零改动。

## 构建目标

微信小游戏 / 抖音小游戏 / Web / Android / iOS。
平台层已抽象（`libs/platform/integration.ts`），非微信抖音环境自动走通用逻辑；
remote bundle 热更方案天然同时覆盖小游戏与原生 APP。

## 30 秒开始

```
npm install            # 安装依赖；postinstall 自动从组件库同步 UI 组件（需本机有 git）
```

Cocos Dashboard → 打开本项目 → 打开 `splash` 场景 → Preview：
启动页 → 大厅 → 点游戏名进示例游戏 `sample_game`。

## 框架给了什么

| 能力 | 位置 |
|------|------|
| 游戏矩阵清单（等价 games.json） | `resources/common/data/game_list.json` + `configs/game_list.ts` |
| 小游戏启动器（含代码搭建的加载覆盖层） | `resources/common/scripts/games/game_starter.ts` |
| 启动页（SDK 初始化 → 预加载大厅，代码搭建） | `resources/splash/` |
| 场景管理（栈式、带参跳转、返回） | `resources/libs/utils/scene_manager.ts` |
| 资源加载 | `resources/libs/utils/res/res_loader.ts` |
| 音频管理（BGM / 音效 / 开关持久化） | `resources/libs/utils/audio_manager.ts` |
| 弹窗 | `resources/libs/utils/modal.ts` |
| 对象池 / 补间 | `object_pool.ts` / `tween.ts` |
| 大厅（代码搭建：游戏列表 / 音乐音效开关 / 版本号） | `assets/home/` |
| 平台层（微信 / 抖音 + 事件上报骨架） | `resources/libs/platform/integration.ts` |
| 热更链路（版本清单 / 重试 / 离线兜底，见 docs/HOTUPDATE.md） | `libs/utils/hot_update_manager.ts` + `tools/gen_bundle_manifest.js` |
| 存档系统（双份冗余 / 损坏恢复 / 版本迁移 / 多槽位） | `libs/utils/save_system.ts` |
| 用户数据（storage 封装：金币 / 游戏进度） | `resources/common/scripts/configs/user_data.ts` |
| 系统设置（音乐 / 音效 / 震动 / 帧率，老档字段合并） | `configs/system_configs.ts` |
| 事件总线（跨模块解耦） | `libs/utils/event_bus.ts` |
| 多语言（zh/en 语言表 + 占位符 + 持久切换） | `libs/utils/localization.ts` + `common/data/i18n/` |
| 游戏基座（调度器级暂停 / 结算面板 / 分享 / 返回大厅） | `common/scripts/games/game_base.ts`（sample_game 已接入） |
| 关卡流程（进度解锁持久化 / 跳关 / 选关面板） | `libs/utils/level_flow.ts` + `widgets/level_select_panel.ts` |
| 分享封装（微信/抖音统一，拉新 query） | `libs/platform`（`share(opts)` 路由） |
| 震动封装（受设置开关控制） | `libs/utils/haptics.ts` |
| 运行时诊断（启动体检项 + 真机面板） | `libs/utils/diagnostics.ts`（run / showPanel） |
| 环境切换（本机覆盖，重启生效） | `configs/env_config.ts`（getEnv / setRuntimeEnv） |
| 新手引导（步骤队列，完成持久化只弹一次） | `libs/utils/guide_runner.ts` |
| 微信开放数据域（好友排行榜） | `libs/utils/open_data_context.ts` + `open-data-context/`（见 docs/OPEN_DATA.md） |
| 清单签名（HMAC，防 CDN 篡改） | `libs/utils/manifest_sign.ts` + `tools/sign_manifest.js` |
| bundle 体积报告（微信 4MB 红线，`--strict` 可判失败） | `tools/report_bundle_size.js` |
| 全屏适配 / 虚拟列表 / Tab 组 | `full_screen_adapter.ts` / `virtual_grid_list/` / `tab_button_group/` |
| 最小可玩示例（可删可改） | `assets/bundles/sample_game/` |

## 组件库（ccc-ui-components）

[ccc-ui-components](https://github.com/tx7do/ccc-ui-components) 通过 [tools/libs.config.json](tools/libs.config.json) 锁定版本，在 `npm install` 时由 [tools/sync_libs.js](tools/sync_libs.js) 自动同步 `Toast`、`DropDown`、`QRCode`、`TextMeshPro`。

## 目录约定

```
assets/
├── bundles/                 ← 游戏矩阵（每个游戏一个 bundle）
│   └── sample_game/         ← 示例游戏（可删可改）
├── home/                    ← 大厅（入口 main，UI 代码搭建）
└── resources/
    ├── common/              ← 配置 / 数据（游戏清单、音频在这里）
    ├── libs/                ← 通用库（场景 / 资源 / 音频 / 平台 / 对象池…）
    └── splash/              ← 启动页（SDK 初始化 → 大厅）
```

## 测试

```
npm test        # Vitest 单测，Node 环境直跑，不需要打开 Creator
```

## 文档

文档索引：[docs/README.md](docs/README.md)

- 从零到真机：[docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)
- 构建指南（微信/抖音/Android/iOS）：[docs/BUILD.md](docs/BUILD.md)
- 热更链路（远程 bundle / 清单签名）：[docs/HOTUPDATE.md](docs/HOTUPDATE.md)
- 微信开放数据域：[docs/OPEN_DATA.md](docs/OPEN_DATA.md)
- 平台接入：[assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)
