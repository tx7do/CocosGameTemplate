# CocosGameTemplate（Cocos Creator 3.8 游戏工程模板）

[English](README.md) | **简体中文** | [日本語](README.ja.md)

基于 **Cocos Creator 3.8 + Asset Bundles** 的可直接开工的游戏工程模板，内置启动页、大厅、远程 bundle 热更、HMAC 清单签名、冗余多槽存档、多语言、音频、诊断面板、Vitest 单测、微信开放数据域以及 **GoWind UBA 埋点 SDK**。

> **容器模型**：同一套代码同时支持「单游戏」与「多游戏矩阵」，靠 `game_list.json` 的条目数切换，零代码改动。每个游戏放在 `assets/bundles/<gameId>/`，天然支持按需加载与远程热更。

---

## 目录

- [快速开始](#快速开始)
- [内置能力一览](#内置能力一览)
- [组件库](#组件库)
- [目录结构](#目录结构)
- [单游戏 vs 多游戏模式](#单游戏-vs-多游戏模式)
- [测试与常用命令](#测试与常用命令)
- [文档导航](#文档导航)
- [环境要求](#环境要求)

---

## 快速开始

### 1. 安装依赖与同步组件库

```bash
npm install            # postinstall 会自动通过 git 同步 ccc-ui-components
```

### 2. 打开并运行

Cocos Dashboard → 打开本项目 → 打开 `splash` 场景 → 点击 **Preview**（启动页 → 大厅 → `sample_game`）。

### 3. 运行单元测试（无需打开 Creator）

```bash
npm test               # Node 环境直跑 29 个 Vitest 测试文件
```

### 4. 新建子游戏 bundle

```bash
node tools/new_game.js racing "极速赛车"
```

---

## 内置能力一览

| 分类 | 能力 | 关键文件 |
|---|---|---|
| **启动与路由** | 启动页、GameStarter（含加载遮罩）、大厅、栈式场景管理 | `resources/splash/`、`game_starter.ts`、`assets/home/`、`scene_manager.ts` |
| **游戏清单** | `game_list.json` 与加载器 | `resources/common/data/game_list.json`、`configs/game_list.ts` |
| **热更与安全** | 远程 bundle 热更（重试/离线兜底）、HMAC 清单签名 | `hot_update_manager.ts`、`manifest_sign.ts`、`tools/gen_bundle_manifest.js`、`tools/sign_manifest.js` |
| **存档与设置** | 双份冗余/损坏恢复/版本迁移/多槽位、用户数据、系统设置 | `save_system.ts`、`configs/user_data.ts`、`configs/system_configs.ts` |
| **玩法基础设施** | EventBus、多语言（`zh`/`en`）、GameBase、关卡流程、引导、对象池、补间、音频 | `resources/libs/utils/`、`common/scripts/games/game_base.ts` |
| **平台与 UBA** | 微信/抖音抽象、分享、震动、开放数据域排行榜、GoWind UBA SDK | `resources/libs/platform/`、`uba_analytics.ts`、`open-data-context/` |
| **诊断与工具** | 运行时诊断面板、环境切换、bundle 体积报告（微信 4MB 红线）、部署与本地服 | `diagnostics.ts`、`env_config.ts`、`tools/` |
| **UI 与适配** | 全屏适配、虚拟网格列表、Tab 组、弹窗 | `full_screen_adapter.ts`、`virtual_grid_list/`、`modal.ts` |
| **示例（可删）** | 最小可玩示例（`sample_game`） | `assets/bundles/sample_game/` |
| **单元测试** | 29 个 Vitest 测试文件 | `tests/*.test.ts` |

---

## 组件库

[ccc-ui-components](https://github.com/tx7do/ccc-ui-components) 通过 [tools/libs.config.json](tools/libs.config.json) 锁定版本，在 `npm install` 时由 [tools/sync_libs.js](tools/sync_libs.js) 自动同步：`Toast`、`DropDown`、`QRCode`、`TextMeshPro`。

---

## 目录结构

```text
├── assets/
│   ├── bundles/                 # 游戏矩阵（每个游戏一个 bundle）
│   │   └── sample_game/         # 示例游戏（可删可改）
│   ├── home/                    # 大厅（代码搭建 UI）
│   └── resources/
│       ├── common/              # 配置、清单、音频、UBA 配置
│       ├── libs/                # 通用库、平台层、UBA SDK
│       └── splash/              # 启动页
├── docs/                        # 文档与索引
├── open-data-context/           # 微信开放数据域子域模板
├── tests/                       # 29 个 Vitest 测试文件
└── tools/                       # deploy / sign_manifest / gen_bundle_manifest / new_game / serve_hotupdate
```

---

## 单游戏 vs 多游戏模式

| 模式 | `game_list.json` 条目数 |
|---|---|
| 单游戏 | `1` |
| 多游戏矩阵 | `N`（`node tools/new_game.js <id> "名字"`） |

---

## 测试与常用命令

| 命令 | 说明 |
|---|---|
| `npm test` | 在 Node 中运行全部 29 个 Vitest 测试文件 |
| `node tools/new_game.js <id> "名字"` | 新建游戏 bundle 并自动注册清单 |
| `node tools/report_bundle_size.js --strict` | 检查微信 4MB 主包体积红线 |
| `node tools/serve_hotupdate.js` | 启动本地热更静态服务器 |

---

## 文档导航

文档索引：[docs/README.md](docs/README.md)

- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) — 从零到真机
- [docs/GAME_DEV.md](docs/GAME_DEV.md) — 玩法开发约定与核心工具速查
- [docs/BUILD.md](docs/BUILD.md) — 构建指南（微信/抖音/Android/iOS）
- [docs/HOTUPDATE.md](docs/HOTUPDATE.md) — 远程 bundle 热更与清单签名
- [docs/OPEN_DATA.md](docs/OPEN_DATA.md) — 微信开放数据域好友排行榜
- [docs/UBA_GUIDE.md](docs/UBA_GUIDE.md) — GoWind UBA 埋点配置与用法
- 平台接入：[assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)

---

## 环境要求

- **Cocos Creator 3.8**
- **Node.js** + **npm** + **git**（用于 `postinstall` 同步组件库与 Vitest 单测）
