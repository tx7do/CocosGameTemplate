import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 环境切换测试：本机覆盖（storage）优先于仓库默认。
 */

const storage = makeStorage();
vi.mock('cc', () => ccStub(storage));

async function freshEnv() {
    vi.resetModules();
    return await import('../assets/resources/common/scripts/configs/env_config');
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('环境切换', () => {
    it('仓库默认：dev 全本地', async () => {
        const env = await freshEnv();
        expect(env.getEnv()).toBe('dev');
        expect(env.getEnvConfig().cdn).toBe('');
    });

    it('setRuntimeEnv 覆盖生效，可切回', async () => {
        const env = await freshEnv();

        env.setRuntimeEnv('test');
        expect(env.getEnv()).toBe('test');
        expect(env.getEnvConfig().cdn).not.toBe('');

        env.setRuntimeEnv('dev');
        expect(env.getEnv()).toBe('dev');
        expect(env.getEnvConfig().cdn).toBe('');
    });

    it('storage 里的非法值被忽略', async () => {
        storage.store['runtime_env'] = JSON.stringify('hack_env');
        const env = await freshEnv();
        expect(env.getEnv()).toBe('dev');
    });
});
