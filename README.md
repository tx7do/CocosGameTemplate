# 游戏工程模板（Cocos Creator）

基于 Cocos Creator 3.8 + bundle 的**可直接开工**游戏框架。

拿到手就是一个能进大厅、能进游戏、能玩的完整项目；`assets/bundles/<gameId>/` 里全是你的游戏代码，
每个游戏一个 bundle，天然支持按需加载与远程热更（小游戏平台主包限制下，bundle 拆分是必选项）。

> 同一套代码既支持「单游戏」也支持「多游戏矩阵」，靠 `game_list.json` 的条目数切换，代码零改动。

## 构建目标

微信小游戏 / 抖音小游戏 / Web / Android / iOS。
平台层已抽象（`libs/platform/integration.ts`），非微信抖音环境自动走通用逻辑；
remote bundle 热更方案天然同时覆盖小游戏与原生 APP（见路线图 P1）。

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
| 关卡流程（进度解锁持久化 / 跳关 / 选关面板） | `libs/utils/level_flow.ts` + `widgets/level_select_panel.ts`（sample_game 已接入） |
| 分享封装（微信/抖音统一，拉新 query） | `libs/platform`（`share(opts)` 路由） |
| 震动封装（受设置开关控制） | `libs/utils/haptics.ts` |
| 运行时诊断（启动体检项 + 真机面板） | `libs/utils/diagnostics.ts`（run / showPanel） |
| 环境切换（本机覆盖，重启生效） | `configs/env_config.ts`（getEnv / setRuntimeEnv） |
| 新手引导（步骤队列：点击/事件触发，完成持久化只弹一次） | `libs/utils/guide_runner.ts`（sample_game 已接入） |
| 微信开放数据域（好友排行榜，主域封装 + 子域模板） | `libs/utils/open_data_context.ts` + `open-data-context/`（见 docs/OPEN_DATA.md） |
| 清单签名（HMAC，防 CDN 篡改） | `libs/utils/manifest_sign.ts` + `tools/sign_manifest.js` |
| bundle 体积报告（微信 4MB 红线，`--strict` 可判失败） | `tools/report_bundle_size.js` |
| 全屏适配 / 虚拟列表 / Tab 组 | `full_screen_adapter.ts` / `virtual_grid_list/` / `tab_button_group/` |
| 最小可玩示例（可删可改） | `assets/bundles/sample_game/`（文字按钮加分 + 返回大厅，零图片依赖） |

## 组件库（ccc-ui-components）

[ccc-ui-components](https://github.com/tx7do/ccc-ui-components) 的 UI 组件以「**锁定版本 + 同步脚本**」方式整合，**组件代码不入本仓库**：

- 版本钉在 [tools/libs.config.json](tools/libs.config.json)（repo + commit）
- `npm install` 时 postinstall 自动执行 [tools/sync_libs.js](tools/sync_libs.js)：克隆组件库到 `third_party/`（gitignore），再把下列组件连同 .meta 拷入 `assets/resources/libs/components/`（gitignore）

| 组件 | 用途 |
|------|------|
| Toast | 类 Android 吐司 |
| DropDown | 下拉菜单 |
| QRCode | 二维码渲染 |
| TextMeshPro | SDF 文本渲染（含着色器/材质） |

- meta/uuid 来自组件库仓库，跨机器稳定，场景引用不会错乱
- 更新组件库版本：改 `libs.config.json` 的 `commit` 字段，再跑 `npm install`
- 模板自带的 `virtual_grid_list` / `tab_button_group` 为定制版，不参与同步；库的 `countdown` / `loading` 与模板自带流程重叠，也未纳入

## 多游戏矩阵

| | 单游戏 | 多游戏矩阵 |
|---|---|---|
| `game_list.json` | 1 条 | N 条 |
| 新增游戏 | 不需要 | `node tools/new_game.js <gameId> "显示名"`（复制示例 bundle + 重写 uuid + 自动注册清单） |

约定：

- 每个游戏 bundle 的入口场景固定 `scenes/game`（`GameStarter` 加载的就是它）
- 游戏 id = bundle 目录名 = 清单条目的 `scene` 字段
- 删除示例游戏 `sample_game` 时，同步清理：`game_list.json` 条目、`configs/scene_list.ts` 的 `GameScene` 枚举、`home/main.ts` 的游戏列表按钮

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

## 路线图

| 阶段 | 内容 |
|------|------|
| ~~P1 热更链路~~ ✅ | bundle 远程化 + 版本清单 + 失败重试 + 离线兜底（运行时已落地，见 docs/HOTUPDATE.md；真机验证待做） |
| ~~P2 存档系统~~ ✅ | 双份冗余 / 损坏恢复 / 版本迁移 / 多槽位（`libs/utils/save_system.ts`，单测覆盖） |
| ~~P3 工程化~~ ✅ | `new_game` 脚手架 ✅ / 本地热更服务器 ✅ / 环境切换 ✅ / 运行时诊断 ✅ |
| ~~P4 体验件~~ ✅ | 多语言 ✅ / 事件总线 ✅ / 游戏基座 ✅ / 设置补全（震动 ✅ / 帧率 ✅） |
| ~~P5 安全~~ ✅ | 清单签名（HMAC，密钥留空即关闭） |

## 已知边界（当前版本）

- 全部美术 / 音频 / 字体均为**占位资源**（灰底尺寸图、静音音效、系统字体），替换成你自己的即可
- 大厅 / 启动页 UI 为代码搭建的最小版，prefab 体系按需自建
- 游戏内壳层（暂停 / 失败 / 结算弹窗等）未包含，按需自建或等 P4
- bundle 默认打进主包（`dev` 环境全本地）；远程热更的启用开关与发布步骤见 [docs/HOTUPDATE.md](docs/HOTUPDATE.md)，真机验证待做
- APP 出包：Android 预置配置可用；iOS 出包必须 macOS + Xcode（签名/证书无法预置），见 [docs/BUILD.md](docs/BUILD.md)

## 测试

```
npm test        # Vitest 单测（58 项 / 15 文件），Node 环境直跑，不需要打开 Creator
```

- `tests/conventions.test.ts`：容器契约（清单 ↔ bundle 目录 ↔ 入口场景 ↔ 音频文件 一一对应）
- `tests/user_data.test.ts`：存档读写往返 / 金币增减 / 进度取大 / 老档兼容（mock `cc` 的 localStorage）
- `tests/hot_update_manager.test.ts`：热更重试、清单失效、离线兜底（fake timers + mock assetManager）
- `tests/gen_bundle_manifest.test.ts`：清单工具（构造假构建产物跑真实脚本）
- CI：push / PR 自动跑（`.github/workflows/test.yml`）
- 引擎相关代码（场景组件生命周期）依赖 Creator 运行时，走 Preview 手工验证，不在单测范围

## 文档

- 从零到真机：[docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)
- 构建指南（微信/抖音/Android/iOS 预置构建配置）：[docs/BUILD.md](docs/BUILD.md)
- 热更链路（远程 bundle / 清单签名）：[docs/HOTUPDATE.md](docs/HOTUPDATE.md)
- 平台接入：[assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)
- 微信 / 抖音小游戏类型声明：见 `package.json` devDependencies
