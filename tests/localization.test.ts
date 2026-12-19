import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * 多语言测试：语言表加载（mock res_loader）、翻译回落、参数替换、
 * 语言切换持久化 + lang:changed 广播。
 */

const storage = makeStorage();

const tables: Record<string, any> = {
    'common/data/i18n/zh': {json: {a: '甲', b: '乙{n}', only_zh: '只有中文'}},
    'common/data/i18n/en': {json: {a: 'A'}},
};

vi.mock('cc', () => ccStub(storage));
vi.mock('../assets/resources/libs/utils/res/res_loader', () => ({
    resLoader: {
        asyncLoad: async (_bundle: string, p: string) => {
            const hit = tables[p];
            return hit ? [hit, null] : [null, new Error('missing ' + p)];
        },
    },
}));

async function freshLoc() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/localization');
    return mod.Localization.instance;
}

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('Localization（多语言）', () => {
    it('init 后按当前语言翻译，缺 key 回落默认语言再回落 key', async () => {
        const loc = await freshLoc();
        await loc.init();
        expect(loc.t('a')).toBe('甲');
        expect(loc.t('only_zh')).toBe('只有中文');
        expect(loc.t('nope')).toBe('nope');
    });

    it('t 支持 {k} 占位符替换', async () => {
        const loc = await freshLoc();
        await loc.init();
        expect(loc.t('b', {n: 3})).toBe('乙3');
    });

    it('setLanguage 切换 + 持久化 + 广播 lang:changed', async () => {
        const loc = await freshLoc();
        await loc.init();

        let broadcast: any = null;
        const {eventBus} = await import('../assets/resources/libs/utils/event_bus');
        eventBus.on('lang:changed', (l) => {
            broadcast = l;
        });

        loc.setLanguage('en');
        expect(loc.t('a')).toBe('A');
        expect(loc.t('only_zh')).toBe('只有中文'); // en 缺 key 回落 zh
        expect(broadcast).toBe('en');
        expect(storage.store['app_language']).toBeTruthy();
    });

    it('持久化的语言在重新 init 后生效；非法语言回落默认', async () => {
        storage.store['app_language'] = JSON.stringify('en');
        let loc = await freshLoc();
        await loc.init();
        expect(loc.t('a')).toBe('A');

        storage.store['app_language'] = JSON.stringify('jp');
        loc = await freshLoc();
        await loc.init();
        expect(loc.language).toBe('zh');
    });

    it('语言表缺失时不抛错', async () => {
        tables['common/data/i18n/zh'] = undefined as any;
        const loc = await freshLoc();
        await expect(loc.init()).resolves.not.toThrow();
        expect(loc.t('a')).toBe('a'); // 无表 → 回落 key
        tables['common/data/i18n/zh'] = {json: {a: '甲', b: '乙{n}', only_zh: '只有中文'}};
    });
});
