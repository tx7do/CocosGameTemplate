import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 返回键平台接口测试：抖音走 tt.onBackPress 拦截；微信空实现（不支持拦截）；注销走 offBackPress。
 */

const storage = makeStorage();
const tt = vi.hoisted(() => {
    const state: any = {captured: null};
    return {
        state,
        onBackPress: vi.fn((cb: any) => {
            state.captured = cb;
        }),
        offBackPress: vi.fn(),
    };
});

const ccState: any = {stub: null};

vi.mock('cc', () => {
    ccState.stub = ccStub(storage);
    return ccState.stub;
});

async function freshPlatform() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/platform/integration');
    return mod.IntegrationPlatform.instance;
}

function usePlatform(sysPlatform: string) {
    ccState.stub.sys.platform = sysPlatform;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
    tt.onBackPress.mockClear();
    tt.offBackPress.mockClear();
    tt.state.captured = null;
    vi.stubGlobal('tt', tt);
});

describe('平台返回键接口', () => {
    it('抖音：注册 → 回调可达 → 注销', async () => {
        const P = await freshPlatform();
        usePlatform('bytedance-mini-game');

        let called: any = null;
        P.onBackPress((res) => {
            called = res;
        });
        expect(tt.onBackPress).toHaveBeenCalled();
        tt.state.captured('payload');
        expect(called).toBe('payload');

        P.onBackPress(null);
        expect(tt.offBackPress).toHaveBeenCalled();
    });

    it('微信：接口存在但不拦截（空实现不抛错）', async () => {
        const P = await freshPlatform();
        usePlatform('wechat-game');
        expect(() => P.onBackPress(() => {})).not.toThrow();
        expect(tt.onBackPress).not.toHaveBeenCalled();
    });

    it('其它平台：空实现', async () => {
        const P = await freshPlatform();
        usePlatform('');
        expect(() => P.onBackPress(() => {})).not.toThrow();
        expect(tt.onBackPress).not.toHaveBeenCalled();
    });
});
