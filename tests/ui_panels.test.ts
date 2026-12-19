import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub, FakeNode} from './helpers/cc-mock';
import zhTable from '../assets/resources/common/data/i18n/zh.json';
import enTable from '../assets/resources/common/data/i18n/en.json';

/**
 * 设置面板 + 调试 HUD 测试：FakeNode 桩上验证行构建、开关切换、
 * 语言切换联动刷新、缓存清理反馈、面板关闭。
 */

const storage = makeStorage();

vi.mock('cc', () => {
    const stub: any = ccStub(storage);
    stub.assetManager.bundles = new Map<string, any>([
        ['sample_game', {name: 'sample_game'}],
        ['resources', {name: 'resources'}],
    ]);
    stub.assetManager.removeBundle = vi.fn();
    (globalThis as any).__uiStub = stub;
    return stub;
});

vi.mock('../assets/resources/libs/utils/res/res_loader', () => ({
    resLoader: {
        asyncLoad: async (_b: string, p: string) => {
            const tables: Record<string, any> = {
                'common/data/i18n/zh': {json: zhTable},
                'common/data/i18n/en': {json: enTable},
            };
            return tables[p] ? [tables[p], null] : [null, new Error('missing')];
        },
    },
}));

async function setup() {
    vi.resetModules();
    const cc: any = await import('cc');
    const sys = await import('../assets/resources/common/scripts/configs/system_configs');
    const loc = await import('../assets/resources/libs/utils/localization');
    const panel = await import('../assets/resources/common/scripts/widgets/settings_panel');
    const hud = await import('../assets/resources/common/scripts/widgets/debug_hud');
    await loc.localization.init();
    return {
        CcLabel: cc.Label,
        Sys: sys.default,
        localization: loc.localization,
        SettingsPanel: panel.SettingsPanel,
        DebugHud: hud.DebugHud,
        canvas: new FakeNode() as any,
    };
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

function labelOf(node: FakeNode, CcLabel: any): string {
    return (node.getComponent(CcLabel) as any).string;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('SettingsPanel（设置面板）', () => {
    it('构建所有行；音乐行点击切换开关并刷新文案', async () => {
        const {CcLabel, Sys, SettingsPanel, canvas} = await setup();
        SettingsPanel.show(canvas);

        for (const name of ['row_music', 'row_effect', 'row_vibrate', 'row_fps', 'row_lang', 'row_cache', 'row_close']) {
            expect(find(canvas, name), `缺少行 ${name}`).toBeTruthy();
        }

        const before = Sys.instance.options.enableMusic;
        find(canvas, 'row_music')!.trigger('touch_end');
        expect(Sys.instance.options.enableMusic).toBe(!before);
        expect(labelOf(find(canvas, 'row_music')!, CcLabel)).toContain('关');
    });

    it('语言行点击切到英文，行文案联动刷新', async () => {
        const {CcLabel, localization, SettingsPanel, canvas} = await setup();
        SettingsPanel.show(canvas);

        find(canvas, 'row_lang')!.trigger('touch_end');
        expect(localization.language).toBe('en');
        expect(labelOf(find(canvas, 'row_music')!, CcLabel)).toContain('Music');
        expect(labelOf(find(canvas, 'row_lang')!, CcLabel)).toContain('English');
        expect(labelOf(find(canvas, 'row_fps')!, CcLabel)).toContain('FPS');
    });

    it('帧率行点击 60 ↔ 30 往返', async () => {
        const {Sys, SettingsPanel, canvas} = await setup();
        SettingsPanel.show(canvas);
        find(canvas, 'row_fps')!.trigger('touch_end');
        expect(Sys.instance.options.targetFrameRate).toBe(30);
        find(canvas, 'row_fps')!.trigger('touch_end');
        expect(Sys.instance.options.targetFrameRate).toBe(60);
    });

    it('缓存行清理游戏 bundle 并反馈数量；关闭面板', async () => {
        const {CcLabel, SettingsPanel, canvas} = await setup();
        const stub = (globalThis as any).__uiStub;
        SettingsPanel.show(canvas);

        find(canvas, 'row_cache')!.trigger('touch_end');
        expect(stub.assetManager.removeBundle).toHaveBeenCalledWith(stub.assetManager.bundles.get('sample_game'));
        expect(labelOf(find(canvas, 'row_status')!, CcLabel)).toContain('1');

        find(canvas, 'row_close')!.trigger('touch_end');
        expect(canvas.children.find((c) => c.name === 'settings_panel')).toBeUndefined();
    });
});

describe('DebugHud（调试 HUD）', () => {
    it('show 后常显节点存在且包含环境信息，hide 后移除', async () => {
        const {CcLabel, DebugHud, canvas} = await setup();
        DebugHud.show(canvas);
        const hud = find(canvas, 'debug_hud')!;
        expect(hud).toBeTruthy();
        expect(labelOf(hud, CcLabel)).toContain('env=dev');

        DebugHud.hide();
        expect(find(canvas, 'debug_hud')).toBeNull();
    });

    it('toggle 往返', async () => {
        const {DebugHud, canvas} = await setup();
        DebugHud.toggle(canvas);
        expect(find(canvas, 'debug_hud')).toBeTruthy();
        DebugHud.toggle(canvas);
        expect(find(canvas, 'debug_hud')).toBeNull();
    });
});
