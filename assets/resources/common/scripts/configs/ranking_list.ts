import {JsonAsset, error, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

// 排行数据项
export interface RankingItem {
    ranking: number;        // 排名
    province: string;       // 省、直辖市
    peopleCount: number;    // 玩家人数
}

// 排行数据项管理器
export default class RankingItemManager extends Singleton<RankingItemManager>() {
    private _rankingList: Array<RankingItem>;

    protected constructor() {
        super();
        this._rankingList = new Array<RankingItem>();
        // this.loadConfig()
    }

    // 排行数
    public get rankingCount(): number {
        return this._rankingList.length;
    }

    // 获取列表
    public get getRankings(): Array<RankingItem> {
        return this._rankingList
    }

    // 加载配置
    public async loadConfig(bundleName: string = 'resources') {
        if (this._rankingList != null && this._rankingList.length !== 0) {
            return true;
        }

        let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName, "common/data/ranking_list", JsonAsset);
        if (err) {
            error('load ranking list config failed, err:' + err);
            return false;
        }

        this._rankingList = asset.json as Array<RankingItem>;
        // log(this._rankingList);

        return true;
    }
}
