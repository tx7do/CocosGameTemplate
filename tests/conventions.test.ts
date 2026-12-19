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

    it('GameScene 枚举都被清单收录（enum ⊆ list）', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/scene_list');
        const enumValues = Object.values(mod.GameScene) as string[];

        for (const v of enumValues) {
            expect(gameList.some((g) => g.scene === v), `GameScene.${v} 不在 game_list.json 里`).toBe(true);
        }
        // 反向不强制：清单可以有未硬编码启动的条目（new_game 脚手架新增的游戏即如此）
    });

    it('AudioName 每一项都指向存在的音频文件', async () => {
        const mod = await import('../assets/resources/common/scripts/configs/audio_list');
        for (const [key, v] of Object.entries(mod.AudioName) as Array<[string, string]>) {
            const file = path.join(ROOT, 'assets/resources', `${v}.m4a`);
            expect(fs.existsSync(file), `AudioName.${key} 音频缺失: ${v}.m4a`).toBe(true);
        }
    });

    it('手写场景的自定义组件属性键不得带下划线前缀（@property 公开字段序列化键无 _）', () => {
        // 违反此约定 → 反序列化按错键找不到 → 运行时属性为 null（曾致 sample_main 崩溃）
        const check = (dir: string) => {
            for (const f of fs.readdirSync(dir)) {
                const p = path.join(dir, f);
                if (fs.statSync(p).isDirectory()) {
                    check(p);
                    continue;
                }
                if (!f.endsWith('.scene') && !f.endsWith('.prefab')) {
                    continue;
                }
                const d = JSON.parse(fs.readFileSync(p, 'utf-8'));
                for (const o of Array.isArray(d) ? d : []) {
                    if (typeof o !== 'object' || o === null || typeof o.__type__ !== 'string') {
                        continue;
                    }
                    if (o.__type__.startsWith('cc.') || o.__type__.startsWith('CC')) {
                        continue; // 引擎内部属性大量使用下划线，合法
                    }
                    for (const k of Object.keys(o)) {
                        const suspicious = Boolean(
                            k.startsWith('_') && o[k] && typeof o[k] === 'object' && '__id__' in o[k],
                        );
                        expect(
                            suspicious,
                            `${path.relative(ROOT, p)} 组件 ${o.__type__} 属性键 "${k}" 带下划线（应为 "${k.slice(1)}"）`,
                        ).toBe(false);
                    }
                }
            }
        };
        check(path.join(ROOT, 'assets/bundles'));
        check(path.join(ROOT, 'assets/resources/splash'));
        check(path.join(ROOT, 'assets/home/scenes'));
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
