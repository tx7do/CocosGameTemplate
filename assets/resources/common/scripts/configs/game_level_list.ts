import {JsonAsset, error, log} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

/**
 * 子关卡数
 */
export const SUBLEVEL_TOTAL_COUNT = 2;

/**
 * 关卡子关卡列表
 */
export type GameSublevelArray = [number, number];

/**
 * 过关奖励列表
 */
export type GameAwardPair = [GameAwardType, number];
export type GameAwardMap = Array<GameAwardPair>;

export function getGameAwardCount(awardMap: GameAwardMap, awardType: GameAwardType): number {
    for (let i = 0; i < awardMap.length; ++i) {
        const [_awardType, count] = awardMap[i];
        if (awardType == _awardType) {
            return count;
        }
    }
    return 0;
}

/**
 * 游戏道具列表
 */
export type GamePropData = [number, number, number];    // ID，获取方式，使用次数
export type GamePropDataArray = Array<GamePropData>;

/**
 * 关卡奖励类型
 */
export enum GameAwardType {
    SCORE = 'score',
    SKIN = 'skin',
}

/**
 * 关卡数据
 */
export interface GameLevelData {
    id: number;                         // 关卡ID
    name?: string;                      // 关卡名
    sublevels: GameSublevelArray;       // 子关卡列表

    countDownSecond?: number;           // 倒计时秒数，为空则无倒计时。
    props?: GamePropDataArray;          // 道具
    awards: GameAwardMap;               // 奖励
}

/**
 * 关卡列表
 */
export type GameLevelArray = Array<GameLevelData>;

/**
 * 游戏关卡数据管理器
 */
export class GameLevelManager extends Singleton<GameLevelManager>() {
    private _levels: GameLevelArray = [];

    protected constructor() {
        super();
    }

    /**
     * 获取关卡列表
     */
    public get levels() {
        return this._levels;
    }

    /**
     * 根据关卡ID查询关卡数据
     * @param levelId 关卡ID
     */
    public getLevel(levelId: number): GameLevelData {
        return this._levels.find((obj: GameLevelData) => {
            return obj.id === levelId;
        })
    }

    /**
     * 加载关卡
     * @param bundleName 资源包名
     */
    public async loadLevels(bundleName: string = 'resources'): Promise<boolean> {
        let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName, `datas/levels/levels`, JsonAsset);
        if (err) {
            error(`[${bundleName}] load game level config failed, err:` + err);
            return false;
        }

        this._levels = asset.json as GameLevelArray;
        // log(this._levels);

        // for (let item of this._levels) {
        //     item.awards = new Map(Object.entries(item.awards as Object)) as GameAwardMap;
        // }

        return true;
    }
}

/**
 * 加载子关卡数据
 * @param bundleName 资源包名
 * @param sublevelId 子关卡ID
 */
export async function loadSublevelData<T>(bundleName: string, sublevelId: number): Promise<T> {
    let [asset, err] = await resLoader.asyncLoad<JsonAsset>(bundleName, `datas/levels/` + sublevelId.toString(), JsonAsset);
    if (err) {
        error(`[${bundleName}] load game sublevel data failed, err:` + err);
        return null;
    }

    log(`【${sublevelId}】加载子关卡数据成功`);

    return asset.json as T;
}
