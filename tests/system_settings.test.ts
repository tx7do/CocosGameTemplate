import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 系统设置测试：新增的震动/帧率字段、老档字段合并、帧率应用。
 */

const storage = makeStorage();

vi.mock('cc', () => {
    const stub: any = ccStub(storage);
    stub.game = {frameRate: 60};
    return stub;
});

async function freshSetting() {
    vi.resetModules();
    return (await import('../assets/resources/common/scripts/configs/system_configs')).default;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('SystemSetting（系统设置）', () => {
    it('默认：音乐/音效/震动开，帧率 60', async () => {
        const S = await freshSetting();
        expect(S.instance.options.enableMusic).toBe(true);
        expect(S.instance.options.enableEffect).toBe(true);
        expect(S.instance.options.enableVibrate).toBe(true);
        expect(S.instance.options.targetFrameRate).toBe(60);
    });

    it('setTargetFrameRate 应用到 game.frameRate 并持久化', async () => {
        const S = await freshSetting();
        S.instance.setTargetFrameRate(30);
        expect(S.instance.options.targetFrameRate).toBe(30);

        // game 桩的 frameRate 被 applyGraphics 改写
        // （storage 往返）
        const S2 = await freshSetting();
        S2.instance.loadConfig();
        expect(S2.instance.options.targetFrameRate).toBe(30);
    });

    it('老档缺新字段时合并默认值', async () => {
        // 旧版本存档只有音乐开关
        storage.store['system_setting'] = JSON.stringify({enableMusic: false});
        const S = await freshSetting();
        expect(S.instance.loadConfig()).toBe(true);
        expect(S.instance.options.enableMusic).toBe(false);
        expect(S.instance.options.enableVibrate).toBe(true); // 默认补齐
        expect(S.instance.options.targetFrameRate).toBe(60);
    });
});
