import {describe, expect, it, vi} from 'vitest';

/**
 * 子域排行榜逻辑测试（纯 CJS，mock 2d context 验证绘制调用）。
 */

const rank = require('../open-data-context/rank.js');

const friends = [
    {nickname: '甲', KVDataList: [{key: 'score', value: '10'}]},
    {nickname: '乙', KVDataList: [{key: 'score', value: '2'}]},
    {nickname: '丙', KVDataList: [{key: 'score', value: '7'}]},
    {nickname: '丁', KVDataList: [{key: 'score', value: '5'}]},
    {nickname: '戊', KVDataList: []}, // 无成绩 → 0
];

function makeCtx() {
    const calls: string[] = [];
    return {
        calls,
        fillText: vi.fn((_s: string, _x: number, _y: number) => calls.push(_s)),
        fillRect: vi.fn(),
        clearRect: vi.fn(),
        fillStyle: '',
        font: '',
    };
}

describe('open-data-context/rank（子域榜单）', () => {
    it('sortFriends 按分数降序，无成绩视为 0', () => {
        const sorted = rank.sortFriends(friends, 'score');
        expect(sorted.map((u: any) => u.nickname)).toEqual(['甲', '丙', '丁', '乙', '戊']);
        expect(rank.scoreOf(sorted[0], 'score')).toBe(10);
        expect(rank.scoreOf(friends[4], 'score')).toBe(0);
    });

    it('draw 绘制标题与榜单行，超出画布高度的行截断', () => {
        const ctx = makeCtx();
        const canvas = {width: 400, height: 300}; // 可容纳 3 行
        rank.draw(ctx, canvas, friends, 'score');

        expect(ctx.clearRect).toHaveBeenCalled();
        expect(ctx.fillText).toHaveBeenCalledWith('好友排行榜', 20, 40);
        expect(ctx.fillText).toHaveBeenCalledWith('1. 甲', 20, 90);
        expect(ctx.fillText).toHaveBeenCalledWith('10', 280, 90);
        // 第 4 行超出画布：y = 90 + 3*60 = 270 +? slice(0, 3) 只画 3 行
        expect(ctx.fillText).not.toHaveBeenCalledWith('4. 丁', 20, expect.anything());
    });
});
