import {describe, expect, it, beforeEach, vi} from 'vitest';
import {makeStorage, ccStub} from './helpers/cc-mock';

const storage = makeStorage();
const loadSceneMock = vi.hoisted(() => vi.fn());

vi.mock('cc', () => {
    const stub: any = ccStub(storage);
    stub.director.loadScene = loadSceneMock;
    return stub;
});

async function freshSceneManager() {
    vi.resetModules();
    const mod = await import('../assets/resources/libs/utils/scene_manager');
    return {GSM: mod.GameSceneManager.instance, Mode: mod.StartSceneMode};
}

beforeEach(() => {
    loadSceneMock.mockReset();
    vi.useFakeTimers();
});

describe('GameSceneManager（场景栈与边界保护）', () => {
    it('init 只在空栈时压入初始场景', async () => {
        const {GSM} = await freshSceneManager();
        GSM.init('splash');
        GSM.init('main');
        expect(GSM.getSceneStack.map((s) => s.sceneName)).toEqual(['splash']);
    });

    it('SINGLE_TOP 会裁剪目标场景之上的栈帧', async () => {
        loadSceneMock.mockImplementation((_name: string, cb: () => void) => {
            cb();
            return true;
        });
        const {GSM, Mode} = await freshSceneManager();
        GSM.init('main');
        GSM.startScene('game');
        vi.runOnlyPendingTimers();
        GSM.startScene('shop');
        vi.runOnlyPendingTimers();
        GSM.startScene('main', 'resources', {startMode: Mode.SINGLE_TOP});
        vi.runOnlyPendingTimers();
        expect(GSM.getSceneStack.map((s) => s.sceneName)).toEqual(['main']);
    });

    it('backScene 在只剩一个场景时返回 false', async () => {
        const {GSM} = await freshSceneManager();
        GSM.init('main');
        expect(GSM.backScene()).toBe(false);
    });

    it('backScene 跳过临时场景且不会在空栈崩溃', async () => {
        loadSceneMock.mockImplementation((_name: string, cb: () => void) => {
            cb();
            return true;
        });
        const {GSM, Mode} = await freshSceneManager();
        GSM.init('main');
        GSM.startScene('loading', 'resources', {startMode: Mode.TEMPORARY});
        vi.runOnlyPendingTimers();
        GSM.startScene('game');
        vi.runOnlyPendingTimers();

        expect(GSM.backScene()).toBe(true);
        vi.runOnlyPendingTimers();
        expect(GSM.getSceneStack.map((s) => s.sceneName)).toEqual(['main']);
    });

    it('loadScene 返回 false 时释放加载锁', async () => {
        loadSceneMock
            .mockImplementationOnce(() => false)
            .mockImplementationOnce((_name: string, cb: () => void) => {
                cb();
                return true;
            });
        const {GSM} = await freshSceneManager();
        GSM.init('main');
        GSM.startScene('bad_scene');
        vi.runOnlyPendingTimers();
        GSM.startScene('good_scene');
        vi.runOnlyPendingTimers();
        expect(GSM.getSceneName).toBe('good_scene');
    });
});
