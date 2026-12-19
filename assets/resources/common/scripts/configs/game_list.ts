import {error, JsonAsset, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

// 游戏数据项
export interface GameItem {
    id: number;     // ID
    name: string;   // 游戏名称

    icon?: string;  // 游戏图标
    scene?: string; // 游戏场景

    hot?: boolean; // 最热
    newest?: boolean; // 最新
}

// 游戏数据项管理器
export default class GameItemManager extends Singleton<GameItemManager>() {
    private _games: Array<GameItem>;

    protected constructor() {
        super();
        this._games = new Array<GameItem>();
        // this.loadGames().then()
    }

    // 游戏个数
    public get gameCount(): number {
        return this._games.length;
    }

    // 获取列表
    public get getGames(): Array<GameItem> {
        return this._games;
    }

    public getGameBySceneName(sceneName: string): GameItem {
        return this._games.find((obj: GameItem) => {
            return obj.scene === sceneName;
        })
    }

    public getGameById(id: number): GameItem {
        return this._games.find((obj: GameItem) => {
            return obj.id === id;
        })
    }

    // 加载配置
    public async loadGames() {
        if (this._games != null && this._games.length !== 0) {
            return true;
        }

        let [asset, err] = await resLoader.asyncLoad<JsonAsset>('resources', "common/data/game_list", JsonAsset);
        if (err) {
            error('load game list config failed, err:' + err);
            return false;
        }

        this._games = asset.json as Array<GameItem>;
        // log(this._games);

        return true;
    }
}
