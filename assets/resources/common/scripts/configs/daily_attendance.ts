import {JsonAsset, error} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

/**
 * 每日签到奖励类型
 */
export enum RewardType {
    Score = 'score',    // 积分
    Time = 'time',      // 游戏时间
    Skin = 'skin',      // 皮肤
}

/**
 * 每日签到数据项
 */
export interface AttendanceItem {
    day: number;        // 第几天
    type: RewardType;   // 奖励类型
    reward: number;     // 奖励值
    skin_id?: number;   // 皮肤ID
}

/**
 * 每日签到数据项管理器
 */
export default class DailyAttendanceItemManager extends Singleton<DailyAttendanceItemManager>() {
    private _items: Array<AttendanceItem>;

    protected constructor() {
        super();
        this._items = new Array<AttendanceItem>(0);
        // this.loadConfig()
    }

    // 获取列表
    public get items(): Array<AttendanceItem> {
        return this._items;
    }

    public getItemsByDay(day: number): (AttendanceItem | null) {
        // console.log(this._items, day)
        if (this._items == null) {
            return null;
        }
        return this._items.find((obj) => {
            return obj.day === day;
        });
    }

    // 加载配置
    public async loadConfig(bundleName: string = 'resources') {
        if (this._items != null && this._items.length !== 0) {
            return true;
        }

        let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName, "common/data/daily_attendance", JsonAsset);
        if (err) {
            error('load daily attendance config failed, err:' + err);
            return false;
        }

        this._items = asset.json as Array<AttendanceItem>;
        // console.log(this._items);

        return true;
    }
}
