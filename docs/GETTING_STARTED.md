# 从零到真机（Get Started）

把仓库、编辑器、构建、热更、真机五步串成一条线。各步骤细节见对应文档。

## 1. 环境

- Node 20+ / git
- Cocos Creator **3.8.x**（Cocos Dashboard 安装）
- 微信/抖音真机联调：对应开发者工具（微信开发者工具 / 抖音开发者工具）

## 2. 拿到项目

```
git clone --recursive https://github.com/tx7do/CocosGameTemplate.git
cd CocosGameTemplate
npm install        # postinstall 自动同步 UI 组件库（tools/sync_libs.js）
npm test           # 76 项单测，应全绿
```

## 3. 编辑器里跑通链路

1. Cocos Dashboard → 打开本项目（首次打开会重建 library/temp，耐心等待）
2. 双击打开 `assets/resources/splash/scenes/splash.scene` → Preview
3. 预期链路：**启动页 → 大厅（标题/金币/游戏列表/设置）→ 示例游戏（加分/暂停/返回大厅）**
4. 大厅「设置」面板：语言切换 / 音乐音效 / 震动 / 帧率 / 清理缓存

## 4. 开始写你自己的游戏

```
npm run new:game -- my_game "我的游戏"
```

- 自动复制示例 bundle 并重写全部 uuid、注册进游戏清单
- 打开 Creator → 编辑 `assets/bundles/my_game/`（玩法入口在 `scripts/sample_main.ts`）
- 大厅游戏列表会自动出现新游戏

详见根 README「多游戏矩阵」。

## 5. 构建

构建面板参数已预置（`tools/build-presets/`，导入方式见 [BUILD.md](BUILD.md)）：

| 目标 | 说明 |
|------|------|
| 微信小游戏 | 填 AppID + 替换 `wechat.ts` 广告位 → 构建 → 微信开发者工具打开 |
| 抖音小游戏 | 填 AppID + `douyin.ts` 广告位 → 构建 |
| Android | 填包名 → 构建 → Android Studio 打包 |
| iOS | 构建面板生成 Xcode 工程 → **必须 macOS + Xcode** 签名出包 |

构建后可跑：

```
npm run size -- build/wechatgame     # 体积报告（微信主包 4MB 红线）
```

## 6. 热更（远程 bundle）

1. bundle 勾「配置为远程包」（日常开发保持不勾）
2. 构建面板「服务器地址」填 CDN（与 `configs/env_config.ts` 一致；环境切换见下）
3. `node tools/gen_bundle_manifest.js` → 有安全需求再 `node tools/sign_manifest.js`
4. `build/<平台>/remote/` 整目录上传 CDN
5. 本地联调 CDN：`npm run serve -- build/wechatgame 7788`

详见 [HOTUPDATE.md](HOTUPDATE.md)。

## 7. 环境切换

`configs/env_config.ts`：仓库默认 `dev`（全本地）。真机联调测试 CDN：

```
node tools/deploy.js ...   # 或手工把 remote/ 传到测试 CDN
```

把 `runtime_env` 覆盖写入 storage（`setRuntimeEnv('test')`，重启生效）；回 dev 用 `setRuntimeEnv('dev')`。

## 8. 排查问题

- 代码提交前：`npm test`
- 运行时体检：控制台调 `Diagnostics.instance.run()`，或真机挂 `Diagnostics.instance.showPanel(canvas)`
- 单位换算、构建参数、平台差异：[BUILD.md](BUILD.md) / [HOTUPDATE.md](HOTUPDATE.md) / [platform/README](../assets/resources/libs/platform/README.md)
