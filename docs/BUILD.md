# Build Guide

Build task configurations are provided as **presets** under `tools/build-presets/` with scene lists, start scene, bundle splits, and portrait orientation pre-configured. AppID and package names are left blank for your own values.

## Preset Files

| File | Platform | Pre-configured | Fill in yourself |
|---|---|---|---|
| `wechatgame.json` | WeChat Mini Game | Scenes / start scene / bundle splits / portrait / engine separation / high-performance mode / md5Cache | `appid`, ad unit IDs (`wechat.ts`) |
| `bytedance-mini-game.json` | Douyin Mini Game | Same as above + PhysX disabled | `appid`, ad unit IDs (`douyin.ts`) |
| `android.json` | Android App | Scenes / start scene / bundle splits / md5Cache | Package name (default `com.example.cocosgametemplate`), signing, icon |

## How to Use

Cocos Creator stores build profiles locally under `profiles/v2/packages/` (gitignored).

**Option A: Import presets (recommended)**

1. Close Cocos Creator (so it does not overwrite files on exit).
2. Copy `tools/build-presets/*.json` into `profiles/v2/packages/`.
3. Reopen the project → **Build** → parameters are pre-filled; enter your AppID and build.

**Option B: Fill manually in the Build panel**

| Setting | Value |
|---|---|
| Start scene | `splash` |
| Scene list | `splash` + `home/main` + `sample_game/game` |
| md5Cache | On |
| Debug | Off (for release) |
| WeChat / Douyin orientation | Portrait |
| WeChat extras | Enable "Separate Engine" & "High Performance Mode"; set main bundle compression to "Subpackage" |
| Android package name | `com.<your-domain>.<app-name>` |

## Build Artifacts

- Output directory: `build/<platform>/` (configurable via `buildPath` in the Build panel).
- Open WeChat / Douyin outputs in their respective DevTools for device preview.
- Android outputs a Gradle project; build APK/AAB in Android Studio.

## CLI Build (Optional)

Creator supports CLI builds once a task is saved as a named task in the local profiles:

```bash
"<COCOS_CREATOR_EXE>" --project <project-path> --build "<task-name>"
```

For CI, save the named task once and share the same `profiles/` configuration.

## Remote Bundle (Hot-Update) Toggle

By default all bundles are packed inside the main package for zero-config local development. When shipping hot-updates:

1. Select the bundle folder in **Assets** → Inspector → check **Is Remote Bundle**.
2. Set **Server** in the Build panel to your CDN root URL (matching `cdn` in `configs/env_config.ts`).
3. After building, run `node tools/gen_bundle_manifest.js` to generate the manifest.
4. Upload the entire `build/<platform>/remote/` directory to your CDN.

See [HOTUPDATE.md](HOTUPDATE.md) for the full pipeline.

## Known Boundaries

- Build profile schemas change across Creator versions; presets were exported from **3.8.8**. If a newer version cannot read them, use Option B.
- `start-scene`, `main`, and `internal` are built-in Creator bundles — do not delete them.
- `ios.json` contains only generic options; Bundle ID, signing, and certificates must be configured in Xcode on macOS.
