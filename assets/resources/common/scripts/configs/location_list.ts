import {JsonAsset, error, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

// 地理数据项
export interface LocationItem {
    ranking: number;        // 排名
    province: string;       // 省、直辖市
    peopleCount: number;    // 玩家人数
}

// 地理数据项管理器
export default class LocationItemManager extends Singleton<LocationItemManager>() {
    private _locationList: Array<LocationItem>;

    protected constructor() {
        super();
        this._locationList = new Array<LocationItem>();
        // this.loadConfig()
    }

    // 地理数
    public get locationCount(): number {
        return this._locationList.length;
    }

    // 获取列表
    public get getLocations(): Array<LocationItem> {
        return this._locationList
    }

    // 加载配置
    public async loadConfig(bundleName:string = 'resources') {
        let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName,"common/data/location_list", JsonAsset);
        if (err) {
            error('load location list config failed, err:' + err);
            return false;
        }

        this._locationList = asset.json as Array<LocationItem>;
        // log(this._locationList);

        return true;
    }
}
