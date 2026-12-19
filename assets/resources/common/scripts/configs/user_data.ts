import {Singleton} from "db://assets/resources/libs/utils/singleton";
import GameUtils from "db://assets/resources/libs/utils/utils";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";


/**
 * 用户游戏统计数据
 */
interface UserPlayData {
    todayFirstPlayTime?: Date;  // 今天第一次游戏的时间
    playCount: number;          // 今天玩游戏的次数
    winCount: number;           // 今天游戏胜利次数
    lostCount: number;          // 今天游戏失败次数
    winGold: number;            // 今天游戏所得金币

    sublevelFails: Object;      // 子关卡失败次数统计
}

type LevelResults = {};

/**
 * 用户每日签到的数据
 */
interface UserDailyAttendanceData {
    attendanceCount: number;        // 签到次数
    firstAttendanceTime: Date;      // 第一次签到时间
    lastAttendanceTime: Date;       // 上一次签到时间
}

type SkinBag = Array<number>;
// class SkinBag extends Array<number> {
//     toJSON() {
//         return [...this]
//     }
// }

/**
 * 用户的皮肤信息
 */
interface UserSkinData {
    skinId: number | null;  // 当前皮肤
    skins: SkinBag;         // 皮肤背包
}


/**
 * 用户的数据
 */
interface UserData {
    uid: string;                // 用户ID
    openid: string;             // 开放用户ID
    account: string;            // 用户名
    newUser: boolean;           // 新用户

    token: string;              // 登录令牌

    gold: number;               // 金币

    locationRanking: number;                    // 地区排名
    ranking: number;                            // 自己的排名

    playInfo: UserPlayData;                     // 游戏统计
    dailyAttendance: UserDailyAttendanceData;   // 每日签到
    levels: LevelResults;                       // 通关情况

    skinInfo: UserSkinData;                     // 用户皮肤

    lastLoginTime: Date;                        // 最后一次登陆时间
}

/**
 * 用户数据管理器
 */
export class UserDataManager extends Singleton<UserDataManager>() {
    private _userData: UserData;

    protected constructor() {
        super();

        this.resetUserdata();
        // this.loadUserData();
    }

    /**
     * 重置用户数据
     */
    public resetUserdata() {
        this._userData = {
            uid: '',
            openid: '',
            account: '',
            token: '',
            newUser: false,
            gold: 0,
            locationRanking: 1,
            ranking: 1,

            playInfo: {
                todayFirstPlayTime: null,
                playCount: 0,
                winCount: 0,
                lostCount: 0,
                winGold: 0,
                sublevelFails: {},
            } as UserPlayData,

            dailyAttendance: {
                attendanceCount: 0,
                lastAttendanceTime: null,
            } as UserDailyAttendanceData,

            levels: {} as any,

            skinInfo: {
                skinId: 6,
                skins: [],
            },

            lastLoginTime: null,
        }
    }

    public get userData() {
        return this._userData;
    }

    public get gold() {
        return this._userData.gold;
    }

    public set increaseGold(gold: number) {
        this._userData.gold += gold;
        this.saveUserData();
    }

    /**
     * 保存用户基本信息
     * @param uid 用户ID
     * @param account 用户名
     * @param openid 开放用户ID
     * @param token 令牌
     * @param newUser 新用户
     */
    public setUserInfo(uid: string, account: string, openid: string, token: string, newUser?: boolean) {
        this._userData.uid = uid;
        this._userData.account = account;
        this._userData.openid = openid;
        this._userData.token = token;
        this._userData.newUser = newUser;
        this.saveUserData();
    }

    /**
     * 刷新最后一次登陆时间
     */
    public refreshLastLoginTime() {
        this._userData.lastLoginTime = new Date();
        this.saveUserData();
    }

    /**
     * 是否今天第一次登陆游戏
     */
    public get isTodayFirstLogin() {
        if (this._userData.lastLoginTime == null) {
            return true;
        }
        return !GameUtils.isToday(this._userData.lastLoginTime);
    }

    /**
     * 当前皮肤的ID
     */
    public get currentSkinId() {
        return this._userData.skinInfo.skinId;
    }

