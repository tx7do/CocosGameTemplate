import {describe, expect, it, beforeEach, afterEach} from 'vitest';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * 体积报告工具测试：主包体积不含 remote、微信 4MB 红线告警落盘。
 */
const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'report_bundle_size.js');

let fixture: string;

beforeEach(() => {
    fixture = fs.mkdtempSync(path.join(__dirname, 'tmp-size-'));
    const dir = path.join(fixture, 'build', 'wechatgame');
    fs.mkdirSync(path.join(dir, 'remote', 'sample_game'), {recursive: true});
    fs.writeFileSync(path.join(dir, 'main.js'), 'x'.repeat(100));
    fs.writeFileSync(path.join(dir, 'remote', 'sample_game', 'config.json'), 'y'.repeat(2048));
});

afterEach(() => {
    fs.rmSync(fixture, {recursive: true, force: true});
});

describe('report_bundle_size（体积报告）', () => {
    it('主包体积不含 remote，远程 bundle 单列', () => {
        execFileSync('node', [TOOL, path.join(fixture, 'build', 'wechatgame')], {cwd: ROOT, stdio: 'pipe'});

        const report = JSON.parse(fs.readFileSync(path.join(fixture, 'build', 'wechatgame', 'size-report.json'), 'utf-8'));
        expect(report.platform).toBe('wechatgame');
        expect(report.mainPackage.size).toBe(100);
        expect(report.remoteBundles.sample_game.size).toBe(2048);
        expect(report.mainPackage.overLimit).toBeUndefined();
    });

    it('--strict：微信主包超 4MB 时退出码 1', () => {
        const dir = path.join(fixture, 'build', 'wechatgame');
        fs.writeFileSync(path.join(dir, 'big.js'), 'x'.repeat(4 * 1024 * 1024 + 1));

        let failed = false;
        try {
            execFileSync('node', [TOOL, '--strict', dir], {cwd: ROOT, stdio: 'pipe'});
        } catch {
            failed = true;
        }
        expect(failed).toBe(true);

        // 非 strict 模式仍成功
        execFileSync('node', [TOOL, dir], {cwd: ROOT, stdio: 'pipe'});
    });

    it('微信主包超 4MB 时报告 overLimit', () => {
        const dir = path.join(fixture, 'build', 'wechatgame');
        fs.writeFileSync(path.join(dir, 'big.js'), 'x'.repeat(4 * 1024 * 1024 + 1));

        execFileSync('node', [TOOL, dir], {cwd: ROOT, stdio: 'pipe'});

        const report = JSON.parse(fs.readFileSync(path.join(dir, 'size-report.json'), 'utf-8'));
        expect(report.mainPackage.overLimit).toBe(true);
    });
});
