import {describe, expect, it, beforeEach, afterEach, vi} from 'vitest';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {makeStorage, ccStub} from './helpers/cc-mock';

/**
 * P5 清单签名测试：
 * 1. 纯 TS 的 sha256 / hmac 与 Node crypto 交叉验证（多向量，含长 key/长消息/中文）
 * 2. stableStringify 键序无关
 * 3. sign_manifest 工具端到端：genkey → 签名 → 运行时验签通过；篡改清单验签失败
 */

const ROOT = path.resolve(__dirname, '..');
const KEY_FILE = path.join(ROOT, 'assets', 'resources', 'common', 'scripts', 'configs', 'manifest_key.ts');

// 纯 TS 实现（运行时侧）
const sign = await import('../assets/resources/libs/utils/manifest_sign');

describe('manifest_sign（签名原语 vs Node crypto 交叉验证）', () => {
    const vectors: Array<[string, string]> = [
        ['', ''],
        ['abc', ''],
        ['key', 'The quick brown fox jumps over the lazy dog'],
        ['', 'message'],
        ['a'.repeat(100), 'b'.repeat(1000)],              // key > 64 字节触发先哈希
        ['密钥测试', '中文消息内容'],                        // 非 ASCII（UTF-8 编码路径）
    ];

    it('sha256 与 Node crypto 一致', () => {
        for (const [k, m] of vectors) {
            const msg = (k + m) || 'empty';
            expect(
                bytesToHex(sign.sha256(new TextEncoder().encode(msg))),
                'vector: ' + msg.slice(0, 20),
            ).toBe(crypto.createHash('sha256').update(msg, 'utf8').digest('hex'));
        }
    });

    it('hmacSha256Hex 与 Node crypto HMAC 一致', () => {
        for (const [k, m] of vectors) {
            expect(
                sign.hmacSha256Hex(k, m),
                `key=${k.slice(0, 12)}… msg=${m.slice(0, 20)}…`,
            ).toBe(crypto.createHmac('sha256', k).update(m, 'utf8').digest('hex'));
        }
    });

    it('stableStringify 与键序无关', () => {
        expect(sign.stableStringify({b: 1, a: {d: 2, c: [3, 1]}}))
            .toBe(sign.stableStringify({a: {c: [3, 1], d: 2}, b: 1}));
        expect(sign.stableStringify({b: 1, a: 2})).toBe('{"a":2,"b":1}');
    });

    it('verifyManifestHmac：未配密钥放行 / 配了密钥严格校验', () => {
        const payload = {bundles: {a: {version: 'x'}}};
        expect(sign.verifyManifestHmac(payload, '', '')).toBe(true);       // 未配密钥
        const good = sign.hmacSha256Hex('secret', sign.stableStringify(payload));
        expect(sign.verifyManifestHmac(payload, good, 'secret')).toBe(true);
        expect(sign.verifyManifestHmac({...payload, extra: 1}, good, 'secret')).toBe(false); // 篡改
        expect(sign.verifyManifestHmac(payload, '', 'secret')).toBe(false);                  // 缺签名
    });
});

function bytesToHex(b: Uint8Array) {
    return Buffer.from(b).toString('hex');
}

// ---------- 工具端到端 ----------

const storage = makeStorage();
vi.mock('cc', () => ccStub(storage));

let fixture: string;
const TEST_KEY = 'test-key-' + 'x'.repeat(32);

beforeEach(() => {
    fixture = fs.mkdtempSync(path.join(__dirname, 'tmp-sign-'));
    fs.mkdirSync(path.join(fixture, 'build', 'wechatgame', 'remote', 'sample_game'), {recursive: true});
    fs.writeFileSync(path.join(fixture, 'build', 'wechatgame', 'remote', 'sample_game', 'config.json'), '{"name":"sample_game"}');

    // 先生成清单（真实工具）
    execFileSync('node', [path.join(ROOT, 'tools', 'gen_bundle_manifest.js'), fixture], {cwd: ROOT, stdio: 'pipe'});

    // 写入测试密钥（结束后恢复为空）
    const original = fs.readFileSync(KEY_FILE, 'utf-8');
    fs.writeFileSync(KEY_FILE, original.replace(/MANIFEST_KEY\s*=\s*'[^']*'/, `MANIFEST_KEY = '${TEST_KEY}'`));
});

afterEach(() => {
    fs.writeFileSync(KEY_FILE, "export const MANIFEST_KEY = '';\n");
    fs.rmSync(fixture, {recursive: true, force: true});
});

describe('sign_manifest（签名工具端到端）', () => {
    it('签名后运行时验签通过；篡改清单验签失败', () => {
        execFileSync('node', [path.join(ROOT, 'tools', 'sign_manifest.js'), fixture], {cwd: ROOT, stdio: 'pipe'});

        const manifest = JSON.parse(fs.readFileSync(path.join(fixture, 'build', 'wechatgame', 'remote', 'manifest.json'), 'utf-8'));
        expect(manifest.sig).toMatch(/^[0-9a-f]{64}$/);

        // 运行时侧验签（纯 TS 实现 + 相同密钥）
        const {sig, ...payload} = manifest;
        const mod = sign;
        expect(mod.verifyManifestHmac(payload, sig, TEST_KEY)).toBe(true);

        // 篡改一个 bundle 版本 → 验签必须失败
        const tampered = JSON.parse(JSON.stringify(payload));
        tampered.bundles.sample_game.version = 'evil';
        expect(mod.verifyManifestHmac(tampered, sig, TEST_KEY)).toBe(false);
    });
});
