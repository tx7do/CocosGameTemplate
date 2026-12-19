import {describe, expect, it, vi} from 'vitest';
import {ccStub} from './helpers/cc-mock';

vi.mock('cc', () => ccStub());

/**
 * 环境配置契约：仓库默认必须是 dev（全本地）——
 * 任何人克隆下来直接 Preview，不应有远端依赖。
 */
describe('env_config（环境配置）', () => {
    it('仓库默认环境为 dev 且不配 CDN（全本地）', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/env_config');
        expect(mod.CURRENT_ENV).toBe('dev');
        expect(mod.ENV_CONFIG.cdn).toBe('');
    });

    it('test/prod 环境必须配置 CDN（防止忘配就发版）', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/env_config');
        expect(mod.ENV_MAP.test.cdn).not.toBe('');
        expect(mod.ENV_MAP.prod.cdn).not.toBe('');
    });
});
