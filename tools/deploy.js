#!/usr/bin/env node
/**
 * CDN 部署工具（模板）：按**安全顺序**上传远程 bundle 产物——
 *   1. 各 bundle 资源目录
 *   2. manifest.json（最后传：防止玩家拉到新清单但资源还是旧的）
 * 已签名的清单（含 sig）原样上传，验签在客户端。
 *
 * 用法：
 *   node tools/deploy.js build/wechatgame                # 用 tools/deploy.config.json
 *   node tools/deploy.js build/wechatgame --config my.json
 *
 * 配置（复制 tools/deploy.config.example.json 为 deploy.config.json 后按需改，真实配置已 gitignore）：
 *   { "provider": "copy",   "copyOut": "/path/to/cdn" }        // 本地目录（模拟 CDN）
 *   { "provider": "scp",    "scpTarget": "user@host:/cdn" }    // ssh/scp
 *   { "provider": "oss" }                                       // 未实现，接厂商 SDK 后自行补
 */
'use strict';

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.join(__dirname, '..');

function parseArgs(argv) {
    const args = {_positional: [], config: path.join(__dirname, 'deploy.config.json')};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--config') {
            args.config = path.resolve(argv[++i]);
        } else {
            args._positional.push(argv[i]);
        }
    }
    return args;
}

function upload(provider, cfg, src, dest) {
    if (provider === 'copy') {
        fs.mkdirSync(path.dirname(dest), {recursive: true});
        fs.cpSync(src, dest, {recursive: src !== path.join(src, 'manifest.json') && fs.statSync(src).isDirectory()});
        return;
    }
    if (provider === 'scp') {
        const remoteParent = path.posix.dirname(dest.replace(/\\/g, '/'));
        cp.execFileSync('scp', ['-r', src, `${cfg.scpTarget}/${remoteParent}/`], {stdio: 'inherit'});
        return;
    }
    console.error(`[deploy] provider 未实现：${provider}（copy / scp 可用；oss 请接入厂商 SDK）`);
    process.exit(1);
}

function main() {
    const {_positional, config: configFile} = parseArgs(process.argv.slice(2));
    const platformDir = path.resolve(ROOT, _positional[0] || 'build');
    if (!fs.existsSync(platformDir)) {
        console.error('[deploy] 平台构建目录不存在：' + platformDir);
        process.exit(1);
    }

    if (!fs.existsSync(configFile)) {
        console.error('[deploy] 缺少部署配置：' + configFile);
        console.error('[deploy] 复制 tools/deploy.config.example.json 为 deploy.config.json 并填写');
        process.exit(1);
    }
    const cfg = JSON.parse(fs.readFileSync(configFile, 'utf-8'));
    const provider = cfg.provider || 'copy';
    console.log(`[deploy] provider=${provider} platform=${path.basename(platformDir)}`);

    const remoteDir = path.join(platformDir, 'remote');
    if (!fs.existsSync(remoteDir)) {
        console.error('[deploy] 未找到 remote/（无远程 bundle，无需部署）');
        process.exit(1);
    }

    const manifestPath = path.join(remoteDir, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
        console.error('[deploy] 缺少 manifest.json：' + manifestPath);
        process.exit(1);
    }

    if (provider === 'copy' && !cfg.copyOut) {
        console.error('[deploy] copy 模式缺少 copyOut 配置');
        process.exit(1);
    }

    const destOf = (rel) =>
        provider === 'copy' ? path.join(cfg.copyOut, rel) : rel;

    // 1. 先传各 bundle 目录
    for (const name of fs.readdirSync(remoteDir)) {
        if (name === 'manifest.json') {
            continue;
        }
        const p = path.join(remoteDir, name);
        if (fs.statSync(p).isDirectory()) {
            console.log(`[deploy] bundle: ${name}`);
            upload(provider, cfg, p, destOf(path.join('remote', name)));
        }
    }

    // 2. 清单最后传（安全顺序的关键）
    console.log('[deploy] manifest.json（最后上传）');
    upload(provider, cfg, path.join(remoteDir, 'manifest.json'), destOf(path.join('remote', 'manifest.json')));

    console.log('[deploy] 完成');
}

main();
