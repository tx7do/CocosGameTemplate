import {Singleton} from "db://assets/resources/libs/utils/singleton";
import UserDataManager from "db://assets/resources/common/scripts/configs/user_data";

/**
 * 关卡流程（对标 Unity 版 GameFlow）：
 * 进度解锁持久化在 UserDataManager.gameLevels[gameId]（值 = 已解锁到的最大关卡下标，0 起）。
 *
 * 用法（游戏入口 start 里）：
 *   LevelFlow.instance.begin({gameId: 1001, totalLevels: 20});
 *   this._lf.goto(选关面板选中的下标);
 *   // 玩家通关时：
 *   this._lf.complete();                    // 解锁下一关并写存档
 *   if (this._lf.hasNext()) this._lf.next();
 */
export class LevelFlow extends Singleton<LevelFlow>() {
    private _gameId = 0;
    private _total = 0;
    private _current = 0;
    private _begun = false;

    protected constructor() {
        super();
    }

    /**
     * 开始一次关卡会话。解锁进度从存档读取；当前关默认落在最高解锁关。
     */
    public begin(opts: {gameId: number; totalLevels: number}) {
        this._gameId = opts.gameId;
        this._total = Math.max(1, opts.totalLevels);
        const unlocked = this.unlocked();
        this._current = Math.min(unlocked, this._total - 1);
        this._begun = true;
    }

    /** 关卡总数 */
    public get total(): number {
        return this._total;
    }

    /** 当前关卡下标（0 起） */
    public get current(): number {
        return this._current;
    }

    /** 是否已开始会话 */
    public get begun(): boolean {
        return this._begun;
    }

    /** 已解锁到的最大下标（存档） */
    public unlocked(): number {
        return UserDataManager.instance.getGameLevel(this._gameId);
    }

    /** 关卡下标是否已解锁 */
    public isUnlocked(index: number): boolean {
        return index >= 0 && index <= this.unlocked();
    }

    /** 当前关通关：解锁下一关并持久化（不超过最后一关下标 total - 1） */
    public complete() {
        const unlocked = this.unlocked();
        const reached = Math.min(this._current + 1, Math.max(0, this._total - 1));
        if (reached > unlocked) {
            UserDataManager.instance.setGameLevel(this._gameId, reached);
        }
    }

    /** 是否还有下一关 */
    public hasNext(): boolean {
        return this._current + 1 < this._total;
    }

    /** 进入下一关（需已解锁）；无下一关返回 false */
    public next(): boolean {
        if (!this.hasNext() || !this.isUnlocked(this._current + 1)) {
            return false;
        }
        this._current++;
        return true;
    }

    /** 重开当前关（下标不变，供场景重载前的语义调用） */
    public restart() {
        // 下标不变；保留方法是为了调用侧语义清晰
    }

    /** 跳到指定关（需已解锁） */
    public goto(index: number): boolean {
        if (!this.isUnlocked(index) || index >= this._total) {
            return false;
        }
        this._current = index;
        return true;
    }
}
