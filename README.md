# CocosGameTemplate (Cocos Creator 3.8)

**English** | [简体中文](README.zh-CN.md) | [日本語](README.ja.md)

A ready-to-build game engineering template built with **Cocos Creator 3.8 + Asset Bundles**.

Out of the box you get a working splash screen, lobby, sample game, save system, localization, audio, event bus, remote bundle hot-updates, manifest HMAC signing, diagnostics, and Vitest unit tests. Put each game under `assets/bundles/<gameId>/` for built-in on-demand loading and remote hot-updates.

> **Container Model**: One codebase supports both **single-game** and **multi-game matrix** modes — controlled solely by the number of entries in `game_list.json` with zero code changes.

---

## Build Targets

WeChat Mini Game, Douyin Mini Game, Web, Android, and iOS. Platform differences are abstracted in `libs/platform/integration.ts`.

---

## Quick Start (30 Seconds)

```bash
npm install            # installs dependencies; postinstall syncs UI components via git
```

Open this folder in **Cocos Dashboard** → open the `splash` scene → click **Preview**:
Splash → Lobby → click the game to enter `sample_game`.

```bash
npm test               # run Vitest unit tests in Node (no Creator required)
```

---

## What's Included

| Capability | Location |
|---|---|
| Game matrix manifest (`game_list.json`) | `resources/common/data/game_list.json` + `configs/game_list.ts` |
| Game starter (with code-built loading overlay) | `resources/common/scripts/games/game_starter.ts` |
| Splash screen (SDK init → preload lobby) | `resources/splash/` |
| Stack-based Scene Manager | `resources/libs/utils/scene_manager.ts` |
| Resource Loader, Audio Manager, Modal, Object Pool, Tween | `resources/libs/utils/` |
| Lobby (code-built: game list / audio toggles / version) | `assets/home/` |
| Platform abstraction (WeChat / Douyin + analytics hooks) | `resources/libs/platform/integration.ts` |
| Hot-update pipeline (manifest / retry / offline fallback) | `libs/utils/hot_update_manager.ts` + `tools/gen_bundle_manifest.js` |
| Save System (redundant backup / recovery / migration / multi-slot) | `libs/utils/save_system.ts` |
| User Data & System Settings (music / SFX / vibration / FPS) | `configs/user_data.ts`, `configs/system_configs.ts` |
| EventBus & Localization (`zh`/`en` + placeholders) | `libs/utils/event_bus.ts`, `libs/utils/localization.ts` |
| Game Base (pause / result panel / share / return to hall) | `common/scripts/games/game_base.ts` |
| Level Flow & Level Select Panel | `libs/utils/level_flow.ts`, `widgets/level_select_panel.ts` |
| Share, Haptics, Diagnostics, Env Switch, Guide Runner | `libs/platform`, `libs/utils/`, `configs/env_config.ts` |
| WeChat Open Data Context (friends leaderboard) | `libs/utils/open_data_context.ts` + `open-data-context/` |
| Manifest HMAC signing | `libs/utils/manifest_sign.ts` + `tools/sign_manifest.js` |
| Bundle size report (WeChat 4 MB limit, `--strict`) | `tools/report_bundle_size.js` |
| New game scaffold | `node tools/new_game.js <gameId> "Display Name"` |
| Full-screen adapter, Virtual Grid List, Tab Group | `full_screen_adapter.ts`, `virtual_grid_list/`, `tab_button_group/` |
| Minimal playable sample (removable) | `assets/bundles/sample_game/` |

---

## UI Component Library (`ccc-ui-components`)

Pinned via `tools/libs.config.json` and synced automatically on `npm install` by `tools/sync_libs.js` (not committed into this repo): `Toast`, `DropDown`, `QRCode`, `TextMeshPro`.

---

## Directory Layout

```text
assets/
├── bundles/                 # Game matrix (one bundle per game)
│   └── sample_game/         # Sample game (removable)
├── home/                    # Lobby (code-built UI)
└── resources/
    ├── common/              # Configs, manifest, audio
    ├── libs/                # Scene, resource, audio, platform, pool, save, etc.
    └── splash/              # Splash page
```

---

## Documentation

Full index: [docs/README.md](docs/README.md)

- [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) — From zero to device
- [docs/BUILD.md](docs/BUILD.md) — Build presets (WeChat / Douyin / Android / iOS)
- [docs/HOTUPDATE.md](docs/HOTUPDATE.md) — Remote bundles & manifest HMAC signing
- [docs/OPEN_DATA.md](docs/OPEN_DATA.md) — WeChat Open Data Context leaderboard
- Platform guide: [assets/resources/libs/platform/README.md](assets/resources/libs/platform/README.md)
