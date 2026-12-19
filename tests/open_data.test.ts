import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 微信开放数据域主域封装测试（mock wx 全局）：
 * 可用性判定 / postRanking 消息内容 / attachToSprite 定时刷纹理 / 不可用环境兜底。
 */

const storage = makeStorage();
const ctxMock = vi.hoisted(() => ({
    postMessage: vi.fn(),
    canvas: {width: 400, height: 300},
}));

vi.mock('cc', () => {
    const stub: any = ccStub(storage);
    stub.ImageAsset = class {
        constructor(public source: any) {}
    };
    stub.Texture2D = class {
        image: any = null;
        uploadData = vi.fn();
    };
    stub.SpriteFrame = class {
        texture: any = null;
    };
    stub.Sprite = class {};
    stub.assetManager = {loadRemote: vi.fn()};
    stub.director = {
        getScene: () => null,
        getScheduler: () => ({pauseTarget: vi.fn(), resumeTarget: vi.fn()}),
        addPersistRootNode: vi.fn(),
        on: vi.fn(),
        off: vi.fn(),
    };
    (globalThis as any).__odStub = stub;
    return stub;
});

async function fresh() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/open_data_context');
    return mod.OpenDataContext;
}

function useWechatPlatform() {
    (globalThis as any).__odStub.sys.platform = 'wechat-game';
}

function useWx(withCtx = true) {
    const wxAny: any = {
        getOpenDataContext: () => (withCtx ? ctxMock : null),
    };
    vi.stubGlobal('wx', wxAny);
    return wxAny;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
    ctxMock.postMessage.mockClear();
    ctxMock.canvas = {width: 400, height: 300};
    const stub = (globalThis as any).__odStub;
    if (stub) {
        stub.sys.platform = '';
    }
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('OpenDataContext（微信开放数据域）', () => {
    it('微信平台且子域可用：available true', async () => {
        const OD = await fresh();
        useWechatPlatform();
        useWx(true);
        expect(OD.available()).toBe(true);
    });

    it('非微信平台：available false，post/attach 安全空实现', async () => {
        const OD = await fresh();
        useWx(true);
        const sprite = new ((globalThis as any).__odStub.Sprite)();

        expect(OD.available()).toBe(false);
        expect(() => OD.post({action: 'x'})).not.toThrow();
        expect(() => OD.postRanking('score', 7)).not.toThrow();
        expect(ctxMock.postMessage).not.toHaveBeenCalled();

        const stop = OD.attachToSprite(sprite);
        expect(sprite.spriteFrame).toBeUndefined(); // 未创建纹理
        stop();
    });

    it('微信但无子域上下文：available false', async () => {
        const OD = await fresh();
        useWechatPlatform();
        useWx(false);
        expect(OD.available()).toBe(false);
    });

    it('postRanking：postMessage 收到结构化消息', async () => {
        const OD = await fresh();
        useWechatPlatform();
        useWx(true);

        OD.postRanking('score', 7);
        expect(ctxMock.postMessage).toHaveBeenCalledWith({action: 'ranking', scoreKey: 'score', score: 7});
    });

    it('attachToSprite：定时把 sharedCanvas 刷进纹理，stop 后停止', async () => {
        vi.useFakeTimers({toFake: ['setInterval', 'clearInterval']});
        const OD = await fresh();
        useWechatPlatform();
        useWx(true);

        const stub = (globalThis as any).__odStub;
        const sprite = new stub.Sprite();
        const stop = OD.attachToSprite(sprite, 10);

        const sf = sprite.spriteFrame;
        expect(sf).toBeTruthy();
        expect(sf.texture.image.source).toBe(ctxMock.canvas);

        await vi.advanceTimersByTimeAsync(250);
        const callsAfter = stub.assetManager ? 0 : 0; // uploadData 挂在 Texture2D 实例上
        const texture = sf.texture;
        expect(texture.uploadData.mock.calls.length).toBeGreaterThanOrEqual(1);

        stop();
        const before = texture.uploadData.mock.calls.length;
        await vi.advanceTimersByTimeAsync(500);
        expect(texture.uploadData.mock.calls.length).toBe(before);
        void callsAfter;
    });
});
