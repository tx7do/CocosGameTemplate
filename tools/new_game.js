#!/usr/bin/env node
/**
 * 新建游戏脚手架（纯 Node，不依赖 Creator）：
 *   node tools/new_game.js <bundleName> [显示名] [--root <仓库根目录>]
 *
 * 行为：
 *   1. 复制 assets/bundles/sample_game → assets/bundles/<bundleName>（含全部 .meta）
 *   2. 重写所有 meta 的 uuid（新 uuid），并同步替换 .scene/.prefab 内的
 *      完整 uuid 引用与脚本组件的 23 字符压缩 uuid 引用
 *   3. 重写脚本里的 ccclass 名（sample_game_main → <bundleName>_main）
 *   4. 向 game_list.json 追加清单条目（大厅游戏列表自动出现新游戏）
 *
 * 之后：用 Creator 打开项目即可编辑新 bundle；玩法代码在 <bundleName>/scripts/main.ts。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const SOURCE_BUNDLE = 'sample_game';
const TEXT_EXTS = new Set(['.scene', '.prefab', '.anim', '.ts', '.json', '.md', '.mtl', '.txt']);

/** Creator 脚本类压缩 uuid：前 5 位 hex 原样 + 后 27 位每 3 位 hex → 2 位 base64（共 23 字符） */
function compressUuid(u) {
    u = u.replace(/-/g, '');
    let out = u.slice(0, 5);
    for (let i = 5; i < 32; i += 3) {
        const v = parseInt(u.slice(i, i + 3), 16);
        out += B64[v >> 6] + B64[v & 63];
    }
    return out;
}

function newUuid() {
    const h = require('crypto').randomBytes(16).toString('hex');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

function walk(dir, cb) {
    for (const name of fs.readdirSync(dir)) {
        const p = path.join(dir, name);
        if (fs.statSync(p).isDirectory()) {
            cb(p, true);
            walk(p, cb);
        } else {
            cb(p, false);
        }
    }
}

function copyTree(src, dst) {
    fs.mkdirSync(dst, {recursive: true});
    for (const name of fs.readdirSync(src)) {
        const s = path.join(src, name);
        const d = path.join(dst, name);
        if (fs.statSync(s).isDirectory()) {
            copyTree(s, d);
        } else {
            fs.copyFileSync(s, d);
        }
    }
}

function parseArgs(argv) {
    const args = {root: path.join(__dirname, '..'), positional: []};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--root') {
            args.root = path.resolve(argv[++i]);
        } else {
            args.positional.push(argv[i]);
        }
    }
    return args;
}

function main() {
    const {root, positional} = parseArgs(process.argv.slice(2));
    const bundleName = positional[0];
    const displayName = positional[1] || bundleName;

    if (!bundleName || !/^[a-z][a-z0-9_]*$/.test(bundleName)) {
        console.error('用法：node tools/new_game.js <bundleName> [显示名] [--root <仓库根>]');
        console.error('bundleName 必须是字母开头的小写字母/数字/下划线，如 my_game');
        process.exit(1);
    }

    const assetsDir = path.join(root, 'assets');
    const srcBundle = path.join(assetsDir, 'bundles', SOURCE_BUNDLE);
    const dstBundle = path.join(assetsDir, 'bundles', bundleName);
    const listFile = path.join(assetsDir, 'resources', 'common', 'data', 'game_list.json');

    if (!fs.existsSync(srcBundle)) {
        console.error('源 bundle 不存在：' + srcBundle);
        process.exit(1);
    }
    if (fs.existsSync(dstBundle)) {
        console.error('目标 bundle 已存在：' + dstBundle);
        process.exit(1);
    }

    // 1. 复制
    copyTree(srcBundle, dstBundle);

    // 2. 建 uuid 映射并重写 meta
    const uuidMap = new Map(); // old full uuid -> new full uuid
    const metaFiles = [];
    walk(dstBundle, (p, isDir) => {
        if (!isDir && p.endsWith('.meta')) {
            metaFiles.push(p);
        }
    });

    for (const metaPath of metaFiles) {
        const rel = path.relative(dstBundle, metaPath);
        const srcMeta = path.join(srcBundle, rel);
        const oldUuid = JSON.parse(fs.readFileSync(srcMeta, 'utf-8')).uuid;
        const newUuid_ = newUuid();
        uuidMap.set(oldUuid, newUuid_);

        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        meta.uuid = newUuid_;
        fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
    }

    // 3. 重写文本文件里的引用（完整 uuid + 压缩 uuid 两种形态）
    const compressedMap = new Map();
    for (const [oldU, newU] of uuidMap) {
        compressedMap.set(compressUuid(oldU), compressUuid(newU));
    }

    let replaced = 0;
    walk(dstBundle, (p, isDir) => {
        if (isDir) {
            return;
        }
        const ext = path.extname(p);
        if (!TEXT_EXTS.has(ext)) {
            return;
        }
        let text = fs.readFileSync(p, 'utf-8');
        const before = text;
        for (const [oldU, newU] of uuidMap) {
            text = text.split(oldU).join(newU);
        }
        for (const [oldC, newC] of compressedMap) {
            text = text.split(oldC).join(newC);
        }
        if (ext === '.ts') {
            text = text.split('sample_game_main').join(`${bundleName}_main`);
            text = text.split('SampleGameMain').join(`${bundleName}_main_ts`);
        }
        if (text !== before) {
            fs.writeFileSync(p, text);
            replaced++;
        }
    });

    // 4. 注册清单
    const list = JSON.parse(fs.readFileSync(listFile, 'utf-8'));
    const nextId = Math.max(...list.map((g) => g.id)) + 1;
    list.push({id: nextId, name: displayName, icon: '', scene: bundleName, hot: false, newest: true});
    fs.writeFileSync(listFile, JSON.stringify(list, null, 2));

    console.log(`[new_game] ${SOURCE_BUNDLE} → ${bundleName} ✓`);
    console.log(`  meta 重写：${metaFiles.length} 个；引用替换命中文件：${replaced} 个`);
    console.log(`  清单条目：id=${nextId} name=${displayName} scene=${bundleName}`);
    console.log('  下一步：打开 Creator 让它导入新 bundle，然后改 <bundle>/scripts 里的玩法');
}

main();
