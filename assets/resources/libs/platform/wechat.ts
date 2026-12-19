import {error} from "cc";

import {EventType, IReportEvent} from "db://assets/resources/libs/platform/report_event";
import {IAppletPlatform, IShareOptions} from "db://assets/resources/libs/platform/interface";
import {getApplicationVersion} from "db://assets/resources/common/scripts/configs/version";

/**
 * 微信小程序平台
 */
export class WechatApplet implements IAppletPlatform {
    private static _instance: WechatApplet = null;

    public static get instance(): WechatApplet {
        if (WechatApplet._instance == null) {
            WechatApplet._instance = new this();
        }
        return WechatApplet._instance;
    }

    // 激励视频广告位 ID——换成你自己的（微信公众平台 → 流量主 → 广告位管理）
    private static _adUnitId = 'adunit-xxxxxxxxxxxxxxxx';
    private static _rewardedVideoAd: WechatMinigame.RewardedVideoAd = null;
    private static _onPayReward: Function = null;

    /**
     * 初始化
     */
    public async init(): Promise<boolean> {
        const version = wx.getSystemInfoSync().SDKVersion;
        console.log(`微信小游戏SDK版本号： ${version}`);

        if (wx.createRewardedVideoAd) {
            WechatApplet._rewardedVideoAd = wx.createRewardedVideoAd({
                adUnitId: WechatApplet._adUnitId
            });
            if (WechatApplet._rewardedVideoAd) {
                WechatApplet._rewardedVideoAd.onClose(this.onRewardedVideoAdClose);
                WechatApplet._rewardedVideoAd.onError(this.onRewardedVideoAdError);
            }
        }

        // this.registerPrivacyContract();

        return true;
    }

    public login(): boolean {
        wx.login({
            success(res) {
                if (res.code) {
                    //发起网络请求
                    wx.request({
                        url: 'https://example.com/onLogin',
                        data: {
                            code: res.code
                        }
                    });
                    return true;
                } else {
                    error('登录失败: ' + res.errMsg);
                    return false;
                }
            },
            fail(err: WechatMinigame.RequestFailCallbackErr) {
                error('登录失败: ' + err.errMsg);
                return false;
            }
        });

        return true;
    }

    /**
     * 检查登陆会话
     */
    checkSession(): boolean {
        return false;
    }

    /**
     * 显示视频奖励广告
     */
    public async showVideoAd(onPayReward: Function): Promise<boolean> {
        if (WechatApplet._rewardedVideoAd == null) {
            return false;
        }

        WechatApplet._onPayReward = onPayReward;

        await WechatApplet._rewardedVideoAd.show()
            .catch(() => {
                WechatApplet._rewardedVideoAd.load()
                    .then(() => WechatApplet._rewardedVideoAd.show())
                    .catch((err: any) => {
                        error('激励视频 广告显示失败', err);
                        return false;
                    });
            });

        return true;
    }

    /**
     * 游戏事件上报
     */
    public reportEvent(eventId: EventType, eventData: IReportEvent) {
        const jsonData = eventData === null ? null : JSON.stringify(eventData) as unknown;
        if (wx.reportEvent) {
            wx.reportEvent(eventId, jsonData as WechatMinigame.IAnyObject);
        }
    }

    public isRelease(): boolean {
        const ret = wx.getAccountInfoSync();
        switch (ret.miniProgram.envVersion) {
            case 'develop':
                return false;
            case 'trial':
                return false;
            case "release":
                return true;
        }
    }

    /**
     * 获取小程序的版本号
     */
    public getVersion(): string {
        const ret = wx.getAccountInfoSync();

        let envVersion: string;
        switch (ret.miniProgram.envVersion) {
            case 'develop':
                envVersion = '开发版';
                break
            case 'trial':
                envVersion = '体验版';
                break
            case "release":
                envVersion = '发行版';
                break
        }

        const version = (ret.miniProgram.version == '') ? getApplicationVersion() : ret.miniProgram.version;

        return envVersion + ' v' + version;
    }

    /**
     * 从本地缓存中同步获取指定 key 的内容
     * @param key 数据的键
     */
    public getStorage(key: string): any {
        return wx.getStorageSync(key);
    }

    /**
     * 将数据存储在本地缓存中指定的 key 中。
     * @param key 数据的键
     * @param data 数据
     */
    public setStorage(key: string, data: any) {
        return wx.setStorageSync(key, data);
    }

    /**
     * 隐私信息授权
     * @private
     */
    private registerPrivacyContract() {
        if (wx.onNeedPrivacyAuthorization) {
            wx.onNeedPrivacyAuthorization((res: WechatMinigame.GeneralCallbackResult) => {
                console.log('触发本次事件的接口是：' + res.errMsg);
            })
        }
    }

    /**
     * 将小游戏快捷方式添加到手机桌面上
     */
    public addShortcut(): void {
    }

    /**
     * 手机振动
     * @param long true：长震动，400ms；false：短振动，15ms。
     */
    public vibrate(long: boolean): void {
        if (long) {
            wx.vibrateLong({
                success(res) {
                    console.log(res);
                },
                fail(res) {
                    console.log(`vibrateLong调用失败`);
                },
            });
        } else {
            wx.vibrateShort({
                type: 'medium',
                success(res) {
                    console.log(res);
                },
                fail(err) {
                    console.log(`vibrateShort调用失败`, err);
                },
            });
        }
    }

    /**
     * 获取当前地理位置所在的城市名称
     */
    public getLocationCity(): string {
        wx.getFuzzyLocation({
            type: 'wgs84',
            success(res) {
                const latitude = res.latitude
                const longitude = res.longitude
            }
        })
        return '';
    }

    /**
     * 事件回调 - 奖励视频关闭回调，用户点击了【关闭广告】按钮。
     * @param res
     * @private
     */
    private onRewardedVideoAdClose(res: WechatMinigame.RewardedVideoAdOnCloseListenerResult) {
        // 正常播放结束，可以下发游戏奖励
        // 播放中途退出，不下发游戏奖励
        const isEnded = res && res.isEnded;
        if (WechatApplet._onPayReward) {
            WechatApplet._onPayReward(isEnded);
            WechatApplet._onPayReward = null;
        }
    }

    /**
     * 事件回调 - 激励视频错误
     * @param res
     * @private
     */
    private onRewardedVideoAdError(res: WechatMinigame.GridAdOnErrorListenerResult) {
        error('激励视频错误：', res.errCode, res.errMsg);
        const isEnded = false;
        if (WechatApplet._onPayReward) {
            WechatApplet._onPayReward(isEnded);
            WechatApplet._onPayReward = null;
        }
    }
    /**
     * 注册 Android 返回键回调。微信小游戏没有拦截返回键的 API，空实现。
     */
    public onBackPress(cb: ((...args: any[]) => void) | null): void {
        // 微信不支持拦截 Android 物理返回键
    }

    public share(opts: IShareOptions): Promise<boolean> {
        return new Promise((resolve) => {
            if (!wx.shareAppMessage) {
                resolve(false);
                return;
            }
            wx.shareAppMessage({title: opts.title, imageUrl: opts.imageUrl, query: opts.query});
            resolve(true); // 小游戏主动分享无可靠结果回调，发起即视为成功
        });
    }
    /**
     * 微信开放数据域上下文（好友排行榜等受限数据只能子域访问）。
     */
    public getOpenDataContext(): any {
        return wx.getOpenDataContext();
    }
}