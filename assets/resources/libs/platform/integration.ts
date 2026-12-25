import {sys} from "cc";

import GameUtils from "db://assets/resources/libs/utils/utils";
import {getApplicationVersion} from "db://assets/resources/common/scripts/configs/version";

import {IAppletPlatform, IShareOptions} from "./interface";
import {EventType, IReportEvent} from "./report_event";

import {WechatApplet} from "./wechat";
import {DouYinApplet} from "./douyin";
import {UbaAnalytics} from "./uba_analytics";

/**
 * 集成所有平台
 */
export class IntegrationPlatform implements IAppletPlatform {
    private static _instance: IntegrationPlatform = null;

    public static get instance(): IntegrationPlatform {
        if (IntegrationPlatform._instance == null) {
            IntegrationPlatform._instance = new this();
        }
        return IntegrationPlatform._instance;
    }

    /**
     * 初始化
     */
    public async init(): Promise<boolean> {
        UbaAnalytics.init();
        if (GameUtils.isWxGame()) {
            return await WechatApplet.instance.init();
        } else if (GameUtils.isDyGame()) {
            return await DouYinApplet.instance.init();
        } else {
            return true;
        }
    }

    /**
     * 是否是发行版
     */
    isRelease(): boolean {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.isRelease();
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.isRelease();
        } else {
            return false;
        }
    }

    /**
     * 获取小程序的版本号
     */
    public getVersion(): string {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.getVersion();
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.getVersion();
        } else {
            return 'web v' + getApplicationVersion();
        }
    }

    /**
     * 登录
     */
    public login(): boolean {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.login();
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.login();
        } else {
            return true;
        }
    }

    /**
     * 检查登陆会话
     */
    checkSession(): boolean {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.checkSession();
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.checkSession();
        } else {
            return false;
        }
    }

    /**
     * 显示视频奖励广告
     * @param onPayReward 给付奖励回调
     */
    public async showVideoAd(onPayReward: Function): Promise<boolean> {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.showVideoAd(onPayReward);
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.showVideoAd(onPayReward);
        } else {
            if (onPayReward) {
                onPayReward(true);
            }
            return false;
        }
    }

    /**
     * 事件上报
     * @param eventId 事件ID
     * @param eventData 事件内容
     */
    public async reportEvent(eventId: EventType, eventData: IReportEvent): Promise<void> {
        const props = eventData
            ? Object.fromEntries(
                Object.entries(eventData as Record<string, unknown>)
                    .filter(([, v]) => v !== undefined && v !== null)
                    .map(([k, v]) => [k, String(v)]),
            )
            : undefined;
        UbaAnalytics.track(eventId, props);

        if (GameUtils.isWxGame()) {
            WechatApplet.instance.reportEvent(eventId, eventData);
        } else if (GameUtils.isDyGame()) {
            DouYinApplet.instance.reportEvent(eventId, eventData);
        } else {
            return;
        }
    }

    /**
     * 从本地缓存中同步获取指定 key 的内容
     * @param key 数据的键
     */
    public getStorage(key: string): any {
        let rawData: any;
        if (GameUtils.isWxGame()) {
            rawData = WechatApplet.instance.getStorage(key);
        } else if (GameUtils.isDyGame()) {
            rawData = DouYinApplet.instance.getStorage(key);
        } else {
            rawData = sys.localStorage.getItem(key);
        }

        if (rawData == null || rawData == '' || typeof rawData != "string") {
            return null;
        }

        try {
            rawData = decodeURIComponent(rawData);
            if (!rawData) {
                return null;
            }
            return JSON.parse(rawData);
        } catch (e) {
            console.error('parse json string failed:' + e.toString());
            return null;
        }
    }

    /**
     * 将数据存储在本地缓存中指定的 key 中。
     * @param key 数据的键
     * @param data 数据
     */
    public setStorage(key: string, data: any): void {
        if (data === undefined) {
            data = null;
        }

        let jsonStr = '';
        try {
            jsonStr = JSON.stringify(data);
            jsonStr = encodeURIComponent(jsonStr);
        } catch (e) {
            console.error('json data stringify failed: ' + (e?.message ?? String(e)));
            return;
        }

        if (GameUtils.isWxGame()) {
            WechatApplet.instance.setStorage(key, jsonStr);
        } else if (GameUtils.isDyGame()) {
            DouYinApplet.instance.setStorage(key, jsonStr);
        } else {
            sys.localStorage.setItem(key, jsonStr);
        }
    }

    /**
     * 将小游戏快捷方式添加到手机桌面上
     */
    public addShortcut(): void {
        if (GameUtils.isWxGame()) {
            WechatApplet.instance.addShortcut();
        } else if (GameUtils.isDyGame()) {
            DouYinApplet.instance.addShortcut();
        } else {
            return;
        }
    }

    /**
     * 手机振动
     * @param long true：长振动，false，短振动。
     */
    public vibrate(long: boolean): void {
        if (GameUtils.isWxGame()) {
            WechatApplet.instance.vibrate(long);
        } else if (GameUtils.isDyGame()) {
            DouYinApplet.instance.vibrate(long);
        } else {
            return;
        }
    }

    /**
     * 获取当前地理位置所在的城市名称
     */
    public getLocationCity(): string {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.getLocationCity();
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.getLocationCity();
        } else {
            return '';
        }
    }
    /**
     * 注册 Android 物理返回键回调（传 null 注销）
     */
    public onBackPress(cb: ((...args: any[]) => void) | null): void {
        if (GameUtils.isWxGame()) {
            WechatApplet.instance.onBackPress(cb);
        } else if (GameUtils.isDyGame()) {
            DouYinApplet.instance.onBackPress(cb);
        } else {
            return;
        }
    }

    /**
     * 主动分享（小游戏平台发起即成功；其余环境不可分享返回 false）
     */
    public share(opts: IShareOptions): Promise<boolean> {
        if (GameUtils.isWxGame()) {
            return WechatApplet.instance.share(opts);
        } else if (GameUtils.isDyGame()) {
            return DouYinApplet.instance.share(opts);
        }
        return Promise.resolve(false);
    }
}