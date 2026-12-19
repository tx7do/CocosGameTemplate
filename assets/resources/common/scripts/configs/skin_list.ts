import {JsonAsset, error, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

/**
 * 获取的方式
 */
export enum GetWay {
    PRESENT = 'present',                            // 赠送
    SCORE = 'score',                                // 积分兑换
    DAILY_ATTENDANCE = 'daily_attendance',          // 每日签到
    DAILY_CHALLENGE = 'daily_challenge',            // 每日挑战
    HALLOWEEN_CHALLENGE = 'halloween_challenge',    // 万圣节挑战
}

/**
 * 皮肤数据项
 */
export interface SkinItem {
    id: number;         // ID
    name: string;       // 皮肤名
    head: string;       // 皮肤动画
    getWay: GetWay;     // 获取方式
    price?: number;     // 价格
}

/**
 * 皮肤数据项管理器
 */
export default class SkinItemManager extends Singleton<SkinItemManager>() {
    private _skinList: Array<SkinItem>;

    protected constructor() {
        super();
        this._skinList = new Array<SkinItem>();
        // this.loadConfig()
    }

    // 皮肤数
    public get skinCount(): number {
        return this._skinList.length;
    }

    // 获取列表
    public get getSkins(): Array<SkinItem> {
        return this._skinList
    }

    // 加载配置
    public async loadConfig(bundleName: string = 'resources') {
        if (this._skinList != null && this._skinList.length !== 0) {
            return true;
        }

        let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName, "common/data/skin_list", JsonAsset);
        if (err) {
            error('load skin list config failed, err:' + err);
            return false;
        }

        this._skinList = asset.json as Array<SkinItem>;
        // log(this._skinList);

        return true;
    }
}
