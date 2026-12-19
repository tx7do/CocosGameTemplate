import {describe, expect, it, vi} from 'vitest';
import {ccStub} from './helpers/cc-mock';

/**
 * 缓存清理测试：只清游戏 bundle，保留 main/internal/resources/start-scene。
 */

vi.mock('cc', () => {
    const stub: any = ccStub();
    const bundles = new Map<string, any>([
        ['main', {name: 'main'}],
        ['resources', {name: 'resources'}],
        ['internal', {name: 'internal'}],
        ['start-scene', {name: 'start-scene'}],
        ['sample_game', {name: 'sample_game'}],
        ['my_game', {name: 'my_game'}],
    ]);
    stub.assetManager.bundles = bundles;
    stub.assetManager.removeBundle = vi.fn();
    (globalThis as any).__cacheStub = stub;
    return stub;
});

describe('CacheUtils（缓存清理）', () => {
    it('清除游戏 bundle，保留引擎/主包', async () => {
        vi.resetModules();
        const {CacheUtils} = await import('../assets/resources/libs/utils/cache_utils');
        const cleared = CacheUtils.clearGameBundles();

        expect(cleared).toEqual(['sample_game', 'my_game']);
        const stub = (globalThis as any).__cacheStub;
        expect(stub.assetManager.removeBundle).toHaveBeenCalledTimes(2);
    });
});
