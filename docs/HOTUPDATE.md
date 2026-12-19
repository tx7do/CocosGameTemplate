# 热更链路（远程 bundle）

模板的热更方案 = **远程 bundle + 版本清单 + 重试 + 离线兜底**。没有 Unity 那种 DLL 热更——Creator 的脚本（TS→JS）本来就随 bundle 走，资源+代码一起热更。

```
构建期                                    运行时
─────────────────────                    ─────────────────────
bundle 勾「配置为远程包」                  进入游戏（GameStarter）
     ↓ 构建出 build/<平台>/remote/              ↓
node tools/gen_bundle_manifest.js        HotUpdateManager.loadBundle
     ↓ 生成 remote/manifest.json               ├─ 拉 CDN/manifest.json（每会话一次，失败静默）
上传 CDN（整个 remote/ 目录）                   ├─ 带版本号 loadBundle（Creator 自动下载+缓存）
                                               ├─ 失败重试 ×3（间隔 1s/2s/3s）
                                               └─ 重试耗尽 → 回退本地/已缓存 bundle（离线兜底）
```

## 启用步骤（发布远程 bundle 时）

1. **开远程开关**：Assets 面板选中 bundle 目录（如 `bundles/sample_game`）→ 属性检查器 → 勾选**「配置为远程包」**。日常开发保持不勾（bundle 进主包，Preview 直接可用）
2. **构建**：构建面板 → 对应平台任务 → 「服务器地址」填你的 CDN 根地址（与 `configs/env_config.ts` 的 `cdn` 一致）→ 构建
3. **生成清单**：`node tools/gen_bundle_manifest.js`（自动定位 `build/<平台>/remote/`）
4. **上传**：整个 `remote/` 目录（含 `manifest.json`）传到 CDN
5. 真机验证

## 运行时行为（`libs/utils/hot_update_manager.ts`）

- **环境开关**：`configs/env_config.ts` 的 `CURRENT_ENV`。`dev` 不配 CDN → 全走本地（日常开发零感知）；`test`/`prod` 配 CDN → 启用远端链路
- **版本清单**：每个 bundle 的版本 = 其 `config.json` 的 md5。运行时 `loadBundle(name, {version})` 带版本号，CDN 缓存即可安全失效
- **重试**：远端加载失败重试 3 次（间隔 1s/2s/3s），耗尽后**回退本地/已缓存**（玩家离线也能进已缓存的版本）
- **清单失败静默**：拉不到清单不阻塞进游戏，走本地兜底
- **进度**：加载覆盖层分两段显示「下载中」（远端拉 bundle）→「加载中」（预加载场景）

## 清单签名（P5，可选）

防止 CDN 清单被篡改/误发：签名工具给 manifest.json 追加 `sig` 字段（HMAC-SHA256），运行时校验失败即拒绝清单并走本地兜底。

```
node tools/sign_manifest.js --genkey    # 生成随机密钥写进 configs/manifest_key.ts，然后自动签名
node tools/sign_manifest.js             # 之后每次构建：先 gen_bundle_manifest 再 sign
```

- 密钥留空 = 不校验（默认关闭，向后兼容）；填了密钥后**每次构建都要重跑签名工具**
- 防护等级：防 CDN 篡改/误发；HMAC 为对称签名，不防能逆向客户端的攻击者（需要更强时换 ed25519 非对称）
- 正确性保障：纯 TS 的 SHA-256/HMAC 实现由 `tests/manifest_sign.test.ts` 与 Node crypto 多向量交叉验证

## 已知边界

- Web/小游戏端的远程 bundle 缓存策略由各平台容器决定；原生端缓存路径由 Creator 管理
- 真机验证尚未执行（微信/抖音/APP 均未在真机跑过远程链路）
- 主包内 bundle（未勾远程）不参与热更——大厅/启动页留在主包是刻意的（首启必达）
- 清单每会话只拉一次；长期在线场景下的二次失效检查属 P3 诊断范围