    /**
     * 皮肤背包中是否存在当前皮肤
     * @param skinId 皮肤ID
     */
    public hasSkin(skinId: number): boolean {
        if (this._userData.skinInfo.skins == null) {
            return false;
        }
        return this._userData.skinInfo.skins.includes(skinId);
    }

    /**
     * 添加皮肤
     * @param skinId 皮肤ID
     */
    public addSkin(skinId: number): boolean {
        if (this.hasSkin(skinId)) {
            return false;
        }
        if (this._userData.skinInfo.skins == null) {
            this._userData.skinInfo.skins = [];
        }
        this._userData.skinInfo.skins.push(skinId);
        this.saveUserData();
        return true;
    }

    /**
     * 使用皮肤
     * @param skinId 皮肤ID
     */
    public useSkin(skinId: number): boolean {
        // if (!this.hasSkin(skinId)) {
        //     return false;
        // }
        this._userData.skinInfo.skinId = skinId;
        this.saveUserData();
        return true;
    }

    /**
     * 获取某一款游戏的游戏等级
     * @param gameId 游戏ID
     */
    public getGameLevel(gameId: number): number {
        return this._userData.levels[gameId] || 0;
    }

    /**
     * 升级游戏等级
     * @param gameId 游戏ID
     */
    public upgradeGameLevel(gameId: number) {
        const levelId = this.getGameLevel(gameId);

        this._userData.levels[gameId] = levelId + 1;
        // log('upgradeGameLevel', levelId)
        this.saveUserData();
    }

    public setGameLevel(gameId: number, levelId: number) {
        this._userData.levels[gameId] = levelId;
        // log('setGameLevel', levelId)
        this.saveUserData();
    }

    /**
     * 游戏次数计数
     */
    public countPlayCount() {
        this.updatePlayInfo();
        this._userData.playInfo.playCount += 1;
        this.saveUserData();
    }

    /**
     * 胜利次数计数
     */
    public countWinCount() {
        this.updatePlayInfo();
        this._userData.playInfo.winCount += 1;
        this.saveUserData();
    }

    /**
     * 子关卡失败次数计数
     * @param sublevelId 子关卡ID
     */
    public countSublevelFailCount(sublevelId: number) {
        this._userData.playInfo.sublevelFails[sublevelId]++;
        this._userData.playInfo.lostCount++;
        this.saveUserData();
    }

    /**
     * 获取子关卡失败次数
     * @param sublevelId 子关卡ID
     */
    public getSublevelFailCount(sublevelId: number): number {
        return this._userData.playInfo.sublevelFails[sublevelId];
    }

    /**
     * 设置排名信息
     * @param myRanking 个人排名
     * @param locationRanking 地区排名
     */
    public setRanking(myRanking: number, locationRanking: number) {
        this._userData.ranking = myRanking;
        this._userData.locationRanking = locationRanking;
        this.saveUserData();
    }

    /**
     * 连续签到次数
     */
    public get attendanceCount() {
        if (this._userData == null || this._userData.dailyAttendance == null) {
            return 0;
        }
        return this._userData.dailyAttendance.attendanceCount;
    }

    /**
     * 签到
     */
    public dailyAttendance() {
        // 今天已经签过到，不能再签到。
        if (!this.canDailyAttendanceToday()) {
            return false;
        }

        const now = new Date();

        // 第一次签到
        if (this._userData.dailyAttendance.firstAttendanceTime == null
            || this._userData.dailyAttendance.lastAttendanceTime == null) {
            this._userData.dailyAttendance.firstAttendanceTime = now;
            this._userData.dailyAttendance.lastAttendanceTime = now;
            this._userData.dailyAttendance.attendanceCount = 1;
            this.saveUserData();
            return true;
        }

        // 隔天签到，重新签到
        const diffDay = GameUtils.dayDiff(this._userData.dailyAttendance.lastAttendanceTime, now);
        if (diffDay > 1) {
            this._userData.dailyAttendance.firstAttendanceTime = now;
            this._userData.dailyAttendance.lastAttendanceTime = now;
            this._userData.dailyAttendance.attendanceCount = 1;
            this.saveUserData();
            return true;
        }

        // 连续签到7天，重新开始签到。
        const attendanceCount = GameUtils.dayDiff(this._userData.dailyAttendance.firstAttendanceTime, now);
        if (attendanceCount >= 7) {
            this._userData.dailyAttendance.firstAttendanceTime = now;
            this._userData.dailyAttendance.lastAttendanceTime = now;
            this._userData.dailyAttendance.attendanceCount = 1;
            this.saveUserData();
            return true;
        }

        // 连续签到
        this._userData.dailyAttendance.lastAttendanceTime = now;
        this._userData.dailyAttendance.attendanceCount += 1;
        this.saveUserData();

        return true;
    }

