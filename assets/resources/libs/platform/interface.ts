import {EventType, IReportEvent} from "db://assets/resources/libs/platform/report_event";

/**
 * 小程序平台接口
 */
export interface IAppletPlatform {
    /**
     * 初始化
     */
    init(): Promise<boolean>;

    /**
     * 登录
     */
    login(): boolean;

    /**
     * 检查登陆会话
     */
    checkSession(): boolean;

    /**
     * 是否是发行版
     */
    isRelease(): boolean;

    /**
     * 获取版本号
     */
    getVersion(): string;

    /**
     * 显示视频奖励广告
     * @param onPayReward 给付奖励回调
     */
    showVideoAd(onPayReward: Function): Promise<boolean>;

    /**
     * 事件上报
     * @param eventId 事件ID
     * @param eventData 事件内容
     */
    reportEvent(eventId: EventType, eventData: IReportEvent): void;

    /**
     * 从本地缓存中同步获取指定 key 的内容
     * @param key 数据的键
     */
    getStorage(key: string): any;

    /**
     * 将数据存储在本地缓存中指定的 key 中。
     * @param key 数据的键
     * @param data 数据
     */
    setStorage(key: string, data: any): void;

    /**
     * 将小游戏快捷方式添加到手机桌面上
     */
    addShortcut(): void;

    /**
     * 手机振动
     * @param long true：长震动，400ms；false：短振动，15ms。
     */
    vibrate(long: boolean): void;

    /**
     * 获取当前地理位置所在的城市名称
     */
    getLocationCity(): string;

    /**
     * 注册 Android 物理返回键回调（传 null 注销）。
     * 抖音支持拦截；微信小游戏无拦截 API（默认退出，空实现）；其它平台空实现。
     */
    onBackPress(cb: ((...args: any[]) => void) | null): void;

    /**
     * 主动分享（拉新/炫耀）。小游戏平台分享结果不可知，成功发起即 resolve(true)。
     */
    share(opts: IShareOptions): Promise<boolean>;
}

export interface IShareOptions {
    title: string;
    imageUrl?: string;
    query?: string;
}
