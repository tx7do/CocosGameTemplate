# CocosGameTemplate

**English** | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

A production-ready game engineering template built with **Cocos Creator 3.8 + Asset Bundles**, featuring a splash screen, lobby, remote bundle hot-updates, HMAC manifest signing, redundant multi-slot saves, localization, audio, diagnostics, Vitest unit tests, WeChat Open Data Context, and the **GoWind UBA Analytics SDK**.

> **Container Model**: One codebase supports both **single-game** and **multi-game matrix** deployments. Switch modes simply by changing the number of entries in `game_list.json` — zero code changes required. Each game lives in `assets/bundles/<gameId>/` for on-demand loading and remote hot-updates.

---

## Table of Contents

- [Quick Start](#quick-start)
- [What's Included](#whats-included)
- [UI Component Library](#ui-component-library)
- [Directory Structure](#directory-structure)
- [Single-Game vs Multi-Game Mode](#single-game-vs-multi-game-mode)
- [Tests & Commands](#tests--commands)
- [Documentation](#documentation)
- [Requirements](#requirements)
- [License](#license)

---

## Quick Start

### 1. Install Dependencies & Sync UI Components

```bash
npm install            # postinstall syncs ccc-ui-components via git
```

### 2. Run in Cocos Creator

Open this folder in **Cocos Dashboard** → open the `splash` scene → click **Preview** (Splash → Lobby → `sample_game`).

### 3. Run Unit Tests (No Creator Required)

```bash
npm test               # Vitest unit tests (29 test files) in Node
```

### 4. Add a New Game Bundle

```bash
node tools/new_game.js racing "Speed Racing"
```

---

## What's Included

| Category | Capability | Key Files |
|---|---|---|
| **Bootstrap & Routing** | Splash screen, GameStarter (loading overlay), Lobby, stack-based Scene Manager | `resources/splash/`, `game_starter.ts`, `assets/home/`, `scene_manager.ts` |
| **Game Matrix** | `game_list.json` manifest & loader | `resources/common/data/game_list.json`, `configs/game_list.ts` |
| **Hot-Update & Security** | Remote bundle updater (retry / offline fallback), HMAC manifest signing | `hot_update_manager.ts`, `manifest_sign.ts`, `tools/gen_bundle_manifest.js`, `tools/sign_manifest.js` |
| **Save & Settings** | Redundant save recovery, migration, multi-slot, UserData, SystemSettings (audio/vibration/FPS) | `save_system.ts`, `configs/user_data.ts`, `configs/system_configs.ts` |
| **Gameplay Helpers** | EventBus, Localization (`zh`/`en`), GameBase (pause/result/share), LevelFlow, GuideRunner, ObjectPool, Tween, AudioManager | `resources/libs/utils/`, `common/scripts/games/game_base.ts` |
| **Platform & UBA** | WeChat / Douyin abstraction, Share, Haptics, Open Data Context leaderboard, GoWind UBA SDK | `resources/libs/platform/`, `uba_analytics.ts`, `open-data-context/` |
| **Diagnostics & Tools** | Runtime diagnostics panel, env switch, bundle size report (WeChat 4 MB limit), deploy & local server | `diagnostics.ts`, `env_config.ts`, `tools/` |
| **UI & Layout** | Full-screen adapter, Virtual Grid List, Tab Group, Modal | `resources/libs/utils/`, `full_screen_adapter.ts`, `virtual_grid_list/` |
| **Sample (Removable)** | Minimal playable game (`sample_game`) | `assets/bundles/sample_game/` |
| **Tests** | 29 Vitest test files running in Node | `tests/*.test.ts` |

---

## UI Component Library

[ccc-ui-components](https://github.com/tx7do/ccc-ui-components) is synced automatically on `npm install` via `tools/sync_libs.js` (pinned in `tools/libs.config.json`): `Toast`, `DropDown`, `QRCode`, and `TextMeshPro`.

---

## Directory Structure

```text
├── assets/
│   ├── bundles/                 # Game matrix (one bundle per game)
│   │   └── sample_game/         # Sample game (removable)
│   ├── home/                    # Lobby (code-built UI)
│   └── resources/
│       ├── common/              # Configs, manifest, audio, UBA config
│       ├── libs/                # Core utilities, platform layer, UBA SDK
│       └── splash/              # Splash page
├── docs/                        # Guides & index
├── open-data-context/           # WeChat Open Data Context sub-domain template
├── tests/                       # 29 Vitest test files
└── tools/                       # deploy, sign_manifest, gen_bundle_manifest, new_game, serve_hotupdate
```

---

## Single-Game vs Multi-Game Mode

| Mode | Entries in `game_list.json` |
|---|---|
| Single-Game | `1` |
| Multi-Game Matrix | `N` (`node tools/new_game.js <id> "Name"`) |

---

## Tests & Commands

| Command | Effect |
|---|---|
| `npm test` | Run all 29 Vitest test files in Node |
| `node tools/new_game.js <id> "Name"` | Scaffold a new game bundle & register it |
| `node tools/report_bundle_size.js --strict` | Check WeChat 4 MB main bundle budget |
| `node tools/serve_hotupdate.js` | Local hot-update static HTTP server |

---

## Documentation

Full index: [docs/README.md](docs/README.md)

- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) — From zero to preview and device testing
- [docs/GAME_DEV.md](docs/GAME_DEV.md) — Gameplay conventions and core utilities quick reference
- [docs/BUILD.md](docs/BUILD.md) — Build presets (WeChat / Douyin / Android / iOS)
- [docs/HOTUPDATE.md](docs/HOTUPDATE.md) — Remote bundles & HMAC manifest signing
- [docs/OPEN_DATA.md](docs/OPEN_DATA.md) — WeChat Open Data Context leaderboard
- [docs/UBA_GUIDE.md](docs/UBA_GUIDE.md) — GoWind UBA SDK integration & configuration
- Platform layer: [assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)

---

## Requirements

- **Cocos Creator 3.8**
- **Node.js** + **npm** + **git** (for `postinstall` component sync and Vitest tests)

## License

MIT
