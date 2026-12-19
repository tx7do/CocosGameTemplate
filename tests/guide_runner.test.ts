import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub, FakeNode} from './helpers/cc-mock';

/**
 * 新手引导框架测试：步骤推进（点击/事件/任意处）、完成持久化、只弹一次、skip。
 */

const storage = makeStorage();
vi.mock('cc', () => ccStub(storage));

async function fresh() {
    vi.resetModules();
    return (await import('../assets/resources/libs/utils/guide_runner')).GuideRunner.instance;
}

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

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('GuideRunner（新手引导）', () => {
    it('begin 显示第一步；完成持久化；同名引导不再弹', async () => {
        const G = await fresh();
        const canvas = new FakeNode();

        expect(G.done('g1')).toBe(false);
        expect(G.begin(canvas as any, {key: 'g1', steps: [{text: 's1'}, {text: 's2'}]})).toBe(true);
        expect(find(canvas, 'guide_panel')).toBeTruthy();
        expect((find(canvas, 'guide_tip')!.getComponent(FakeLabelShim) as any).string).toContain('s1');

        // 步骤 1 无触发 → 点遮罩推进到 s2
        find(canvas, 'guide_panel')!.trigger('touch_end');
        expect((find(canvas, 'guide_tip')!.getComponent(FakeLabelShim) as any).string).toContain('s2');

        // 步骤 2 点击 → 完成：持久化 + 面板关闭
        find(canvas, 'guide_panel')!.trigger('touch_end');
        expect(G.done('g1')).toBe(true);
        expect(find(canvas, 'guide_panel')).toBeNull();

        // 再次 begin 直接跳过
        expect(G.begin(canvas as any, {key: 'g1', steps: [{text: 's1'}]})).toBe(false);
    });

    it('tap 触发：点击指定节点进入下一步', async () => {
        const G = await fresh();
        const canvas = new FakeNode();
        const btn = new FakeNode('btn');

        G.begin(canvas as any, {key: 'g2', steps: [{text: '点按钮', trigger: {tap: btn as any}}, {text: 's2'}]});
        btn.trigger('touch_end');
        expect((find(canvas, 'guide_tip')!.getComponent(FakeLabelShim) as any).string).toContain('s2');
    });

    it('event 触发：收到事件进入下一步', async () => {
        const G = await fresh();
        const canvas = new FakeNode();
        const {eventBus} = await import('../assets/resources/libs/utils/event_bus');

        G.begin(canvas as any, {key: 'g3', steps: [{text: '等事件', trigger: {event: 't:x'}}, {text: 's2'}]});
        eventBus.emit('t:x');
        expect((find(canvas, 'guide_tip')!.getComponent(FakeLabelShim) as any).string).toContain('s2');
    });

    it('skip 立即完成并持久化', async () => {
        const G = await fresh();
        const canvas = new FakeNode();
        G.begin(canvas as any, {key: 'g4', steps: [{text: 's1'}, {text: 's2'}, {text: 's3'}]});
        G.skip();
        expect(G.done('g4')).toBe(true);
        expect(find(canvas, 'guide_panel')).toBeNull();
    });

    it('空步骤表 begin 返回 false', async () => {
        const G = await fresh();
        expect(G.begin(new FakeNode() as any, {key: 'g5', steps: []})).toBe(false);
    });
});

// FakeLabel 结构匹配桩（getComponent(instanceof) 用）
import {FakeLabel} from './helpers/cc-mock';
const FakeLabelShim = FakeLabel;

describe('GuideRunner（跨场景过期清理）', () => {
    it('场景销毁后的过期清理不抛错（曾致 off 已销毁节点崩溃）', async () => {
        const G = await fresh();
        const canvas = new FakeNode();
        const btn = new FakeNode('btn');

        G.begin(canvas as any, {key: 'gx', steps: [{text: 's1', trigger: {tap: btn as any}}, {text: 's2'}]});

        // 模拟场景销毁：面板与目标节点全部失效
        (canvas as any).destroy();
        (btn as any).destroy();

        // 重进游戏：begin 先 close 上一轮过期清理
        expect(() => G.begin(canvas as any, {key: 'gx', steps: [{text: 's1', trigger: {tap: btn as any}}]})).not.toThrow();
        expect(() => G.close()).not.toThrow();
    });

    it('单条清理抛错不中断其余清理', async () => {
        const G = await fresh();
        const canvas = new FakeNode();
        G.begin(canvas as any, {key: 'gy', steps: [{text: 's1'}]});
        (G as any)._cleanups.unshift(() => {
            throw new Error('boom');
        });
        expect(() => G.close()).not.toThrow();
    });
});
