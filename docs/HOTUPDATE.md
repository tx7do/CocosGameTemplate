# Hot-Update Pipeline (Remote Bundles)

This template uses **remote bundles + version manifest + retry + offline fallback**. Because Cocos Creator compiles TypeScript to JavaScript inside each bundle, both **assets and code** hot-update together — no separate DLL hot-update mechanism is needed.

```text
Build Time                                Runtime
─────────────────────────                 ─────────────────────────
Enable "Is Remote Bundle"                 Enter game (GameStarter)
     ↓ Build build/<platform>/remote/          ↓
node tools/gen_bundle_manifest.js         HotUpdateManager.loadBundle
     ↓ Generates remote/manifest.json          ├─ Fetch CDN/manifest.json (once per session; silent on failure)
Upload remote/ directory to CDN                ├─ loadBundle(name, { version }) (auto download & cache)
                                               ├─ Retry ×3 (1s / 2s / 3s backoff)
                                               └─ Fallback to local / cached bundle on failure
```

## Enabling Remote Bundles

1. In the **Assets** panel, select the bundle directory (e.g. `bundles/sample_game`) → Inspector → check **Is Remote Bundle**. Keep unchecked during everyday local development.
2. In the **Build** panel, set **Server** to your CDN root URL (matching `cdn` in `configs/env_config.ts`) and build.
3. Run `node tools/gen_bundle_manifest.js` (auto-detects `build/<platform>/remote/`).
4. Upload the entire `remote/` directory (including `manifest.json`) to your CDN.
5. Verify on a real device.

## Runtime Behavior (`libs/utils/hot_update_manager.ts`)

- **Environment switch**: controlled by `CURRENT_ENV` in `configs/env_config.ts`. `dev` has no CDN (100% local); `test` / `prod` enable remote loading.
- **Version manifest**: each bundle version is the MD5 of its `config.json`, passed to `loadBundle(name, { version })` for safe CDN cache invalidation.
- **Retry**: retries failed remote loads 3 times (`1s / 2s / 3s`), then falls back to local or previously cached bundles.
- **Silent manifest failure**: inability to fetch the manifest never blocks entering the game.
- **Progress**: loading overlay splits progress into *Downloading* and *Loading*.

## Manifest Signing (Optional)

Protects `manifest.json` against CDN tampering or accidental mis-deployments by appending an HMAC-SHA256 `sig` field:

```bash
node tools/sign_manifest.js --genkey    # Generate key in configs/manifest_key.ts and sign
node tools/sign_manifest.js             # Re-sign after gen_bundle_manifest.js on every build
```

- Empty key disables verification (default, backward compatible).
- HMAC is symmetric — protects against CDN tampering/mistakes, not reverse-engineering of the client binary. Use Ed25519 if stronger protection is required.
- Cross-checked against Node `crypto` in `tests/manifest_sign.test.ts`.

## Known Boundaries

- Remote caching policies on Web/Mini Games are managed by the host platform; native cache paths are managed by Creator.
- Base-package bundles (not marked remote) do not hot-update — the splash and lobby intentionally stay in the base package.
- The manifest is fetched once per session.
