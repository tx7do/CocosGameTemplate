#!/usr/bin/env node
/**
 * bundle 体积报告（构建后运行）：
 *   node tools/report_bundle_size.js                # 扫 build/ 下所有平台目录
 *   node tools/report_bundle_size.js build/wechatgame
 *
 * 输出各部分体积（主包 / 各远程 bundle），微信平台检查主包 4MB 红线，
 * 并写出 build/<平台>/size-report.json。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WARN_MAIN_PACKAGE_BYTES = 4 * 1024 * 1024; // 微信小游戏主包红线

function dirStats(dir, skip = []) {
    let size = 0;
    let files = 0;
    for (const name of fs.readdirSync(dir)) {
        const p = path.join(dir, name);
        const st = fs.statSync(p);
        if (st.isDirectory()) {
            if (skip.includes(name)) {
                continue;
            }
            const sub = dirStats(p);
            size += sub.size;
            files += sub.files;
        } else {
            size += st.size;
            files++;
        }
    }
    return {size, files};
}

function fmt(bytes) {
    return (bytes / 1024 / 1024).toFixed(2) + 'MB';
}

function reportPlatform(platformDir) {
    const platform = path.basename(platformDir);
    const remoteDir = path.join(platformDir, 'remote');
    const hasRemote = fs.existsSync(remoteDir);

    const total = dirStats(platformDir);
    const remote = hasRemote ? dirStats(remoteDir) : {size: 0, files: 0};
    const mainPackage = {size: total.size - remote.size, files: total.files - remote.files};

    const report = {
        platform,
        generatedAt: new Date().toISOString(),
        mainPackage: {size: mainPackage.size, files: mainPackage.files},
        total: {size: total.size, files: total.files},
        remoteBundles: {},
    };

    console.log(`\n=== ${platform} ===`);
    console.log(`主包: ${fmt(mainPackage.size)} (${mainPackage.files} 文件)`);
    if (platform.startsWith('wechat') && mainPackage.size > WARN_MAIN_PACKAGE_BYTES) {
        console.warn(`⚠️ 超过微信主包 4MB 红线！${fmt(mainPackage.size)}`);
        report.mainPackage.overLimit = true;
    }

    if (hasRemote) {
        for (const name of fs.readdirSync(remoteDir)) {
            const dir = path.join(remoteDir, name);
            if (!fs.statSync(dir).isDirectory()) {
                continue;
            }
            const st = dirStats(dir);
            report.remoteBundles[name] = st;
            console.log(`  remote/${name}: ${fmt(st.size)} (${st.files} 文件)`);
        }
        console.log(`远程合计: ${fmt(remote.size)}`);
    }
    console.log(`总计: ${fmt(total.size)}`);

    fs.writeFileSync(path.join(platformDir, 'size-report.json'), JSON.stringify(report, null, 2));
    return report;
}

function main() {
    const strict = process.argv.includes('--strict');
    const arg = process.argv.slice(2).filter((a) => a !== '--strict')[0];
    const buildDir = path.resolve(ROOT, arg || 'build');
    if (!fs.existsSync(buildDir)) {
        console.error('[size] 构建目录不存在：' + buildDir);
        process.exit(1);
    }

    const targets = arg
        ? [buildDir]
        : fs.readdirSync(buildDir).map((n) => path.join(buildDir, n)).filter((p) => fs.statSync(p).isDirectory());

    const reports = targets.map((t) => reportPlatform(t));

    if (strict && reports.some((r) => r.mainPackage && r.mainPackage.overLimit)) {
        console.error('[size] --strict：微信主包超 4MB 红线，判定失败');
        process.exit(1);
    }
}

main();