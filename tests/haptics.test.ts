import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 震动封装测试：受系统设置「震动」开关控制。
 */

const storage = makeStorage();
const mockIntegration = vi.hoisted(() => ({
    vibrate: vi.fn(),
    getStorage: () => null,
    setStorage: vi.fn(),
}));

vi.mock('cc', () => ccStub(storage));
vi.mock('../assets/resources/libs/platform/integration', () => ({
    IntegrationPlatform: {instance: mockIntegration},
}));

async function freshHaptics() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/haptics');
    const sys = await import('../assets/resources/common/scripts/configs/system_configs');
    return {Haptics: mod.Haptics, Sys: sys.default};
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
    mockIntegration.vibrate.mockClear();
});

describe('Haptics（震动）', () => {
    it('开关默认开：调用透传平台震动', async () => {
        const {Haptics, Sys} = await freshHaptics();
        Sys.instance.enableVibrate(true);
        Haptics.vibrate();
        expect(mockIntegration.vibrate).toHaveBeenCalledWith(false);
        Haptics.vibrate(true);
        expect(mockIntegration.vibrate).toHaveBeenCalledWith(true);
    });

    it('开关关闭：不透传', async () => {
        const {Haptics, Sys} = await freshHaptics();
        Sys.instance.enableVibrate(false);
        Haptics.vibrate();
        Haptics.vibrate(true);
        expect(mockIntegration.vibrate).not.toHaveBeenCalled();
    });
});
