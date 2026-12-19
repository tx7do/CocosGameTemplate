import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 运行时诊断测试：逐项体检（引擎/环境/storage/场景/已加载 bundle/远端清单）。
 */

const storage = makeStorage();
const loadRemoteImpl = vi.hoisted(() => vi.fn());

vi.mock('cc', () => {
    const stub: any = ccStub(storage);
    stub.game = {frameRate: 60};
    stub.director = {
        getScene: () => ({name: 'main'}),
        getScheduler: () => ({pauseTarget: vi.fn(), resumeTarget: vi.fn()}),
    };
    stub.assetManager = {
        bundles: {resources: {}, sample_game: {}},
        loadRemote: loadRemoteImpl,
    };
    return stub;
});

async function freshDiagnostics() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/diagnostics');
    return mod.Diagnostics.instance;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
    loadRemoteImpl.mockReset();
});

describe('Diagnostics（运行时诊断）', () => {
    it('dev 环境：无远端项，storage/引擎/场景/bundle 全过', async () => {
        const D = await freshDiagnostics();
        const items = await D.run();

        const byName = Object.fromEntries(items.map((i) => [i.name, i]));
        expect(byName['storage 读写'].ok).toBe(true);
        expect(byName['当前场景'].detail).toBe('main');
        expect(byName['已加载 bundle'].ok).toBe(true);
        expect(items.find((i) => i.name === '远端清单')).toBeUndefined(); // dev 无 CDN 不查
    });

    it('test 环境（配 CDN）：远端清单可达性被检查', async () => {
        storage.store['runtime_env'] = JSON.stringify('test');
        loadRemoteImpl.mockImplementation((_url: string, cb: (err: any, content?: any) => void) =>
            cb(null, {bundles: {a: {}, b: {}}}),
        );

        const D = await freshDiagnostics();
        const items = await D.run();
        const remote = items.find((i) => i.name === '远端清单')!;
        expect(remote.ok).toBe(true);
        expect(remote.detail).toContain('2 个 bundle');
    });

    it('storage 异常：对应项失败但不抛错', async () => {
        vi.mocked(ccStub).mockRestore?.();
        // 直接破坏 localStorage 桩
        const getItem = storage.getItem;
        (storage as any).getItem = () => {
            throw new Error('boom');
        };
        const D = await freshDiagnostics();
        const items = await D.run();
        (storage as any).getItem = getItem;

        const storageItem = items.find((i) => i.name === 'storage 读写')!;
        expect(storageItem.ok).toBe(false);
    });
});
