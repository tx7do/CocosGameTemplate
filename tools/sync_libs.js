#!/usr/bin/env node
/**
 * 从 ccc-ui-components 同步 UI 组件到 assets/（代码不入本仓库）。
 *
 * 机制：按 tools/libs.config.json 里钉住的 commit，把组件库克隆到
 * gitignore 的 third_party/ 缓存，再把需要的组件（含 .meta，uuid 稳定）
 * 拷入 assets/resources/libs/components/（同样 gitignore）。
 *
 * 用法：node tools/sync_libs.js   （npm install 的 postinstall 会自动执行）
 */
'use strict';

const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

const ROOT = path.join(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'libs.config.json'), 'utf8'));

const CACHE = path.join(ROOT, config.cacheDir);
const SRC_COMPONENTS = path.join(CACHE, 'assets', 'resources', 'libs', 'components');
const DEST_COMPONENTS = path.join(ROOT, 'assets', 'resources', 'libs', 'components');

function git(args) {
    return execFileSync('git', args, {stdio: ['ignore', 'pipe', 'inherit'], shell: false}).toString().trim();
}

function main() {
    if (!fs.existsSync(path.join(CACHE, '.git'))) {
        console.log('[sync_libs] 克隆组件库到缓存：' + config.cacheDir);
        fs.rmSync(CACHE, {recursive: true, force: true});
        execFileSync('git', ['clone', '--quiet', config.repo, CACHE], {stdio: 'inherit', shell: false, cwd: ROOT});
    }

    const head = git(['-C', CACHE, 'rev-parse', 'HEAD']);
    if (head !== config.commit) {
        console.log('[sync_libs] 检出锁定版本：' + config.commit.slice(0, 12));
        try {
            execFileSync('git', ['-C', CACHE, 'fetch', '--quiet', '--depth', '1', 'origin', config.commit], {stdio: 'inherit', shell: false});
        } catch (e) {
            // 浅取单个 commit 失败时退化为全量 fetch
            execFileSync('git', ['-C', CACHE, 'fetch', '--quiet', 'origin'], {stdio: 'inherit', shell: false});
        }
        execFileSync('git', ['-C', CACHE, 'checkout', '--quiet', '--detach', config.commit], {stdio: 'inherit', shell: false});
    } else {
        console.log('[sync_libs] 缓存已在锁定版本：' + head.slice(0, 12));
    }

    fs.mkdirSync(DEST_COMPONENTS, {recursive: true});
    for (const name of config.components) {
        const from = path.join(SRC_COMPONENTS, name);
        const to = path.join(DEST_COMPONENTS, name);
        if (!fs.existsSync(from)) {
            console.error(`[sync_libs] 组件在库中不存在：${name}`);
            process.exit(1);
        }
        fs.rmSync(to, {recursive: true, force: true});
        fs.cpSync(from, to, {recursive: true}); // 含 .meta，uuid 跨机器稳定
        console.log(`[sync_libs] ${name} ✓`);
    }
    console.log('[sync_libs] 完成（third_party/ 与同步产物均已 gitignore，不入本仓库）');
}

main();
