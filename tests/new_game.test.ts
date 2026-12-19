import {describe, expect, it, beforeEach, afterEach} from 'vitest';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * new_game 脚手架测试：在临时 fixture（真实 sample_game 文件）上跑脚手架，
 * 验证 uuid 重写、引用替换、ccclass 改名、清单注册，且源 bundle 不被改动。
 */
const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'new_game.js');
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function compressUuid(u: string) {
    u = u.replace(/-/g, '');
    let out = u.slice(0, 5);
    for (let i = 5; i < 32; i += 3) {
        const v = parseInt(u.slice(i, i + 3), 16);
        out += B64[v >> 6] + B64[v & 63];
    }
    return out;
}

let fixture: string;

beforeEach(() => {
    fixture = fs.mkdtempSync(path.join(__dirname, 'tmp-newgame-'));
    fs.mkdirSync(path.join(fixture, 'assets', 'bundles'), {recursive: true});
    fs.mkdirSync(path.join(fixture, 'assets', 'resources', 'common', 'data'), {recursive: true});
    fs.cpSync(path.join(ROOT, 'assets', 'bundles', 'sample_game'), path.join(fixture, 'assets', 'bundles', 'sample_game'), {recursive: true});
    fs.writeFileSync(
        path.join(fixture, 'assets', 'resources', 'common', 'data', 'game_list.json'),
        JSON.stringify([{id: 1001, name: '示例游戏', icon: '', scene: 'sample_game', hot: true, newest: true}]),
    );
});

afterEach(() => {
    fs.rmSync(fixture, {recursive: true, force: true});
});

describe('new_game（脚手架）', () => {
    it('生成新 bundle：meta 全新 uuid、压缩引用替换、ccclass 改名、清单注册', () => {
        execFileSync('node', [TOOL, 'my_game', '我的游戏', '--root', fixture], {cwd: ROOT});

        const newBundle = path.join(fixture, 'assets', 'bundles', 'my_game');
        const srcBundle = path.join(fixture, 'assets', 'bundles', 'sample_game');

        // 结构完整
        expect(fs.existsSync(path.join(newBundle, 'scenes', 'game.scene'))).toBe(true);
        expect(fs.existsSync(path.join(newBundle, 'scripts', 'sample_main.ts'))).toBe(true);

        // scene.meta uuid 已换新（与源不同），且是合法 uuid 格式
        const srcSceneUuid = JSON.parse(fs.readFileSync(path.join(srcBundle, 'scenes', 'game.scene.meta'), 'utf-8')).uuid;
        const newSceneUuid = JSON.parse(fs.readFileSync(path.join(newBundle, 'scenes', 'game.scene.meta'), 'utf-8')).uuid;
        expect(newSceneUuid).not.toBe(srcSceneUuid);
        expect(newSceneUuid).toMatch(/^[0-9a-f-]{36}$/);

        // 场景内脚本组件引用 = 新脚本 uuid 的压缩形态（23 字符），旧引用不存在
        const srcScriptUuid = JSON.parse(fs.readFileSync(path.join(srcBundle, 'scripts', 'sample_main.ts.meta'), 'utf-8')).uuid;
        const newScriptUuid = JSON.parse(fs.readFileSync(path.join(newBundle, 'scripts', 'sample_main.ts.meta'), 'utf-8')).uuid;
        expect(newScriptUuid).not.toBe(srcScriptUuid);
        const sceneText = fs.readFileSync(path.join(newBundle, 'scenes', 'game.scene'), 'utf-8');
        expect(sceneText).toContain(compressUuid(newScriptUuid));
        expect(sceneText).not.toContain(compressUuid(srcScriptUuid));

        // ccclass 已改名
        const scriptText = fs.readFileSync(path.join(newBundle, 'scripts', 'sample_main.ts'), 'utf-8');
        expect(scriptText).toContain('my_game_main');
        expect(scriptText).not.toContain('sample_game_main');

        // 清单已注册
        const list = JSON.parse(fs.readFileSync(path.join(fixture, 'assets', 'resources', 'common', 'data', 'game_list.json'), 'utf-8'));
        const entry = list.find((g: any) => g.scene === 'my_game');
        expect(entry).toBeTruthy();
        expect(entry.name).toBe('我的游戏');
        expect(entry.id).toBe(1002);

        // 源 bundle 未被改动
        expect(fs.readFileSync(path.join(srcBundle, 'scripts', 'sample_main.ts'), 'utf-8')).toContain('sample_game_main');
    });

    it('拒绝非法名字与重复 bundle', () => {
        expect(() => execFileSync('node', [TOOL, 'Bad-Name', '', '--root', fixture], {cwd: ROOT, stdio: 'pipe'})).toThrow();
        execFileSync('node', [TOOL, 'dup_game', '', '--root', fixture], {cwd: ROOT, stdio: 'pipe'});
        expect(() => execFileSync('node', [TOOL, 'dup_game', '', '--root', fixture], {cwd: ROOT, stdio: 'pipe'})).toThrow();
    });
});
