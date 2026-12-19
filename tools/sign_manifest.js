#!/usr/bin/env node
/**
 * 热更清单签名工具（P5）：
 *   node tools/sign_manifest.js                       # 给 build/ 下所有 remote/manifest.json 追加 sig
 *   node tools/sign_manifest.js --genkey              # 生成随机密钥写进 manifest_key.ts，然后签名
 *   node tools/sign_manifest.js build/wechatgame      # 指定平台目录
 *
 * 签名 = HMAC-SHA256(key, stableStringify({bundles, generatedAt}))，
 * 与运行时 assets/resources/libs/utils/manifest_sign.ts 的验签逻辑一致
 * （正确性由 tests/manifest_sign.test.ts 用 Node crypto 交叉验证）。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const KEY_FILE = path.join(ROOT, 'assets', 'resources', 'common', 'scripts', 'configs', 'manifest_key.ts');

// 与 manifest_sign.ts 相同的规范化序列化
function stableStringify(value) {
    if (value === null || typeof value !== 'object') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        return '[' + value.map((v) => stableStringify(v)).join(',') + ']';
    }
    const keys = Object.keys(value).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}

function readKey() {
    const m = fs.readFileSync(KEY_FILE, 'utf-8').match(/MANIFEST_KEY\s*=\s*'([^']*)'/);
    return m ? m[1] : '';
}

function writeKey(key) {
    const text = fs.readFileSync(KEY_FILE, 'utf-8');
    fs.writeFileSync(KEY_FILE, text.replace(/MANIFEST_KEY\s*=\s*'[^']*'/, `MANIFEST_KEY = '${key}'`));
}

function findRemoteDirs(startDir, maxDepth = 3) {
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

function main() {
    const argv = process.argv.slice(2);
    const genkey = argv.includes('--genkey');
    const dirArg = argv.find((a) => !a.startsWith('--'));
    const buildDir = path.resolve(ROOT, dirArg || 'build');

    let key = readKey();
    if (genkey || !key) {
        if (!genkey) {
            console.error('[sign] manifest_key.ts 的密钥为空——先运行 node tools/sign_manifest.js --genkey 生成');
            process.exit(1);
        }
        key = crypto.randomBytes(32).toString('hex');
        writeKey(key);
        console.log('[sign] 新密钥已写入 manifest_key.ts（注意提交该文件，并确认它随客户端分发）');
    }

    if (!fs.existsSync(buildDir)) {
        console.error('[sign] 构建目录不存在：' + buildDir);
        process.exit(1);
    }

    const remoteDirs = findRemoteDirs(buildDir);
    if (remoteDirs.length === 0) {
        console.error('[sign] 未找到 remote/ 目录——先构建远程 bundle 并运行 gen_bundle_manifest.js');
        process.exit(1);
    }

    for (const remoteDir of remoteDirs) {
        const manifestFile = path.join(remoteDir, 'manifest.json');
        if (!fs.existsSync(manifestFile)) {
            console.error('[sign] 缺少 manifest.json（先跑 gen_bundle_manifest.js）：' + manifestFile);
            process.exit(1);
        }
        const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf-8'));
        const {sig, ...payload} = manifest;
        const signature = crypto.createHmac('sha256', key).update(stableStringify(payload)).digest('hex');
        fs.writeFileSync(manifestFile, JSON.stringify({...payload, sig: signature}, null, 2));
        console.log('[sign] 已签名：' + path.relative(ROOT, manifestFile));
    }
    console.log('[sign] 密钥指纹 sha256:' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16));
}

main();
