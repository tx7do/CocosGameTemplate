import {describe, expect, it, beforeEach, afterEach} from 'vitest';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * 清单工具测试：构造假的构建产物（build/<平台>/remote/<bundle>/config.json），
 * 跑 tools/gen_bundle_manifest.js，校验生成的 manifest.json。
 */
const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'gen_bundle_manifest.js');

let tmp: string;

beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(__dirname, 'tmp-manifest-'));
    const remote = path.join(tmp, 'build', 'wechatgame', 'remote');
    for (const name of ['sample_game', 'broken_bundle']) {
        const dir = path.join(remote, name);
        fs.mkdirSync(dir, {recursive: true});
        fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({name}));
        fs.writeFileSync(path.join(dir, 'dummy.bin'), 'x'.repeat(16));
    }
    // broken_bundle 故意不写 config.json，应被跳过
    fs.rmSync(path.join(remote, 'broken_bundle', 'config.json'));
});

afterEach(() => {
    if (tmp && fs.existsSync(tmp)) {
        fs.rmSync(tmp, {recursive: true, force: true});
    }
});

describe('gen_bundle_manifest（版本清单工具）', () => {
    it('扫描 remote 目录生成清单，版本 = config.json 的 md5，坏目录跳过', () => {
        execFileSync('node', [TOOL, tmp], {cwd: ROOT});

        const manifestPath = path.join(tmp, 'build', 'wechatgame', 'remote', 'manifest.json');
        expect(fs.existsSync(manifestPath)).toBe(true);

        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        expect(manifest.generatedAt).toBeTruthy();

        const expectedMd5 = crypto
            .createHash('md5')
            .update(fs.readFileSync(path.join(tmp, 'build', 'wechatgame', 'remote', 'sample_game', 'config.json')))
            .digest('hex');
        expect(manifest.bundles.sample_game.version).toBe(expectedMd5);
        expect(manifest.bundles.sample_game.size).toBeGreaterThan(0);
        expect(manifest.bundles.broken_bundle).toBeUndefined();
    });

    it('没有 remote 目录时以非零退出码报错', () => {
        const empty = fs.mkdtempSync(path.join(__dirname, 'tmp-empty-'));
        let failed = false;
        try {
            execFileSync('node', [TOOL, empty], {cwd: ROOT, stdio: 'pipe'});
        } catch {
            failed = true;
        }
        expect(failed).toBe(true);
        fs.rmSync(empty, {recursive: true, force: true});
    });
});
