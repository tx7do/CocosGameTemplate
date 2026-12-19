import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 分享封装测试：微信/抖音各走平台 API，其余环境返回 false。
 */

const storage = makeStorage();
const ccState: any = {stub: null};

const wx = vi.hoisted(() => ({shareAppMessage: vi.fn()}));
const tt = vi.hoisted(() => ({shareAppMessage: vi.fn()}));

vi.mock('cc', () => {
    ccState.stub = ccStub(storage);
    return ccState.stub;
});

async function freshPlatform() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/platform/integration');
    return mod.IntegrationPlatform.instance;
}

function usePlatform(p: string) {
    ccState.stub.sys.platform = p;
}

beforeEach(() => {
    wx.shareAppMessage.mockClear();
    tt.shareAppMessage.mockClear();
    vi.unstubAllGlobals();
});

describe('平台分享封装', () => {
    it('微信：调用 shareAppMessage 并 resolve true', async () => {
        const P = await freshPlatform();
        usePlatform('wechat-game');
        vi.stubGlobal('wx', wx);

        const ok = await P.share({title: '来玩', query: 'from=test'});
        expect(ok).toBe(true);
        expect(wx.shareAppMessage).toHaveBeenCalledWith({title: '来玩', query: 'from=test'});
    });

    it('抖音：调用 tt.shareAppMessage', async () => {
        const P = await freshPlatform();
        usePlatform('bytedance-mini-game');
        vi.stubGlobal('tt', tt);

        const ok = await P.share({title: '来玩'});
        expect(ok).toBe(true);
        expect(tt.shareAppMessage).toHaveBeenCalled();
        expect(wx.shareAppMessage).not.toHaveBeenCalled();
    });

    it('其它环境：不可分享，resolve false', async () => {
        const P = await freshPlatform();
        usePlatform('');
        const ok = await P.share({title: 'x'});
        expect(ok).toBe(false);
    });
});
