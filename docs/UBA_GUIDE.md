# GoWind UBA Analytics Guide

This template integrates the **GoWind UBA** SDK under `assets/resources/libs/platform/uba/` with a unified facade (`assets/resources/libs/platform/uba_analytics.ts`) and config (`assets/resources/common/scripts/configs/uba_config.ts`).

## Configuration

Set your collector endpoint, `appId`, and `appSecret` in `uba_config.ts` (or via runtime override). Keep production secrets out of source control. When disabled or unconfigured, all tracking calls safely no-op.

## Usage (TypeScript)

```ts
import { ubaAnalytics } from '../libs/platform/uba_analytics';

ubaAnalytics.identify(10001);
ubaAnalytics.track('level_pass', { stage: '1-1' });
ubaAnalytics.resetUser();
```
