# Getting Started

This guide walks through the full loop: repository → editor → build → hot-update → device testing.

## 1. Prerequisites

- Node.js 20+ and `git`
- **Cocos Creator 3.8.x** (installed via Cocos Dashboard)
- WeChat / Douyin DevTools (for mini-game device debugging)

## 2. Clone & Install

```bash
git clone --recursive https://github.com/tx7do/CocosGameTemplate.git
cd CocosGameTemplate
npm install        # postinstall automatically syncs UI components (tools/sync_libs.js)
npm test           # Run Vitest unit tests (29 test files)
```

## 3. Run in the Editor

1. Open the project in **Cocos Dashboard** (the first open rebuilds `library/` and `temp/`).
2. Double-click `assets/resources/splash/scenes/splash.scene` → click **Preview**.
3. Expected flow: **Splash → Lobby (title / coins / game list / settings) → Sample Game (score / pause / return to lobby)**.
4. Test the Lobby **Settings** panel: language switch, music/SFX, vibration, frame rate, and cache clear.

## 4. Create Your Own Game

```bash
npm run new:game -- my_game "My Game"
```

- Duplicates the sample bundle, rewrites all UUIDs, and registers it in `game_list.json`.
- Edit gameplay inside `assets/bundles/my_game/` (entry script: `scripts/sample_main.ts`).
- The new game appears automatically in the Lobby.

## 5. Build

Build presets live in `tools/build-presets/` (import steps in [BUILD.md](BUILD.md)):

| Target | Notes |
|---|---|
| WeChat Mini Game | Enter AppID + ad unit IDs in `wechat.ts` → build → open in WeChat DevTools |
| Douyin Mini Game | Enter AppID + ad unit IDs in `douyin.ts` → build |
| Android | Enter package name → build → package in Android Studio |
| iOS | Export Xcode project → sign & build on **macOS + Xcode** |

After building, inspect bundle sizes:

```bash
npm run size -- build/wechatgame     # Enforces WeChat 4 MB main package budget
```

## 6. Hot-Update (Remote Bundles)

1. Check **Is Remote Bundle** on the target bundle (leave unchecked for local dev).
2. Set the Build panel **Server** URL to your CDN (matching `configs/env_config.ts`).
3. Run `node tools/gen_bundle_manifest.js` (and optionally `node tools/sign_manifest.js`).
4. Upload `build/<platform>/remote/` to your CDN.
5. Local CDN testing: `npm run serve -- build/wechatgame 7788`.

See [HOTUPDATE.md](HOTUPDATE.md) for details.

## 7. Environment Switching

`configs/env_config.ts` defaults to `dev` (all local). To point a device build at the test CDN:

```bash
node tools/deploy.js ...
```

Override `runtime_env` in storage (`setRuntimeEnv('test')`, takes effect on restart); switch back with `setRuntimeEnv('dev')`.

## 8. Troubleshooting

- Before committing: `npm test`
- Runtime diagnostics: `Diagnostics.instance.run()` or `Diagnostics.instance.showPanel(canvas)` on device
- Build/hot-update/platform details: [BUILD.md](BUILD.md) | [HOTUPDATE.md](HOTUPDATE.md) | [platform/README](../assets/resources/libs/platform/README.md)
