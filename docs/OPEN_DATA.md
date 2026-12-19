# 微信开放数据域（好友排行榜）

微信限制：好友关系链数据只能在**独立子域**（Open Data Context）访问，子域绘制到 sharedCanvas，主域把它当普通纹理显示。

```
主域                                  子域（open-data-context/，纯 JS）
──────────────────────                ─────────────────────────────
OpenDataContext.postRanking(          wx.onMessage(msg)
  scoreKey, score)                      └─ wx.getFriendCloudStorage
     └─ postMessage ──────────────→          └─ rank.draw(ctx, canvas, …)
OpenDataContext.attachToSprite(sprite)     （sharedCanvas 持续刷新）
     └─ 定时把 sharedCanvas 刷进纹理
```

## 接入步骤

1. **上报分数**：玩家成绩变化时调
   ```ts
   OpenDataContext.postRanking('score', myScore);   // scoreKey 与子域一致
   ```
2. **显示排行榜**：建一个 Sprite，调
   ```ts
   OpenDataContext.attachToSprite(sprite, 10);   // 10fps 刷新，返回停止函数
   ```
3. **构建**：Creator 构建面板（微信小游戏）填：
   - 开放数据域代码目录：`open-data-context`
   - （该目录是纯 JS 子域，非 Creator 工程；排序/绘制逻辑在 `rank.js`，可测可改）

## 文件

| 文件 | 职责 |
|------|------|
| `open-data-context/game.js` | 子域入口：onMessage → getFriendCloudStorage → draw |
| `open-data-context/rank.js` | 排序/绘制纯函数（Node 侧单测覆盖） |
| `libs/utils/open_data_context.ts` | 主域封装：available / post / postRanking / attachToSprite |

## 已知边界

- 仅微信小游戏支持；其它平台 `available()` 为 false，所有方法安全空实现
- 好友数据有微信配额（每日拉取次数限制），排行榜建议定时刷新（默认 10fps 过高，真实产品建议 1~2fps 或仅在打开面板时 attach）
- `open-data-context/` 里的 keyList（当前 `score`）要与主域上报的 scoreKey 一致
- **真机验证未做**：子域绘制与配额行为需真机确认
