/**
 * 'cc' 模块的测试桩。
 * 只覆盖被测链路用到的符号；被测模块透过 db:// 别名导入本仓库源码，
 * 所以这里 mock 的是 'cc' 本身，源码保持零改动。
 */
import {vi} from 'vitest';

export function makeStorage() {
    const store: Record<string, string> = {};
    return {
        store,
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => {
            store[k] = v;
        },
        removeItem: (k: string) => {
            delete store[k];
        },
    };
}

/** 常规桩：storage / 平台判定 / 引擎全局 / 空转的日志与资源符号 */
export function ccStub(storage = makeStorage()) {
    return {
        sys: {
            localStorage: storage,
            platform: '',
            Platform: {WECHAT_GAME: 'wechat-game', BYTEDANCE_MINI_GAME: 'bytedance-mini-game'},
        },
        game: {frameRate: 60},
        director: {
            getScene: () => null,
            getScheduler: () => ({pauseTarget: vi.fn(), resumeTarget: vi.fn()}),
        },
        view: {},
        resources: {},
        assetManager: {},
        js: {},
        Asset: class {},
        AssetManager: class {},
        JsonAsset: class {},
        AudioClip: class {},
        Node: class {},
        error: vi.fn(),
        log: vi.fn(),
        warn: vi.fn(),
    };
}
