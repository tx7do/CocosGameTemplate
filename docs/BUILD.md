# 构建指南

构建任务配置以**预置模板**方式提供（`tools/build-presets/`），场景清单、起始场景、bundle 划分、竖屏方向已配好；AppID / 包名留空，接入时填自己的。

## 预置配置

| 文件 | 平台 | 已预置 | 待你填写 |
|------|------|--------|---------|
| `wechatgame.json` | 微信小游戏 | 场景/起始场景=bundle 划分/竖屏/引擎分离/高 performance 模式/md5Cache | `appid`、广告位 ID（`wechat.ts`） |
| `bytedance-mini-game.json` | 抖音小游戏 | 同上 + physX 关闭 | `appid`、广告位 ID（`douyin.ts`） |
| `android.json` | Android APP | 场景/起始场景/bundle 划分/md5Cache | 包名（默认 `com.example.cocosgametemplate`）、包名/签名/图标在构建面板 |

## 使用方式

配置存放位置是编辑器本机的 `profiles/v2/packages/`（被 gitignore，不会随仓库分发），所以：

**方式 A：导入预置（推荐）**

1. 关闭 Cocos Creator（避免退出时回写覆盖）
2. 把 `tools/build-presets/*.json` 复制到项目的 `profiles/v2/packages/` 下
3. 重新打开项目 → 构建 → 对应平台的参数已预填，补上 AppID 即可构建

**方式 B：面板手填**

构建 → 新建任务，按下列参数填：

| 参数 | 值 |
|------|-----|
| 起始场景 | `splash` |
| 场景清单 | `splash` + `home/main` + `sample_game/game` |
| md5Cache | 开 |
| 调试 | 关（发布）|
| 微信/抖音方向 | 竖屏 |
| 微信其它 | 勾「分离引擎」「高性能模式」；主包压缩选「分包」|
| Android 包名 | `com.你的域名.应用名` |

## 构建产物

- 输出目录：`build/<platform>/`（构建面板可改 `buildPath`）
- 微信/抖音产物用对应开发者工具打开，真机预览
- Android 产物为 Gradle 工程，用 Android Studio 打包 APK/AAB

## 命令行构建（可选）

Creator 支持命令行构建，但要求先在构建面板把任务**保存为命名任务**（任务列表在编辑器本机 profiles，不随仓库分发）：

```
"C:\ProgramData\cocos\editors\Creator\3.8.8\CocosCreator.exe" --project <项目路径> --build "<任务名>"
```

CI 上做无人值守构建时，先在任一机器保存命名任务，CI 机器用同一份 profiles。

## 远程 bundle（热更）构建开关

默认所有 bundle 打进主包（本地开发零配置）。发布热更版本时：

1. Assets 面板选中 bundle 目录 → 属性检查器 → 勾**「配置为远程包」**
2. 构建面板「服务器地址」填 CDN 根地址（与 `configs/env_config.ts` 的 `cdn` 保持一致）
3. 构建完成后运行 `node tools/gen_bundle_manifest.js` 生成版本清单
4. 整个 `build/<平台>/remote/` 目录上传 CDN

完整链路说明见 [HOTUPDATE.md](HOTUPDATE.md)。

## 已知边界

- 构建参数 schema 随 Creator 版本变化，本预置基于 **3.8.8** 导出格式；升级 Creator 后如面板读不出预置，按「方式 B」手填一次即可
- `start-scene` / `main` / `internal` 三个 bundle 为 Creator 内置，勿删
- 微信「引擎分离 / wasm 子包」与抖音 physX 关闭是为控制包体与兼容性的推荐配置，可按需调整
- `ios.json` 只含通用参数；BundleID / 签名 / 证书在构建面板与 Xcode 里配（iOS 出包必须 macOS + Xcode）
