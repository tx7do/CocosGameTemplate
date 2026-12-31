# WeChat Open Data Context (Friends Leaderboard)

WeChat restricts friends social graph data to an isolated **Open Data Context** sub-domain. The sub-domain renders to `sharedCanvas`, which the main domain displays as a regular texture.

```text
Main Domain                            Sub-domain (open-data-context/, pure JS)
──────────────────────                 ────────────────────────────────────────
OpenDataContext.postRanking(           wx.onMessage(msg)
  scoreKey, score)                       └─ wx.getFriendCloudStorage
     └─ postMessage ───────────────→          └─ rank.draw(ctx, canvas, …)
OpenDataContext.attachToSprite(sprite)     (updates sharedCanvas)
     └─ copies sharedCanvas to texture
```

## Integration Steps

1. **Submit score** whenever the player's score updates:
   ```ts
   OpenDataContext.postRanking('score', myScore);   // scoreKey must match sub-domain
   ```
2. **Display leaderboard** on a `Sprite`:
   ```ts
   const stop = OpenDataContext.attachToSprite(sprite, 10); // fps refresh rate
   ```
3. **Configure Build** (WeChat Mini Game Build panel):
   - Set **Open Data Context** directory to `open-data-context` (pure JS sub-domain; sorting/drawing lives in `rank.js`).

## Files

| File | Responsibility |
|---|---|
| `open-data-context/game.js` | Sub-domain entry: `onMessage` → `getFriendCloudStorage` → `draw` |
| `open-data-context/rank.js` | Pure sorting/drawing functions (unit-tested in Node) |
| `libs/utils/open_data_context.ts` | Main-domain facade: `available` / `post` / `postRanking` / `attachToSprite` |

## Known Boundaries

- Supported on **WeChat Mini Game only**; on other platforms `available()` returns `false` and all calls no-op safely.
- WeChat enforces daily fetch quotas on friend cloud storage — for production, prefer refreshing at 1–2 fps or only while the leaderboard panel is open.
- Keep `keyList` in `open-data-context/` (default: `score`) aligned with your `scoreKey`.
- Real-device verification is required for rendering and quota behavior.
