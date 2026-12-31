# CocosGameTemplate（Cocos Creator 3.8 ゲーム開発テンプレート）

[English](README.md) | [简体中文](README.zh-CN.md) | **日本語**

**Cocos Creator 3.8 + Asset Bundles** をベースにした、すぐに開発を始められるゲームフレームワークテンプレートです。

スプラッシュ画面、ロビー、サンプルゲーム、セーブ、多言語対応、オーディオ、イベントバス、リモート bundle ホットアップデート、HMAC 署名検証、診断パネル、Vitest 単体テストを標準搭載しています。各ゲームを `assets/bundles/<gameId>/` に配置することで、オンデマンド読込とリモート更新に対応します。

> **コンテナモデル**：1 つのコードベースで「単一ゲーム」と「マルチゲームマトリクス」の両方に対応します。`game_list.json` のエントリ数を変えるだけで切り替わり、コード変更は不要です。

## ビルドターゲット

WeChat ミニゲーム / Douyin ミニゲーム / Web / Android / iOS。プラットフォーム差分は `libs/platform/integration.ts` で抽象化されています。

## クイックスタート（30 秒）

```bash
npm install            # 依存インストール（postinstall で UI コンポーネントを自動同期）
```

**Cocos Dashboard** で本プロジェクトを開き、`splash` シーンを **Preview** してください。

```bash
npm test               # Creator 不要で Vitest 単体テストを Node 上で実行
```

## 主な収録機能

| 機能 | 場所 |
|---|---|
| ゲームマトリクス（`game_list.json`）& ゲームスターター | `resources/common/data/game_list.json`, `game_starter.ts` |
| スプラッシュ / ロビー / スタック型シーン管理 | `resources/splash/`, `assets/home/`, `scene_manager.ts` |
| リソース読込 / オーディオ / モーダル / オブジェクトプール / Tween | `resources/libs/utils/` |
| リモート bundle ホットアップデート & HMAC マニフェスト署名 | `hot_update_manager.ts`, `manifest_sign.ts`, `tools/` |
| 冗長セーブ / 復旧 / バージョン移行 / マルチスロット | `libs/utils/save_system.ts` |
| イベントバス / 多言語（`zh`/`en`） / 設定 / 診断 / ガイド | `resources/libs/utils/`, `configs/` |
| WeChat Open Data Context（ランキング） | `open_data_context.ts`, `open-data-context/` |
| bundle サイズレポート（WeChat 4MB 制限チェック） | `tools/report_bundle_size.js` |
| 新規ゲームスキャフォールド | `node tools/new_game.js <gameId> "表示名"` |

## ドキュメント

インデックス：[docs/README.md](docs/README.md)

- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) — 環境構築から実機確認まで
- [docs/BUILD.md](docs/BUILD.md) — ビルド手順（WeChat / Douyin / Android / iOS）
- [docs/HOTUPDATE.md](docs/HOTUPDATE.md) — リモート bundle とマニフェスト署名
- [docs/OPEN_DATA.md](docs/OPEN_DATA.md) — WeChat Open Data Context
- プラットフォーム連携：[assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)
