import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

/**
 * 用户数据（模板版：仅保留通用字段，业务字段按需自行扩展）
 */
interface UserData {
    uid: string;                // 用户ID
    gold: number;               // 金币
    gameLevels: Object;         // 各游戏进度：gameId -> 已解锁关卡序号
}

/**
 * 用户的数据
 */
export default class UserDataManager extends Singleton<UserDataManager>() {
    private _userData: UserData = {
        uid: '',
        gold: 0,
        gameLevels: {},
    };

    protected constructor() {
        super();
    }

    public get gold() {
        return this._userData.gold;
    }

    public set increaseGold(gold: number) {
        this._userData.gold += gold;
        this.saveUserData();
    }

    /**
     * 设置游戏进度
     * @param gameId 游戏ID
     * @param level  已解锁的关卡序号
     */
    public setGameLevel(gameId: number, level: number) {
        this._userData.gameLevels[gameId] = Math.max(this._userData.gameLevels[gameId] || 0, level);
        this.saveUserData();
    }

    public getGameLevel(gameId: number): number {
        return this._userData.gameLevels[gameId] || 0;
    }

    // 加载用户数据
    public loadUserData(): boolean {
        const data = IntegrationPlatform.instance.getStorage('user_data');
        if (data == null) {
            return false;
        }

        this._userData = data;
        // 老档缺字段时补默认值
        this._userData.gold = this._userData.gold || 0;
        this._userData.gameLevels = this._userData.gameLevels || {};
        return true;
    }

    // 保存用户数据
    public saveUserData() {
        IntegrationPlatform.instance.setStorage('user_data', this._userData);
    }
}
