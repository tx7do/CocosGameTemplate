#!/usr/bin/env node
/**
 * 构建后生成远程 bundle 版本清单（热更链路构建期工具）。
 *
 * 用法：
 *   node tools/gen_bundle_manifest.js                    # 自动在 build/ 下定位各平台的 remote 目录
 *   node tools/gen_bundle_manifest.js build/wechatgame   # 指定平台目录
 *
 * 行为：扫描 remote/ 下每个 bundle 子目录，取其 config.json 的 md5 作为版本号，
 * 写出 remote/manifest.json。发布时把整个 remote/（含 manifest.json）上传 CDN，
 * 与运行时 env_config.ts 里的 cdn 地址对应。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

function findRemoteDirs(startDir, maxDepth = 3) {
    // Creator 布局：build/<平台>/remote/<bundle>。remote 在构建目录下第 2 层，
    // 这里做限定深度的递归查找，兼容「传 build 根目录」与「传平台目录」两种用法。
    const found = [];
    const walk = (dir, depth) => {
        if (depth > maxDepth) {
            return;
        }
        let entries;
        try {
            entries = fs.readdirSync(dir);
        } catch (e) {
            return;
        }
        for (const name of entries) {
            const p = path.join(dir, name);
            let st;
            try {
                st = fs.statSync(p);
            } catch (e) {
                continue;
            }
            if (!st.isDirectory()) {
                continue;
            }
            if (name === 'remote') {
                found.push(p);
                continue;
            }
            walk(p, depth + 1);
        }
    };
    walk(startDir, 0);
    return found;
}

function md5File(file) {
    return crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
}

function dirSize(dir) {
    let total = 0;
    for (const name of fs.readdirSync(dir)) {
        const p = path.join(dir, name);
        if (fs.statSync(p).isDirectory()) {
            total += dirSize(p);
        } else {
            total += fs.statSync(p).size;
        }
    }
    return total;
}

function writeManifest(remoteDir) {
    const manifest = {generatedAt: new Date().toISOString(), bundles: {}};
    for (const name of fs.readdirSync(remoteDir)) {
        const bundleDir = path.join(remoteDir, name);
        if (!fs.statSync(bundleDir).isDirectory()) {
            continue;
        }
        const configFile = path.join(bundleDir, 'config.json');
        if (!fs.existsSync(configFile)) {
            console.warn('[manifest] 跳过（无 config.json）：' + name);
            continue;
        }
        manifest.bundles[name] = {
            version: md5File(configFile),
            size: dirSize(bundleDir),
        };
    }

    const outFile = path.join(remoteDir, 'manifest.json');
    fs.writeFileSync(outFile, JSON.stringify(manifest, null, 2));
    console.log('[manifest] 清单已生成：' + path.relative(ROOT, outFile));
    for (const [name, info] of Object.entries(manifest.bundles)) {
        console.log(`  ${name}  v=${info.version.slice(0, 8)}  ${(info.size / 1024 / 1024).toFixed(2)}MB`);
    }
}

function main() {
    const buildDir = path.resolve(ROOT, process.argv[2] || 'build');
    if (!fs.existsSync(buildDir)) {
        console.error('[manifest] 构建目录不存在：' + buildDir);
        console.error('[manifest] 请先在 Creator 构建一次（远程 bundle 需勾选「配置为远程包」）');
        process.exit(1);
    }

    const remoteDirs = findRemoteDirs(buildDir);
    if (remoteDirs.length === 0) {
        console.error('[manifest] 未找到 remote/ 目录——本次构建没有远程 bundle（勾选「配置为远程包」后重新构建）');
        process.exit(1);
    }

    for (const remoteDir of remoteDirs) {
        writeManifest(remoteDir);
    }
}

main();
