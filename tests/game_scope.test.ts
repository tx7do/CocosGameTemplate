import {describe, expect, it, beforeEach, vi} from 'vitest';

/**
 * 退出清场作用域测试：逆序执行、begin 重置、作用域隔离。
 */

async function fresh() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/game_scope');
    return mod.GameScope.instance;
}

beforeEach(() => {
    vi.resetModules();
});

describe('GameScope（退出清场作用域）', () => {
    it('end 时按登记逆序执行清理', async () => {
        const S = await fresh();
        const order: string[] = [];
        S.begin('g');
        S.add('g', () => order.push('first'));
        S.add('g', () => order.push('second'));
        S.add('g', () => order.push('third'));
        S.end('g');
        expect(order).toEqual(['third', 'second', 'first']);
        expect(S.has('g')).toBe(false);
    });

    it('begin 重入会先执行上一轮未 end 的清理', async () => {
        const S = await fresh();
        const calls: string[] = [];
        S.begin('g');
        S.add('g', () => calls.push('old'));
        S.begin('g'); // 重置
        S.add('g', () => calls.push('new'));
        S.end('g');
        expect(calls).toEqual(['old', 'new']);
    });

    it('作用域之间互相隔离；清理抛错不中断后续', async () => {
        const S = await fresh();
        const ran: string[] = [];
        S.begin('a');
        S.begin('b');
        S.add('b', () => {
            throw new Error('x');
        });
        S.add('b', () => ran.push('b2'));
        S.add('a', () => ran.push('a1'));

        expect(() => S.end('b')).not.toThrow();
        expect(ran).toEqual(['b2']);
        S.end('a');
        expect(ran).toEqual(['b2', 'a1']);
    });
});
