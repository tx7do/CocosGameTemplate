import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest';

/**
 * 热更链路运行时测试：mock 'cc' 的 assetManager 与环境配置，
 * 验证 HotUpdateManager 的核心契约——重试、清单、离线兜底。
 */

type LoadBundleCb = (err: Error | null, bundle?: object) => void;
type LoadRemoteCb = (err: Error | null, content?: unknown) => void;

const state = {
    loadBundleImpl: ((_name: string, _opts: any, cb: LoadBundleCb) => cb(null, {})) as any,
    loadRemoteImpl: ((_url: string, cb: LoadRemoteCb) => cb(null, {bundles: {}})) as any,
};

vi.mock('cc', () => {
    // 用通用桩打底（utils/scene_manager 等传递依赖需要 sys/view/resources 等符号）
    const stub: any = {
        sys: {localStorage: {getItem: () => null, setItem: () => {}}, platform: '', Platform: {}},
        view: {},
        resources: {},
        Asset: class {},
        AssetManager: class {},
        JsonAsset: class {},
        error: vi.fn(),
        log: vi.fn(),
        warn: vi.fn(),
    };
    stub.assetManager = {
        loadBundle: (...args: any[]) => state.loadBundleImpl(...args),
        loadRemote: (...args: any[]) => state.loadRemoteImpl(...args),
        getBundle: () => ({}),
    };
    return stub;
});

vi.mock('../assets/resources/common/scripts/configs/env_config', () => ({
    CURRENT_ENV: 'prod',
    ENV_CONFIG: {cdn: 'https://cdn.test'},
    getEnv: () => 'prod',
    getEnvConfig: () => ({cdn: 'https://cdn.test'}),
}));

async function freshManager() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/hot_update_manager');
    return mod.HotUpdateManager.instance;
}

beforeEach(() => {
    vi.useFakeTimers();
    state.loadBundleImpl = (_n: string, _o: any, cb: LoadBundleCb) => cb(null, {});
    state.loadRemoteImpl = (_u: string, cb: LoadRemoteCb) => cb(null, {bundles: {}});
});

afterEach(() => {
    vi.useRealTimers();
});

describe('HotUpdateManager（热更链路）', () => {
    it('一次成功：直接返回 true', async () => {
        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        await vi.advanceTimersByTimeAsync(0);
        expect(await p).toBe(true);
    });

    it('远端失败自动重试，第二次成功', async () => {
        let calls = 0;
        state.loadBundleImpl = (_n: string, _o: any, cb: LoadBundleCb) => {
            calls++;
            if (calls < 2) {
                cb(new Error('net fail'));
            } else {
                cb(null, {});
            }
        };

        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        await vi.advanceTimersByTimeAsync(2000); // 覆盖 1s 重试间隔
        expect(await p).toBe(true);
        expect(calls).toBe(2);
    });

    it('重试耗尽后做一次本地兜底；全失败则返回 false（3 远端 + 1 本地）', async () => {
        let calls = 0;
        state.loadBundleImpl = (_n: string, _o: any, cb: LoadBundleCb) => {
            calls++;
            cb(new Error('always fail'));
        };

        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        // 远端 3 次（间隔 1s + 2s）→ 本地兜底 1 次
        const finish = p.then((v) => ({v, calls}));
        await vi.advanceTimersByTimeAsync(5 * 1000);
        const result = await finish;
        expect(result.v).toBe(false);
        expect(result.calls).toBe(4);
    });

    it('重试耗尽但本地兜底可用时返回 true（离线可玩）', async () => {
        state.loadRemoteImpl = (_u: string, cb: LoadRemoteCb) =>
            cb(null, {bundles: {sample_game: {version: 'abc123'}}});
        let calls = 0;
        state.loadBundleImpl = (_n: string, opts: any, cb: LoadBundleCb) => {
            calls++;
            // 带版本号 = 远端尝试（清单存在时）→ 失败；不带版本号 = 本地兜底 → 成功
            if (opts && opts.version) {
                cb(new Error('cdn fail'));
            } else {
                cb(null, {});
            }
        };

        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        const finish = p.then((v) => ({v, calls}));
        await vi.advanceTimersByTimeAsync(5 * 1000);
        const result = await finish;
        expect(result.v).toBe(true);
        expect(result.calls).toBe(4);
    });

    it('清单拉取失败不阻塞：静默走本地加载（无重试）', async () => {
        state.loadRemoteImpl = (_u: string, cb: LoadRemoteCb) => cb(new Error('manifest 404'));
        let calls = 0;
        state.loadBundleImpl = (_n: string, _o: any, cb: LoadBundleCb) => {
            calls++;
            cb(null, {});
        };

        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        await vi.advanceTimersByTimeAsync(6000); // 清单 5s 超时
        expect(await p).toBe(true);
        expect(calls).toBe(1);
    });

    it('清单可用时 loadBundle 带上版本号（CDN 缓存失效）', async () => {
        state.loadRemoteImpl = (_u: string, cb: LoadRemoteCb) =>
            cb(null, {bundles: {sample_game: {version: 'abc123'}}});
        let seenOpts: any = null;
        state.loadBundleImpl = (_n: string, opts: any, cb: LoadBundleCb) => {
            seenOpts = opts;
            cb(null, {});
        };

        const M = await freshManager();
        const p = M.loadBundle('sample_game');
        await vi.advanceTimersByTimeAsync(0);
        expect(await p).toBe(true);
        expect(seenOpts).toEqual({version: 'abc123'});
    });
});
