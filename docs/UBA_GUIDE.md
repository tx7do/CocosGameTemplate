# GoWind UBA 埋点接入指南

本模板已在 `assets/resources/libs/platform/uba/` 集成 **GoWind UBA** SDK，并通过统一门面 `assets/resources/libs/platform/uba_analytics.ts` 与配置 `assets/resources/common/scripts/configs/uba_config.ts` 提供调用入口。

## 配置方式

在 `uba_config.ts`（或运行时覆盖配置）中填写 collector 地址、`appId` 与 `appSecret`。生产环境密钥请勿提交到版本库；未启用或未配置时所有埋点调用自动降级为 no-op。

## 调用示例（TypeScript）

```ts
import { ubaAnalytics } from '../libs/platform/uba_analytics';

ubaAnalytics.identify(10001);
ubaAnalytics.track('level_pass', { stage: '1-1' });
ubaAnalytics.resetUser();
```
