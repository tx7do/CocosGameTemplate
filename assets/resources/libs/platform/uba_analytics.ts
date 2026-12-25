import {UBA_CONFIG, IUbaAnalyticsConfig} from "db://assets/resources/common/scripts/configs/uba_config";
import GameUtils from "db://assets/resources/libs/utils/utils";
import {getApplicationVersion} from "db://assets/resources/common/scripts/configs/version";
import {UbaClient as WechatUbaClient, injectWx} from "./uba/wechat";
import type {TrackOptions, WxApi} from "./uba/wechat";

/**
 * GoWind UBA 统一埋点门面（Cocos Creator）。
 * - 微信小游戏环境：使用内置 uba/wechat SDK（wx.request + wx storage 离线补发）。
 * - 其它环境（Web / 预览）：使用 fetch 轻量直报适配器（保持零外部依赖）。
 * - 未配置或 enabled=false 时全部调用 no-op。
 */
export class UbaAnalytics {
    private static _wxClient: WechatUbaClient | null = null;
    private static _enabled = false;
    private static _config: IUbaAnalyticsConfig | null = null;
    private static _userId: number | undefined;
    private static _superProps: Record<string, string> = {};
    private static readonly MAX_WEB_QUEUE = 500;
    private static _webQueue: Record<string, unknown>[] = [];
    private static _webFlushing = false;
    private static _webTimer: ReturnType<typeof setInterval> | null = null;
    private static _webSessionId = '';
    private static _webDeviceId = '';

    public static get isEnabled(): boolean {
        return UbaAnalytics._enabled;
    }

    public static init(overrideConfig?: IUbaAnalyticsConfig): void {
        const cfg = overrideConfig ?? UBA_CONFIG;
        if (!cfg.enabled || !cfg.endpoint || !cfg.appId || !cfg.appSecret) {
            UbaAnalytics._enabled = false;
            console.log('[UBA] disabled (unconfigured in uba_config.ts)');
            return;
        }

        UbaAnalytics._config = cfg;
        UbaAnalytics._enabled = true;

        if (GameUtils.isWxGame() && typeof (globalThis as any).wx?.request === 'function') {
            try {
                injectWx((globalThis as any).wx as WxApi);
                UbaAnalytics._wxClient = WechatUbaClient.init({
                    appId: cfg.appId,
                    appSecret: cfg.appSecret,
                    endpoint: cfg.endpoint,
                    path: cfg.path,
                    batchSize: cfg.batchSize,
                    flushInterval: cfg.flushInterval,
                    maxRetries: cfg.maxRetries,
                    timeout: cfg.timeout,
                    retryBaseDelay: cfg.retryBaseDelay,
                    debug: cfg.debug,
                    appVersion: getApplicationVersion(),
                    platform: 'mini_game',
                });
                console.log(`[UBA] initialized (wechat): endpoint=${cfg.endpoint} appId=${cfg.appId}`);
            } catch (err) {
                UbaAnalytics._enabled = false;
                UbaAnalytics._wxClient = null;
                console.warn('[UBA] wechat init failed, disabled:', err);
            }
        } else {
            UbaAnalytics._webSessionId = UbaAnalytics.uuidV4();
            UbaAnalytics._webDeviceId = UbaAnalytics.loadOrCreateWebDeviceId();
            const interval = cfg.flushInterval ?? 5000;
            if (UbaAnalytics._webTimer) clearInterval(UbaAnalytics._webTimer);
            UbaAnalytics._webTimer = setInterval(() => {
                if (UbaAnalytics._webQueue.length > 0) void UbaAnalytics.flush();
            }, interval);
            console.log(`[UBA] initialized (web): endpoint=${cfg.endpoint} appId=${cfg.appId}`);
        }
    }

