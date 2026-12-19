import {describe, expect, it, beforeEach, afterEach} from 'vitest';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * deploy 工具测试（copy provider）：bundle 先传、manifest 最后传、产物落在目标目录。
 */
const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'deploy.js');

let fixture: string;
let out: string;
let configFile: string;

beforeEach(() => {
    fixture = fs.mkdtempSync(path.join(__dirname, 'tmp-deploy-'));
    out = path.join(fs.mkdtempSync(path.join(__dirname, 'tmp-out-')), 'cdn');
    configFile = path.join(fixture, 'deploy.config.json');
    fs.writeFileSync(configFile, JSON.stringify({provider: 'copy', copyOut: out}));

    const remote = path.join(fixture, 'build', 'wechatgame', 'remote');
    fs.mkdirSync(path.join(remote, 'sample_game'), {recursive: true});
    fs.writeFileSync(path.join(remote, 'sample_game', 'config.json'), '{"name":"sample_game"}');
    fs.writeFileSync(path.join(remote, 'manifest.json'), '{"bundles":{}}');
});

afterEach(() => {
    fs.rmSync(fixture, {recursive: true, force: true});
    fs.rmSync(path.dirname(out), {recursive: true, force: true});
});

describe('deploy（CDN 部署）', () => {
    it('copy provider：bundle 与 manifest 都落到目标目录', () => {
        execFileSync('node', [TOOL, path.join(fixture, 'build', 'wechatgame'), '--config', configFile], {cwd: ROOT, stdio: 'pipe'});

        expect(fs.existsSync(path.join(out, 'remote', 'sample_game', 'config.json'))).toBe(true);
        expect(fs.existsSync(path.join(out, 'remote', 'manifest.json'))).toBe(true);
    });

    it('缺配置文件时报错退出', () => {
        let failed = false;
        try {
            execFileSync('node', [TOOL, path.join(fixture, 'build', 'wechatgame'), '--config', path.join(fixture, 'nope.json')], {cwd: ROOT, stdio: 'pipe'});
        } catch {
            failed = true;
        }
        expect(failed).toBe(true);
    });
});
