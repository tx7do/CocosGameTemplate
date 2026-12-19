import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 存档系统测试：mock 'cc'（sys.localStorage 内存实现），
 * 验证 user_data 的读写往返、金币增减、游戏进度取大逻辑。
 */

const storage = makeStorage();

vi.mock('cc', () => ccStub(storage));

async function freshManager() {
    vi.resetModules();
    return (await import('../assets/resources/common/scripts/configs/user_data')).default;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('UserDataManager（存档）', () => {
    it('无存档时 loadUserData 返回 false，默认金币 0', async () => {
        const M = await freshManager();
        expect(M.instance.loadUserData()).toBe(false);
        expect(M.instance.gold).toBe(0);
    });

    it('加分写入存档，重载后可读回（往返）', async () => {
        const M = await freshManager();
        M.instance.loadUserData();

        M.instance.increaseGold = 7;
        expect(M.instance.gold).toBe(7);

        // 模拟重启：全新实例从 storage 读回
        const M2 = await freshManager();
        M2.instance.loadUserData();
        expect(M2.instance.gold).toBe(7);
    });

    it('setGameLevel 取历史最大值，不会倒退', async () => {
        const M = await freshManager();
        M.instance.loadUserData();

        M.instance.setGameLevel(1001, 5);
        M.instance.setGameLevel(1001, 3);
        expect(M.instance.getGameLevel(1001)).toBe(5);

        const M2 = await freshManager();
        M2.instance.loadUserData();
        expect(M2.instance.getGameLevel(1001)).toBe(5);
        expect(M2.instance.getGameLevel(9999)).toBe(0); // 未玩过的游戏默认 0
    });

    it('老档缺字段时补默认值（不抛错）', async () => {
        // 模拟旧版本存档：只有 gold
        storage.store['user_data'] = JSON.stringify({gold: 3});
        const M = await freshManager();
        expect(() => M.instance.loadUserData()).not.toThrow();
        expect(M.instance.gold).toBe(3);
        expect(M.instance.getGameLevel(1001)).toBe(0);
    });
});
