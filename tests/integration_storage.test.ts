import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

const storage = makeStorage();

vi.mock('cc', () => ccStub(storage));

async function freshIntegration() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/platform/integration');
    const envMod = await import('../assets/resources/common/scripts/configs/env_config');
    return {platform: mod.IntegrationPlatform.instance, envMod};
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('IntegrationPlatform Storage（falsy 与损坏保护）', () => {
    it('完整保留 false / 0 / 空串，不再篡改为 {}', async () => {
        const {platform} = await freshIntegration();

        platform.setStorage('bool_false', false);
        expect(platform.getStorage('bool_false')).toBe(false);

        platform.setStorage('num_zero', 0);
        expect(platform.getStorage('num_zero')).toBe(0);

        platform.setStorage('empty_str', '');
        expect(platform.getStorage('empty_str')).toBe('');
    });

    it('JSON 解析失败返回 null（不伪装成空对象）', async () => {
        const {platform} = await freshIntegration();
        storage.store['broken'] = encodeURIComponent('{not-json');
        expect(platform.getStorage('broken')).toBeNull();
    });

    it('setRuntimeEnv 切回默认环境时清除覆盖', async () => {
        const {platform, envMod} = await freshIntegration();
        envMod.setRuntimeEnv('test');
        expect(envMod.getEnv()).toBe('test');

        envMod.setRuntimeEnv(envMod.CURRENT_ENV);
        expect(platform.getStorage('runtime_env')).toBeNull();
        expect(envMod.getEnv()).toBe(envMod.CURRENT_ENV);
    });
});
