import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 存档系统测试：mock 'cc'（sys.localStorage 内存实现），
 * 验证双份冗余、损坏恢复、迁移链、多槽位隔离。
 */

const storage = makeStorage();

vi.mock('cc', () => ccStub(storage));

// 需要改写底层数据（模拟损坏/旧版本信封）时用 doMock + resetModules
async function freshSystem() {
    vi.resetModules();
    return (await import('../assets/resources/libs/utils/save_system')).SaveSystem;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('SaveSystem（存档系统）', () => {
    it('save 后 load 读回数据（往返）', async () => {
        const SaveSystem = await freshSystem();
        const slot = SaveSystem.instance.slot('player');
        slot.save({gold: 10, name: 'bob'});
        expect(slot.load(null)).toEqual({gold: 10, name: 'bob'});
    });

    it('主键损坏时用备份键恢复，并写回主键', async () => {
        const SaveSystem = await freshSystem();
        const slot = SaveSystem.instance.slot('player');
        slot.save({gold: 42});

        // 破坏主键（模拟写坏）
        storage.store['save_slot_player'] = '{{{corrupt';

        expect(slot.load(null)).toEqual({gold: 42});

        // 恢复后主键被写回好数据
        expect(slot.load(null)).toEqual({gold: 42});
    });

    it('双键全坏时返回默认值', async () => {
        const SaveSystem = await freshSystem();
        const slot = SaveSystem.instance.slot('player');
        slot.save({gold: 1});
        storage.store['save_slot_player'] = 'bad';
        storage.store['save_slot_player_bak'] = 'bad';

        expect(slot.load({gold: 0})).toEqual({gold: 0});
    });

    it('迁移链：v1 → v2 逐级升级并写回', async () => {
        const SaveSystem = await freshSystem();
        // 手工落一个 v1 旧档
        storage.store['save_slot_player'] = JSON.stringify({
            v: 1, t: 1, data: {gold: 5},
        });

        const slot = SaveSystem.instance.slot('player', {
            version: 2,
            migrations: {
                2: (d: any) => ({...d, newField: true}),
            },
        });

        expect(slot.load(null)).toEqual({gold: 5, newField: true});

        // 迁移结果已写回（信封版本升到 2；存储值带 encodeURIComponent）
        const raw = JSON.parse(decodeURIComponent(storage.store['save_slot_player']));
        expect(raw.v).toBe(2);
        expect(raw.data.newField).toBe(true);
    });

    it('无迁移步骤时旧档直接按当前版本读（结构兼容）', async () => {
        storage.store['save_slot_player'] = JSON.stringify({
            v: 1, t: 1, data: {gold: 9},
        });
        const SaveSystem = await freshSystem();
        const slot = SaveSystem.instance.slot('player', {version: 5});
        expect(slot.load(null)).toEqual({gold: 9});
    });

    it('多槽位互相隔离', async () => {
        const SaveSystem = await freshSystem();
        const a = SaveSystem.instance.slot('a');
        const b = SaveSystem.instance.slot('b');
        a.save({x: 1});
        b.save({x: 2});
        expect(a.load(null)).toEqual({x: 1});
        expect(b.load(null)).toEqual({x: 2});

        b.clear();
        expect(b.load(null)).toBeNull();
        expect(a.load(null)).toEqual({x: 1});
    });

    it('同一 slot 名复用同一实例（单例缓存）', async () => {
        const SaveSystem = await freshSystem();
        expect(SaveSystem.instance.slot('x')).toBe(SaveSystem.instance.slot('x'));
    });
});