    /**
     * 今天还能够签到吗
     */
    public canDailyAttendanceToday(): boolean {
        if (this._userData.dailyAttendance.lastAttendanceTime == null) {
            return true;
        }

        const isToday = GameUtils.isToday(this._userData.dailyAttendance.lastAttendanceTime);
        return !isToday;
    }

    /**
     * 需不需要重置每日签到
     */
    public needResetDailyAttendance(): boolean {
        if (this._userData.dailyAttendance.firstAttendanceTime == null ||
            this._userData.dailyAttendance.lastAttendanceTime == null) {
            return false;
        }

        const now = new Date();

        // 签到时间间隔超过1天，需要重新开始。
        const diffDays = GameUtils.dayDiff(this._userData.dailyAttendance.lastAttendanceTime, now);
        if (diffDays > 1) {
            return true;
        }

        // 连续签到时间超过7天，也需要重新开始。
        const totalDays = GameUtils.dayDiff(this._userData.dailyAttendance.firstAttendanceTime, now);
        if (totalDays >= 7) {
            return true;
        }

        return this._userData.dailyAttendance.attendanceCount > 7;
    }

    /**
     * 重置每日签到
     */
    public resetDailyAttendance() {
        this._userData.dailyAttendance.firstAttendanceTime = null;
        this._userData.dailyAttendance.lastAttendanceTime = null;
        this._userData.dailyAttendance.attendanceCount = 0;
        this.saveUserData();
    }

    /**
     * 更新游戏统计数据
     * @protected
     */
    public updatePlayInfo() {
        const now = new Date();
        if (this._userData.playInfo.todayFirstPlayTime == null) {
            this._userData.playInfo.todayFirstPlayTime = now;
        } else {
            const isToday = GameUtils.isToday(this._userData.playInfo.todayFirstPlayTime);
            if (!isToday) {
                this._userData.playInfo.playCount = 0;
                this._userData.playInfo.winCount = 0;
                this._userData.playInfo.lostCount = 0;
                this._userData.playInfo.winGold = 0;
            }
        }
        this.saveUserData();
    }

    /**
     * 加载用户数据
     */
    public loadUserData(): boolean {
        const data = IntegrationPlatform.instance.getStorage('user_data');
        if (data == null) {
            return false;
        }

        this._userData = data;

        if (data.dailyAttendance.firstAttendanceTime) {
            this._userData.dailyAttendance.firstAttendanceTime = new Date(data.dailyAttendance.firstAttendanceTime);
        }
        if (data.dailyAttendance.lastAttendanceTime) {
            this._userData.dailyAttendance.lastAttendanceTime = new Date(data.dailyAttendance.lastAttendanceTime);
        }

        if (data.lastLoginTime) {
            this._userData.lastLoginTime = new Date(data.lastLoginTime);
        }

        if (data.skinInfo.skins) {
            this._userData.skinInfo.skins = data.skinInfo.skins;
            // console.log('data.skinInfo.skins', this._userData.skinInfo);
        }

        this._userData.playInfo.todayFirstPlayTime = null;

        return true;
    }

    /**
     * 保存用户数据
     */
    public saveUserData() {
        // log("保存用户数据", json, this._userData.levels);
        IntegrationPlatform.instance.setStorage('user_data', this._userData);
    }
}
