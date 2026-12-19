import {describe, expect, it, vi, beforeEach, afterEach} from 'vitest';
import {ccStub, FakeNode} from './helpers/cc-mock';

/**
 * 选关面板测试：解锁关可点（onPick 下标），未解锁灰显不可点，close 关面板。
 */

vi.mock('cc', () => ccStub());

async function fresh() {
    vi.resetModules();
    const mod = await import('../assets/resources/common/scripts/widgets/level_select_panel');
    return mod.LevelSelectPanel;
}

const opts = (over: Partial<{total: number; unlocked: number; onPick: (i: number) => void}> = {}) => ({
    total: 6,
    unlocked: 2,
    onPick: vi.fn(),
    ...over,
});

function find(node: FakeNode, name: string): FakeNode | null {
    for (const c of node.children) {
        if (c.name === name) {
            return c;
        }
        const hit = find(c, name);
        if (hit) {
            return hit;
        }
    }
    return null;
}

describe('LevelSelectPanel（选关面板）', () => {
    let canvas: FakeNode;
    let Panel: any;
    let onPick: any;

    beforeEach(async () => {
        vi.resetModules();
        canvas = new FakeNode();
        onPick = vi.fn();
        Panel = await fresh();
        Panel.show(canvas, {...opts(), onPick});
    });

    afterEach(() => {
        Panel.close();
    });

    it('按 total 生成关卡按钮', () => {
        for (let i = 0; i < 6; i++) {
            expect(find(canvas, `lv_${i}`), `缺少 lv_${i}`).toBeTruthy();
        }
    });

    it('已解锁关点击回调 onPick(下标) 并关闭面板', () => {
        find(canvas, 'lv_1')!.trigger('touch_end');
        expect(onPick).toHaveBeenCalledWith(1);
        expect(find(canvas, 'level_select_panel')).toBeNull(); // close 后节点已移除
    });

    it('未解锁关无点击回调（不触发 onPick）', () => {
        find(canvas, 'lv_3')!.trigger('touch_end'); // 3 > unlocked(2)
        find(canvas, 'lv_5')!.trigger('touch_end');
        expect(onPick).not.toHaveBeenCalled();
    });

    it('边界：unlock=total 时全解锁', async () => {
        Panel.close();
        onPick = vi.fn();
        Panel.show(canvas, opts({total: 3, unlocked: 3, onPick}));
        find(canvas, 'lv_2')!.trigger('touch_end');
        expect(onPick).toHaveBeenCalledWith(2);
    });
});
