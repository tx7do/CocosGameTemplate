import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 关卡流程测试：解锁持久化、complete 解锁下一关、next/goto 边界。
 */

const storage = makeStorage();
vi.mock('cc', () => ccStub(storage));

async function fresh() {
    vi.resetModules();
    const lf = await import('../assets/resources/libs/utils/level_flow');
    const ud = await import('../assets/resources/common/scripts/configs/user_data');
    ud.default.instance.loadUserData();
    return {LF: lf.LevelFlow.instance, UD: ud.default.instance};
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('LevelFlow（关卡流程）', () => {
    it('begin：当前关落在最高解锁关（首玩=0）', async () => {
        const {LF} = await fresh();
        LF.begin({gameId: 1001, totalLevels: 20});
        expect(LF.current).toBe(0);
        expect(LF.total).toBe(20);
        expect(LF.isUnlocked(0)).toBe(true);
        expect(LF.isUnlocked(1)).toBe(false);
    });

    it('complete：通关解锁下一关并持久化（新实例可读回）', async () => {
        const {LF, UD} = await fresh();
        LF.begin({gameId: 1001, totalLevels: 20});

        LF.complete(); // 第 0 关通关 → 解锁 1
        expect(LF.isUnlocked(1)).toBe(true);

        const LF2 = (await import('../assets/resources/libs/utils/level_flow')).LevelFlow;
        void LF2;
        const ud2 = await import('../assets/resources/common/scripts/configs/user_data');
        const M2 = ud2.default.instance;
        M2.loadUserData();
        expect(M2.getGameLevel(1001)).toBe(1); // 已持久化
        void UD;
    });

    it('next：有下一关且已解锁才推进；越界返回 false', async () => {
        const {LF, UD} = await fresh();
        LF.begin({gameId: 1001, totalLevels: 2});

        LF.complete();
        expect(LF.next()).toBe(true);
        expect(LF.current).toBe(1);

        LF.complete(); // 最后一关通关：解锁不越界
        expect(LF.unlocked()).toBe(1);
        expect(UD.getGameLevel(1001)).toBe(1);
        expect(LF.hasNext()).toBe(false);
        expect(LF.next()).toBe(false);
        expect(LF.current).toBe(1);
    });

    it('goto：已解锁可跳，未解锁拒绝', async () => {
        const {LF} = await fresh();
        LF.begin({gameId: 1001, totalLevels: 20});

        expect(LF.goto(3)).toBe(false);
        LF.complete();
        expect(LF.goto(1)).toBe(true);
        expect(LF.current).toBe(1);
        expect(LF.goto(99)).toBe(false);
    });

    it('restart 语义：下标不变', async () => {
        const {LF} = await fresh();
        LF.begin({gameId: 1001, totalLevels: 20});
        LF.complete();
        LF.next();
        LF.restart();
        expect(LF.current).toBe(1);
    });
});
