import {describe, expect, it} from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * 容器约定契约测试：清单 ↔ bundle 目录 ↔ 场景/音频资产 一一对应。
 * 这组测试不 mock 任何东西，直接读仓库文件——配置漂移会在 CI 上第一时间暴露。
 */
const ROOT = path.resolve(__dirname, '..');

const gameList: Array<{id: number; scene: string; name: string}> = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'assets/resources/common/data/game_list.json'), 'utf-8'),
);

describe('游戏矩阵约定', () => {
    it('game_list.json 非空且 id 唯一', () => {
        expect(gameList.length).toBeGreaterThan(0);
        const ids = gameList.map((g) => g.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('每个清单条目都有 bundle 目录 + 入口场景 scenes/game.scene', () => {
        for (const g of gameList) {
            const dir = path.join(ROOT, 'assets/bundles', g.scene);
            expect(fs.existsSync(dir), `缺少 bundle 目录: ${g.scene}`).toBe(true);
            expect(
                fs.existsSync(path.join(dir, 'scenes/game.scene')),
                `bundle ${g.scene} 缺少入口场景 scenes/game.scene`,
            ).toBe(true);
        }
    });

    it('GameScene 枚举与清单一一对应（双向）', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/scene_list');
        const enumValues = Object.values(mod.GameScene) as string[];

        for (const v of enumValues) {
            expect(gameList.some((g) => g.scene === v), `GameScene.${v} 不在 game_list.json 里`).toBe(true);
        }
        for (const g of gameList) {
            expect(enumValues, `清单条目 ${g.scene} 不在 GameScene 枚举里`).toContain(g.scene);
        }
    });

    it('AudioName 每一项都指向存在的音频文件', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/audio_list');
        for (const [key, v] of Object.entries(mod.AudioName) as Array<[string, string]>) {
            const file = path.join(ROOT, 'assets/resources', `${v}.m4a`);
            expect(fs.existsSync(file), `AudioName.${key} 音频缺失: ${v}.m4a`).toBe(true);
        }
    });

    it('场景清单（scene_list）里的每个场景文件都存在', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/scene_list');
        const candidates: Array<[string, string]> = [
            [mod.SceneName.Splash, 'assets/resources/splash/scenes/splash.scene'],
            [mod.SceneName.Main, 'assets/home/scenes/main.scene'],
        ];
        for (const [scene, file] of candidates) {
            expect(fs.existsSync(path.join(ROOT, file)), `场景 ${scene} 缺失: ${file}`).toBe(true);
        }
    });
});
