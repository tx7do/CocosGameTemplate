import {IAppletPlatform, IShareOptions} from "db://assets/resources/libs/platform/interface";
import {EventType, IReportEvent} from "db://assets/resources/libs/platform/report_event";
import {getApplicationVersion} from "db://assets/resources/common/scripts/configs/version";

/**
 * 抖音小程序平台
 */
export class DouYinApplet implements IAppletPlatform {
    private static _instance: DouYinApplet = null;

    public static get instance(): DouYinApplet {
        if (DouYinApplet._instance == null) {
            DouYinApplet._instance = new this();
        }
        return DouYinApplet._instance;
    }

    private static _adUnitId = '';
    // private static _rewardedVideoAd: tt.RewardedVideoAd = null;
    private static _onPayReward: Function = null;

    /**
     * 初始化
     */
    public async init(): Promise<boolean> {
        const version = tt.getSystemInfoSync().SDKVersion;
        console.log(`抖音小游戏SDK版本号： ${version}`);

        // const videoAd = tt.createRewardedVideoAd({
        //     adUnitId: DouYinApplet._adUnitId,
        // });
        // DouYinApplet._rewardedVideoAd = videoAd;

        return true;
    }

    /**
     * 是否是发行版
     */
    isRelease(): boolean {
        const ret = tt.getEnvInfoSync();
        switch (ret.microapp.envType) {
            case 'development':
                return false;
            case 'preview':
                return false;
            case "production":
                return true;
        }
    }

    /**
     * 获取小程序的版本号
     */
    public getVersion(): string {
        const ret = tt.getEnvInfoSync();

        let envVersion: string;
        switch (ret.microapp.envType) {
            case 'development':
                envVersion = '测试版';
                break
            case 'preview':
                envVersion = '预览版';
                break
            case "production":
                envVersion = '发行版';
                break
        }

        const version = (ret.microapp.mpVersion == '') ? getApplicationVersion() : ret.microapp.mpVersion;

        return envVersion + ' v' + version;
    }

    /**
     * 登录
     */
    public login(): boolean {
        tt.login({
            force: true,
            success(res) {
                console.log(`login 调用成功${res.code} ${res.anonymousCode}`);
            },
            fail(res) {
                console.log(`login 调用失败`);
            },
        });

        return true;
    }

    /**
     * 检查登陆会话
     */
    checkSession(): boolean {
        tt.checkSession({
            success: (res) => {
                console.log(`tt.checkSession success`, res);
            },
            fail: (err) => {
                console.log(`tt.checkSession failed`, err);
                this.login();
            },
            complete: () => {
                console.log(`tt.checkSession completed`);
            }
        });

        return false;
    }

    /**
     * 显示视频奖励广告
     * @param onPayReward 给付奖励回调
     */
    async showVideoAd(onPayReward: Function): Promise<boolean> {
        // if (DouYinApplet._rewardedVideoAd) {
        //     tt.showLoading();
        //     DouYinApplet._rewardedVideoAd.show();
        // }

        return false;
    }

    /**
     * 事件上报
     * @param eventId 事件ID
     * @param eventData 事件内容
     */
    public reportEvent(eventId: EventType, eventData: IReportEvent) {
        tt.reportAnalytics(eventId, eventData as any);
    }

    /**
     * 从本地缓存中同步获取指定 key 的内容
     * @param key 数据的键
     */
    public getStorage(key: string): any {
        return tt.getStorageSync(key);
    }

    /**
     * 将数据存储在本地缓存中指定的 key 中。
     * @param key 数据的键
     * @param data 数据
     */
    public setStorage(key: string, data: any): void {
        tt.setStorageSync(key, data);
    }

    /**
     * 将小游戏快捷方式添加到手机桌面上
     */
    public addShortcut(): void {
    }

    /**
     * 手机振动
     * @param long true：长震动，400ms；false：短振动，Android 震动时间为 30ms，iOS 震动时间为 15ms。
     */
    public vibrate(long: boolean): void {
        if (long) {
            tt.vibrateLong({
                success(res) {
                    console.log(res);
                },
                fail(res) {
                    console.log(`vibrateLong调用失败`);
                },
            });
        } else {
            tt.vibrateShort({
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
        tt.getLocation({
            success(res) {
                console.log(`经度${res.longitude}，维度${res.latitude}`);
            },
            fail(res) {
                console.log(`getLocation调用失败`);
            },
        });
        return '';
    }
    /**
     * 注册 Android 返回键回调（tt.onBackPress，返回 true 拦截默认退出）。
     */
    public onBackPress(cb: ((...args: any[]) => void) | null): void {
        const ttAny = tt as any;
        if (cb == null) {
            ttAny.offBackPress?.();
            return;
        }
        ttAny.onBackPress?.((res: any) => {
            cb(res);
            return true;
        });
    }

    public share(opts: IShareOptions): Promise<boolean> {
        return new Promise((resolve) => {
            const ttAny = tt as any;
            if (!ttAny.shareAppMessage) {
                resolve(false);
                return;
            }
            ttAny.shareAppMessage({title: opts.title, imageUrl: opts.imageUrl, query: opts.query});
            resolve(true);
        });
    }
}