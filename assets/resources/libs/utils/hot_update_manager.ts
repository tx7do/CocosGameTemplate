import {assetManager, error, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {getEnvConfig} from "db://assets/resources/common/scripts/configs/env_config";
import {MANIFEST_KEY} from "db://assets/resources/common/scripts/configs/manifest_key";
import {verifyManifestHmac} from "./manifest_sign";

const TAG = 'HotUpdateManager';
const MAX_RETRY = 3;          // 远端加载重试次数
const RETRY_DELAY = 1000;     // 重试基础间隔（ms），逐次翻倍
const MANIFEST_TIMEOUT = 5000;

interface BundleVersionInfo {
    /** 版本号（构建后由 tools/gen_bundle_manifest.js 生成，取 config.json 的 md5） */
    version: string;
    /** 目录字节大小（仅供参考） */
    size?: number;
}

interface BundleManifest {
    generatedAt?: string;
    bundles: Record<string, BundleVersionInfo>;
}

/**
 * 远程 bundle 加载器（热更链路运行时侧）：
 * 1. dev 环境不配 CDN → 直接走本地 bundle，行为与普通 loadBundle 一致
 * 2. 配了 CDN → 先拉版本清单，带版本号加载（Creator 自动下载远程 bundle 并缓存）
 * 3. 失败自动重试；重试耗尽回退本地/已缓存 bundle（离线兜底）
 *
 * 注意：bundle 是否为远程由构建期 isRemoteBundle 决定；运行时 loadBundle 自动寻址，
 * 本管理器不改变这一行为，只负责版本清单、重试与兜底。
 */
export class HotUpdateManager extends Singleton<HotUpdateManager>() {
    private _manifest: BundleManifest = null;
    private _manifestFetched = false;

    protected constructor() {
        super();
    }

    /**
     * 加载游戏 bundle（带重试与离线兜底）
     * @param bundleName bundle 名
     * @param onDownloadProgress 远端下载进度（仅远程拉取时有意义）
     * @returns 是否加载成功
     */
    public loadBundle(bundleName: string, onDownloadProgress?: (cur: number, total: number) => void): Promise<boolean> {
        const cdn = getEnvConfig().cdn;
        if (!cdn) {
            return this.tryLoad(bundleName, onDownloadProgress);
        }

        return this.fetchManifest(cdn).then(() => this.loadWithRetry(bundleName, onDownloadProgress))
            .catch((err) => {
                log(TAG, `manifest failed (${err}), fallback to local bundle: ` + bundleName);
                return this.tryLoad(bundleName, onDownloadProgress);
            });
    }

    /**
     * 加载重试：远端 → 重试 N 次 → 回退本地
     */
    private async loadWithRetry(bundleName: string, onDownloadProgress?: (cur: number, total: number) => void): Promise<boolean> {
        for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
            const ok = await this.tryLoad(bundleName, onDownloadProgress, true);
            if (ok) {
                return true;
            }
            if (attempt < MAX_RETRY) {
                const delay = RETRY_DELAY * attempt;
                log(TAG, `load bundle failed, retry ${attempt}/${MAX_RETRY - 1} after ${delay}ms: ` + bundleName);
                await this.sleep(delay);
            }
        }
        log(TAG, 'remote retries exhausted, fallback to local bundle: ' + bundleName);
        // 兜底不带版本号：让 Creator 使用已缓存的版本（离线可玩）
        return this.tryLoad(bundleName, onDownloadProgress, false);
    }

    /**
     * 单次加载。useVersion 时带上清单里的版本号（用于 CDN 缓存失效）；兜底加载不带
     */
    private tryLoad(bundleName: string, onDownloadProgress?: (cur: number, total: number) => void, useVersion = true): Promise<boolean> {
        return new Promise((resolve) => {
            const opts: { version?: string } = {};
            if (useVersion) {
                const info = this._manifest && this._manifest.bundles[bundleName];
                if (info && info.version) {
                    opts.version = info.version;
                }
            }

            assetManager.loadBundle(bundleName, opts, (err, bundle) => {
                if (err) {
                    error(TAG, `load bundle failed: ${bundleName}`, err);
                    resolve(false);
                    return;
                }

                if (onDownloadProgress) {
                    // bundle 的 config 已就绪；远程下载本身无进度回调，这里给终态
                    onDownloadProgress(1, 1);
                }
                log(TAG, 'load bundle ok: ' + bundleName);
                resolve(true);
            });
        });
    }

    /**
     * 拉取版本清单（每个会话只拉一次；失败静默，交由本地兜底）
     */
    private fetchManifest(cdn: string): Promise<void> {
        if (this._manifestFetched) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('timeout')), MANIFEST_TIMEOUT);
            assetManager.loadRemote(`${cdn}/manifest.json`, (err, content) => {
                clearTimeout(timer);
                if (err || !content) {
                    this._manifestFetched = true;
                    reject(err || new Error('empty manifest'));
                    return;
                }

                // 清单签名校验（P5）：Creator 3.x loadRemote 对 .json 返回 JsonAsset，数据在 content.json
                const raw = (content as any)?.json ?? content;
                const {sig, ...payload} = raw as any;
                if (!verifyManifestHmac(payload, sig, MANIFEST_KEY)) {
                    this._manifestFetched = true;
                    error(TAG, 'manifest signature mismatch, refuse remote manifest');
                    reject(new Error('signature mismatch'));
                    return;
                }

                this._manifest = raw as unknown as BundleManifest;
                this._manifestFetched = true;
                log(TAG, `manifest loaded: ${Object.keys(payload.bundles || {}).length} bundles`);
                resolve();
            });
        });
    }

    private sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
