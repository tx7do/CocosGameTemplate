# 平台接入

## 支持矩阵（当前状态）

| 平台 | 运行时适配 | 构建配置 | 真机验证 | 说明 |
|------|-----------|---------|---------|------|
| 微信小游戏 | ✅ `wechat.ts` | 🟡 预置模板 `tools/build-presets/wechatgame.json` | ❌ | 激励视频广告位为占位符，接入时替换 |
| 抖音小游戏 | ✅ `douyin.ts` | 🟡 预置模板 `tools/build-presets/bytedance-mini-game.json` | ❌ | 广告位为空，接入时补 |
| Web / 浏览器 | ✅ 通用兜底 | ✅ Creator 内置 | ✅ 编辑器 Preview 即此环境 | storage 走 `sys.localStorage` |
| Android / iOS APP | ✅ 通用兜底（代码层） | 🟡 预置模板 `android.json` / `ios.json`（iOS 出包必须 macOS + Xcode，签名无法预置） | ❌ | 工程模板/签名随路线图 P1 |
| OPPO / vivo / 支付宝等 | ⚠️ 未适配，走通用兜底 | ❌ | ❌ | 接入时参照 `wechat.ts` 实现 `IAppletPlatform` 分支 |

构建参数与使用方式见 [docs/BUILD.md](../../../docs/BUILD.md)。

## 运行时已提供的能力（`integration.ts` 门面）

| 能力 | 微信/抖音 | 其余环境（Web/APP/编辑器） |
|------|----------|--------------------------|
| 存储 get/setStorage | 平台 storage API | `sys.localStorage` |
| 激励视频 showVideoAd | 平台广告组件（微信广告位为占位符） | 直接回调发奖 `onPayReward(true)` |
| 事件上报 reportEvent | 平台上报 API | 空实现 |
| 版本号 getVersion | 平台 API | `web v{version}` |
| 登录/会话 login/checkSession | 平台 API | 假值（模板无后端） |
| 振动 vibrate | 平台 API | 空实现 |
| 加桌面 addShortcut | 平台 API | 空实现 |
| 城市 getLocationCity | 平台 API | 空字符串 |

- 平台判定：`GameUtils.isWxGame()` / `isDyGame()`，其余一律走通用兜底
- 类型声明：`minigame-api-typings`（微信）+ `@douyin-microapp/typings`（抖音），见根目录 `package.json`

## 各平台接入步骤

### 微信小游戏

1. `wechat.ts` 搜索 `adunit-xxxxxxxx`，替换为你的激励视频广告位（微信公众平台 → 流量主）
2. Creator 构建面板：平台选「微信小游戏」，填 AppID，构建
3. 微信开发者工具导入构建产物，真机预览

### 抖音小游戏

1. `douyin.ts` 补广告位 ID
2. 构建面板：平台选「抖音小游戏」，填 AppID，构建
3. 抖音开发者工具导入，真机预览

### Android / iOS APP

- 构建面板选 Android / iOS（本机需 Android Studio / Xcode），即可出包
- remote bundle 热更方案天然覆盖 APP（见根 README 路线图 P1）；原生工程模板与签名配置随 P1 一并补

### 新增平台（OPPO / vivo 等）

1. `platform/` 下新建 `xxx.ts implements IAppletPlatform`（参照 `wechat.ts`）
2. `integration.ts` 加判定分支（`GameUtils` 里补 `isXxxGame()`）
3. `tsconfig.json` 补对应类型声明包

## 已知边界

- 登录/会话依赖后端服务，模板不含后端，`login/checkSession` 返回假值
- `addShortcut` / `getLocationCity` 需要在各平台后台申请权限
- `report_event.ts` 只有骨架（EventType + IReportEvent），业务事件按需扩展
