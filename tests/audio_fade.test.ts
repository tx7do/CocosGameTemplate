import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest';
import {makeStorage, ccStub, FakeAudioSource} from './helpers/cc-mock';

/**
 * BGM 淡入淡出测试：playMusic 从 0 渐入到目标音量；stopMusic 淡出后真正停止。
 */

const storage = makeStorage();

vi.mock('cc', () => ccStub(storage));
vi.mock('../assets/resources/libs/utils/res/res_loader', () => ({
    resLoader: {asyncLoad: async () => [{}, null]},
}));

async function fresh() {
    vi.resetModules();
    const audio = await import('../assets/resources/libs/utils/audio_manager');
    const sys = await import('../assets/resources/common/scripts/configs/system_configs');
    return {M: audio.GameAudioManager.instance, Sys: sys.default};
}

const fakeTimers = () => vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date']});

beforeEach(() => {
    for (const k of Object.keys(storage.store)) {
        delete storage.store[k];
    }
});

describe('BGM 淡入淡出', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('playMusic 淡入：从 0 渐到目标音量', async () => {
        fakeTimers();
        const {M} = await fresh();
        const p = M.playMusic('common/audios/bgm_main');
        await vi.advanceTimersByTimeAsync(10);
        const src = M.audioSource as unknown as FakeAudioSource;
        expect(src.volume).toBeLessThan(0.2);
        await vi.advanceTimersByTimeAsync(1300);
        await p;
        expect(src.volume).toBeCloseTo(1, 1);
        expect(src.stopped).toBe(false);
    });

    it('stopMusic 淡出后真正停止', async () => {
        fakeTimers();
        const {M} = await fresh();
        await M.playMusic('common/audios/bgm_main');
        await vi.advanceTimersByTimeAsync(1300);

        M.stopMusic();
        await vi.advanceTimersByTimeAsync(900);
        const src = M.audioSource as unknown as FakeAudioSource;
        expect(src.volume).toBe(0);
        expect(src.stopped).toBe(true);
    });

    it('enableMusic=false 时 playMusic 不播放', async () => {
        const {M, Sys} = await fresh();
        Sys.instance.enableMusic(false);
        await M.playMusic('common/audios/bgm_main');
        const src = M.audioSource as unknown as FakeAudioSource;
        expect(src.stopped).toBe(true); // stop() 之后没有 play
    });
});
