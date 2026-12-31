# Game Development Guide

A practical reference for writing gameplay code inside **CocosGameTemplate** (Cocos Creator 3.8 + Asset Bundles).

## Where Code & Assets Live

```text
assets/
├── bundles/
│   └── <game_id>/           # Isolated game bundle (on-demand & remote hot-updatable)
│       ├── scenes/game.scene # Entry scene (fixed name loaded by GameStarter)
│       └── scripts/         # Gameplay TypeScript code
├── home/                    # Lobby UI (code-built)
└── resources/
    ├── common/              # Shared configs, game_list.json, audio, i18n, UBA config
    ├── libs/                # Core utilities, platform abstraction, UBA SDK
    └── splash/              # Splash page
```

Create a new game bundle:

```bash
node tools/new_game.js my_game "My Game"
```

**Conventions**:
- Bundle folder name = `game_id` = `scene` field in `game_list.json`.
- Entry scene path is fixed at `scenes/game`.
- Keep base-package code lean (WeChat Mini Game enforces a 4 MB main bundle budget; verify with `node tools/report_bundle_size.js --strict`).

## Core Utilities Quick Reference

| Need | Module |
|---|---|
| Scene navigation (stack-based, params, back) | `resources/libs/utils/scene_manager.ts` |
| Resource loading | `resources/libs/utils/res/res_loader.ts` |
| Audio (BGM / SFX / persistent toggles) | `resources/libs/utils/audio_manager.ts` |
| Modal dialogs | `resources/libs/utils/modal.ts` |
| Object pool / Tween | `resources/libs/utils/object_pool.ts`, `tween.ts` |
| Decoupled EventBus | `resources/libs/utils/event_bus.ts` |
| Multi-slot redundant Save System | `resources/libs/utils/save_system.ts` |
| Localization (`zh`/`en` + placeholders) | `resources/libs/utils/localization.ts` |
| System settings (music/SFX/vibration/FPS) | `resources/common/scripts/configs/system_configs.ts` |
| User data (coins/progress) | `resources/common/scripts/configs/user_data.ts` |
| Game base (pause, result panel, share, return to hall) | `resources/common/scripts/games/game_base.ts` |
| Level flow & select panel | `resources/libs/utils/level_flow.ts`, `widgets/level_select_panel.ts` |
| Onboarding guide queue | `resources/libs/utils/guide_runner.ts` |
| Haptics (respects settings toggle) | `resources/libs/utils/haptics.ts` |
| Runtime diagnostics | `resources/libs/utils/diagnostics.ts` |
| Platform abstraction & analytics | `resources/libs/platform/integration.ts`, `uba_analytics.ts` |

## Entry, Pause & Exit Flow

- `GameStarter` (`resources/common/scripts/games/game_starter.ts`) displays a loading overlay, resolves/downloads the remote bundle via `HotUpdateManager`, and loads `scenes/game`.
- Extend or reuse `game_base.ts` for scheduler-level pause, result panel display, sharing, and returning to the lobby.
- Return to the lobby through the scene manager instead of hard-resetting state.

## Diagnostics & Environment Switching

- Run startup health checks via `Diagnostics.instance.run()` or mount an on-device panel with `Diagnostics.instance.showPanel(canvas)`.
- Override the runtime environment (`dev` / `test` / `prod`) with `setRuntimeEnv(...)` in `configs/env_config.ts` (takes effect on restart).

## Removing the Sample Game (`sample_game`)

When replacing `assets/bundles/sample_game/` with your own game, remove its corresponding entries from:
1. `resources/common/data/game_list.json`
2. `GameScene` enum in `configs/scene_list.ts`
3. Lobby button wiring in `assets/home/main.ts`

## Testing

```bash
npm test               # Run all 29 Vitest unit test files in Node (no Creator required)
```

For engine-lifecycle code (scene components), verify in Creator **Preview** or on target device DevTools.
