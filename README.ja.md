# CocosGameTemplate（Cocos Creator 3.8 ゲーム開発テンプレート）

[English](README.md) | [简体中文](README.zh-CN.md) | **日本語**

**Cocos Creator 3.8 + Asset Bundles** をベースにした、すぐに開発を始められるゲームフレームワークテンプレートです。スプラッシュ画面、ロビー、リモート bundle ホットアップデート、HMAC 署名検証、冗長マルチスロットセーブ、多言語対応、オーディオ、診断パネル、Vitest 単体テスト（29 ファイル）、WeChat Open Data Context、**GoWind UBA 分析 SDK** を標準搭載しています。

> **コンテナモデル**：1 つのコードベースで「単一ゲーム」と「マルチゲームマトリクス」の両方に対応します。`game_list.json` のエントリ数を変えるだけで切り替わり、コード変更は不要です。

---

## 目次

- [クイックスタート](#クイックスタート)
- [主な収録機能](#主な収録機能)
- [ディレクトリ構成](#ディレクトリ構成)
- [テストとコマンド](#テストとコマンド)
- [ドキュメント](#ドキュメント)
- [動作要件](#動作要件)

---

## クイックスタート

```bash
npm install            # 依存インストール（postinstall で UI コンポーネント同期）
npm test               # Creator 不要で Vitest（29 ファイル）を実行
node tools/new_game.js racing "Speed Racing"
```

**Cocos Dashboard** で本ディレクトリを開き、`splash` シーンを **Preview** してください。

---

## 主な収録機能

| カテゴリ | 機能 | 主なファイル |
|---|---|---|
| **ブート & マニフェスト** | スプラッシュ、GameStarter、ロビー、シーン管理、`game_list.json` | `resources/splash/`, `assets/home/`, `game_list.ts` |
| **ホットアップデート & 署名** | リモート bundle 更新、リトライ/オフライン復旧、HMAC 署名 | `hot_update_manager.ts`, `manifest_sign.ts`, `tools/` |
| **セーブ / 設定 / 多言語** | 冗長セーブ、移行、マルチスロット、`zh`/`en` | `save_system.ts`, `system_configs.ts`, `localization.ts` |
| **プラットフォーム & UBA** | WeChat/Douyin 抽象、ランキング、GoWind UBA SDK | `resources/libs/platform/`, `uba_analytics.ts` |
| **診断 & テスト** | 診断パネル、環境切替、4MB 制限チェック、29 テストファイル | `diagnostics.ts`, `tools/`, `tests/` |

---

## ディレクトリ構成

```text
├── assets/
│   ├── bundles/                 # ゲームマトリクス（1 ゲーム = 1 bundle）
│   ├── home/                    # ロビー
│   └── resources/               # 設定 / 共通ライブラリ / UBA / スプラッシュ
├── docs/                        # ドキュメント
├── open-data-context/           # WeChat Open Data Context
├── tests/                       # 29 Vitest テストファイル
└── tools/                       # deploy / sign_manifest / new_game / serve_hotupdate
```

---

## テストとコマンド

| コマンド | 動作 |
|---|---|
| `npm test` | Node 上で 29 個の Vitest テストを実行 |
| `node tools/new_game.js <id> "Name"` | 新規 bundle 作成とマニフェスト登録 |
| `node tools/report_bundle_size.js --strict` | WeChat 4MB 制限チェック |
| `node tools/serve_hotupdate.js` | ローカル静的 HTTP サーバー |

---

## ドキュメント

インデックス：[docs/README.md](docs/README.md)

- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)
- [docs/GAME_DEV.md](docs/GAME_DEV.md)
- [docs/BUILD.md](docs/BUILD.md)
- [docs/HOTUPDATE.md](docs/HOTUPDATE.md)
- [docs/OPEN_DATA.md](docs/OPEN_DATA.md)
- [docs/UBA_GUIDE.md](docs/UBA_GUIDE.md)
- [assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)

---

## 動作要件

- **Cocos Creator 3.8**
- **Node.js** + **npm** + **git**