    public static track(eventName: string, properties?: Record<string, string>, options?: TrackOptions): void {
        if (!UbaAnalytics._enabled) return;

        if (UbaAnalytics._wxClient) {
            UbaAnalytics._wxClient.track(eventName, properties, options);
            return;
        }

        const mergedProps = {...UbaAnalytics._superProps, ...(properties ?? {}), ...(options?.properties ?? {})};
        const evt: Record<string, unknown> = {
            eventType: 'BEHAVIOR',
            eventId: UbaAnalytics.uuidV4(),
            eventName,
            eventTime: new Date().toISOString(),
            deviceId: options?.deviceId ?? UbaAnalytics._webDeviceId,
            sessionId: options?.sessionId ?? UbaAnalytics._webSessionId,
            platform: options?.platform ?? 'web',
        };
        const uid = options?.userId ?? UbaAnalytics._userId;
        if (uid !== undefined) evt.userId = uid;
        if (Object.keys(mergedProps).length > 0) evt.properties = mergedProps;
        if (options?.eventCategory) evt.eventCategory = options.eventCategory;
        if (options?.eventAction) evt.eventAction = options.eventAction;
        if (options?.objectType) evt.objectType = options.objectType;
        if (options?.objectId) evt.objectId = options.objectId;
        if (options?.objectName) evt.objectName = options.objectName;

        const behavior: Record<string, unknown> = {appVersion: getApplicationVersion()};
        if (options?.eventAction) behavior.eventAction = options.eventAction;
        if (options?.objectType) behavior.objectType = options.objectType;
        if (options?.objectId) behavior.objectId = options.objectId;
        if (options?.objectName) behavior.objectName = options.objectName;
        if (options?.durationMs !== undefined) behavior.durationMs = options.durationMs;
        if (options?.amount) behavior.amount = options.amount;
        if (options?.quantity !== undefined) behavior.quantity = options.quantity;
        if (options?.score !== undefined) behavior.score = options.score;
        if (options?.serverId) behavior.serverId = options.serverId;
        if (options?.level !== undefined) behavior.level = options.level;
        evt.behavior = behavior;

        if (UbaAnalytics._webQueue.length >= UbaAnalytics.MAX_WEB_QUEUE) {
            UbaAnalytics._webQueue.shift();
        }
        UbaAnalytics._webQueue.push(evt);
        const batchSize = UbaAnalytics._config?.batchSize ?? 20;
        if (UbaAnalytics._webQueue.length >= batchSize) {
            void UbaAnalytics.flush();
        }
    }

    public static identify(userId: number): void {
        UbaAnalytics._userId = userId;
        UbaAnalytics._wxClient?.identify(userId);
    }

    public static resetUser(): void {
        UbaAnalytics._userId = undefined;
        UbaAnalytics._wxClient?.resetUser();
    }

    public static setSuperProperties(props: Record<string, string>): void {
        Object.assign(UbaAnalytics._superProps, props);
        UbaAnalytics._wxClient?.setSuperProperties(props);
    }

    public static async flush(): Promise<void> {
        if (!UbaAnalytics._enabled) return;

        if (UbaAnalytics._wxClient) {
            await UbaAnalytics._wxClient.flush();
            return;
        }

        const cfg = UbaAnalytics._config;
        if (!cfg || UbaAnalytics._webFlushing || UbaAnalytics._webQueue.length === 0 || typeof fetch !== 'function') return;

        UbaAnalytics._webFlushing = true;
        const events = UbaAnalytics._webQueue.splice(0, UbaAnalytics._webQueue.length);
        const url = cfg.endpoint.replace(/\/+$/, '') + (cfg.path ?? '/uba/v1/report');
        let body = '';
        try {
            body = JSON.stringify({
                appId: cfg.appId,
                appSecret: cfg.appSecret,
                events,
            });
        } catch (err) {
            UbaAnalytics._webFlushing = false;
            if (cfg.debug) console.warn('[UBA] web stringify failed:', err);
            return;
        }
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {'content-type': 'application/json'},
                body,
            });
            if (res && typeof res.ok === 'boolean' && !res.ok && res.status >= 500) {
                UbaAnalytics._webQueue.unshift(...events);
                if (UbaAnalytics._webQueue.length > UbaAnalytics.MAX_WEB_QUEUE) {
                    UbaAnalytics._webQueue.splice(0, UbaAnalytics._webQueue.length - UbaAnalytics.MAX_WEB_QUEUE);
                }
            }
        } catch (err) {
            UbaAnalytics._webQueue.unshift(...events);
            if (UbaAnalytics._webQueue.length > UbaAnalytics.MAX_WEB_QUEUE) {
                UbaAnalytics._webQueue.splice(0, UbaAnalytics._webQueue.length - UbaAnalytics.MAX_WEB_QUEUE);
            }
            if (cfg.debug) console.warn('[UBA] web flush failed:', err);
        } finally {
            UbaAnalytics._webFlushing = false;
        }
    }

    public static destroy(): void {
        if (UbaAnalytics._wxClient) {
            UbaAnalytics._wxClient.destroy();
            UbaAnalytics._wxClient = null;
        }
        if (UbaAnalytics._webTimer) {
            clearInterval(UbaAnalytics._webTimer);
            UbaAnalytics._webTimer = null;
        }
        UbaAnalytics._webQueue = [];
        UbaAnalytics._enabled = false;
    }

    private static uuidV4(): string {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    }

    private static loadOrCreateWebDeviceId(): string {
        const key = '__uba_device_id__';
        try {
            const ls = (globalThis as any).localStorage;
            if (ls) {
                const existing = ls.getItem(key);
                if (existing) return existing;
                const id = UbaAnalytics.uuidV4();
                ls.setItem(key, id);
                return id;
            }
        } catch {
            // ignore
        }
        return UbaAnalytics.uuidV4();
    }
}
