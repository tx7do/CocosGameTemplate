import {_decorator, Component, EPhysics2DDrawFlags, error, log, PhysicsSystem2D, tween} from 'cc';

import {CountDown} from "db://assets/resources/common/scripts/widgets/countdown";
import {TickCross} from "db://assets/resources/common/scripts/widgets/tick_cross";
import {LevelInfo} from "db://assets/resources/common/scripts/widgets/level_info";

import {Modal} from "db://assets/resources/libs/utils/modal";
import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";

import {GameEventType} from "db://assets/resources/common/scripts/games/interface";
import {LevelFinish} from "db://assets/resources/common/scripts/modals/level_finish";

import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {AdOpportunity, AdType, EventType} from "db://assets/resources/libs/platform/report_event";

import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";
import GameItemManager, {GameItem} from "db://assets/resources/common/scripts/configs/game_list";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {SceneName} from "db://assets/resources/common/scripts/configs/scene_list";
import {PropConfigArray, PropGetWay, PropId, PropName} from "db://assets/resources/common/scripts/configs/prop_list";
import {
    GameAwardMap,
    GameAwardType,
    GameLevelData,
    GameLevelManager,
    getGameAwardCount,
    loadSublevelData,
    SUBLEVEL_TOTAL_COUNT
} from "db://assets/resources/common/scripts/configs/game_level_list";

import {PropPanel} from "db://assets/resources/common/scripts/props/prop_panel";
import {PropButton} from "db://assets/resources/common/scripts/props/prop_button";

const {ccclass, property} = _decorator;

function PropIdToAdOpportunity(propId: PropId): AdOpportunity {
    switch (propId) {
        case PropId.Undo:
            return AdOpportunity.Undo;
        case PropId.Hint:
            return AdOpportunity.Hint;
        case PropId.AddTimes:
            return AdOpportunity.AddTimes;
        case PropId.Flip:
            return AdOpportunity.Flip;
        case PropId.FlyAway:
            return AdOpportunity.FlyAway;
        case PropId.Ufo:
            return AdOpportunity.Ufo;
        default:
            return AdOpportunity.Invalid;
    }
}


@ccclass('BaseGame')
export abstract class BaseGame extends Component {
    @property({
        tooltip: '√×特效',
        type: TickCross,
    })
    protected tickCross: TickCross = null;

    @property({
        tooltip: '倒计时定时器',
        type: CountDown,
    })
    protected countDown: CountDown = null;

    @property({
        tooltip: '关卡信息',
        type: LevelInfo,
    })
    protected levelInfo: LevelInfo = null;

    @property({
        tooltip: '道具栏',
        type: PropPanel,
    })
    protected propPanel: PropPanel = null;

    @property({
        tooltip: '物理系统开关',
    })
    protected physicsEnable: boolean = true;

    @property({
        tooltip: '物理系统调试开关',
    })
    protected physicsDebug: boolean = false;

    private _pauseGameModal: Modal = new Modal();               // 暂停游戏
    private _gameSuccessModal: Modal = new Modal();             // 游戏成功
    private _gameFailedModal: Modal = new Modal();              // 游戏失败
    private _sublevelIsComingModal: Modal = new Modal();        // 困难关卡
    private _resurrectModal: Modal = new Modal();               // 复活游戏

    protected _sublevel: number = 1;                            // 子关卡号
    protected _levelData: GameLevelData = null;                 // 关卡数据
    protected _gameItem: GameItem = null;                       // 游戏信息

    protected _gameOver: boolean = true;                        // 游戏结束状态

    protected _watchAdCount: number = 0;                        // 观看广告计数
    protected _enterStageTime: Date = new Date();               // 进入关卡的时间
    protected _usePropCounts: Map<string, number> = new Map();  // 使用道具计数

    /**
     * 子关卡号
     */
    public get sublevel(): number {
        return this._sublevel;
    }

    /**
     * 关卡数据
     */
    public get levelData(): GameLevelData {
        if (this._levelData == null) {
            this.updateNextLevelData();
        }
        return this._levelData;
    }

    /**
     * 游戏配置数据
     */
    public get gameItem(): GameItem {
        return this._gameItem;
    }

    /**
     * 获取关卡字符串
     * @protected
     */
    protected get getStageString(): string {
        const gameName: string = this.gameItem.id == 1001 ? '主线' : this.gameItem.name;
        return `${gameName}-${this.level}-${this.sublevel}`;
    }

    /**
     * 子关卡是否已完成
     */
    public get isSublevelDone(): boolean {
        return this._sublevel == SUBLEVEL_TOTAL_COUNT;
    }

    /**
     * 进入关卡的时间
     */
    public get enterStageTime(): Date {
        return this._enterStageTime;
    }

    /**
     * 在本关卡消耗的时间
     */
    public get stageCostSeconds(): number {
        // getSeconds() 是分钟内的秒数（0-59），相减跨分钟会得负数，必须用时间戳差
        return Math.max(0, Math.round((Date.now() - this._enterStageTime.getTime()) / 1000));
    }

    /**
     * 观看广告的次数
     */
    public get watchAdCount(): number {
        return this._watchAdCount;
    }

    /**
     * 重置进入关卡的时间
     * @protected
     */
    protected resetEnterStageTime() {
        this._enterStageTime = new Date();
    }

    /**
     * 重置观看广告的计数
     * @protected
     */
    protected resetWatchAdCount() {
        this._watchAdCount = 0;
    }

    /**
     * 重置使用道具的计数
     * @protected
     */
    protected resetUsePropCount() {
        this._usePropCounts = new Map();
    }

    /**
     * 重置子关卡号
     */
    public resetSublevel() {
        return this._sublevel = 1;
    }

    /**
     * 观看广告计数
     */
    protected countWatchAdCount() {
        this._watchAdCount++;
    }

    /**
     * 道具使用计数
     */
    public usePropCount(propName: string): number {
        return this._usePropCounts.get(propName) || 0;
    }

    /**
     * 统计使用道具计数
     * @param propName 道具名
     * @protected
     */
    protected countUsePropCount(propName: string) {
        this._usePropCounts.set(propName, (this._usePropCounts.get(propName) || 0) + 1);
    }

    /**
     * 播放背景音乐
     */
    async playMusic() {
        await GameAudioManager.instance.playMusic(AudioName.BattleBGM);
    }

    protected async onLoad() {
        this.initPhysicsSystem2D();

        this.registerEvent();

        // await this.playMusic();

        await GameLevelManager.instance.loadLevels(this.bundleName);

        await this.queryGameInfo();

        await this.startGame();
    }

    async start() {
        await this.playMusic();
    }

    /**
     * 注册事件
     * @protected
     */
    protected registerEvent() {
        this.node.on(GameEventType.GOTO_HOME, this.handleReturnHome, this);
        this.node.on(GameEventType.RETURN_GAME, this.handleResumeGame, this);
        this.node.on(GameEventType.SHOW_GAME_LIST, this.handleShowGameList, this);

        this.node.on(GameEventType.NEXT_LEVEL, this.handleEnterNextLevel, this);
        this.node.on(GameEventType.SKIP_LEVEL, this.handleSkipCurrentLevel, this);
        this.node.on(GameEventType.RETRY_LEVEL, this.handleRetryCurrentLevel, this);

        this.node.on(GameEventType.DOUBLE_REWARD, this.handleDoubleReward, this);
        this.node.on(GameEventType.DOUBLE_REWARD, this.handleShareGroup, this);
        this.node.on(GameEventType.RESURRECT, this.handleResurrect, this);
        this.node.on(GameEventType.SHOW_LEVEL_FAILED, this.handleShowLevelFailed, this);

        this.node.on(GameEventType.GAME_TIMEOUT, this.handleGameTimerTimeout, this);
        this.node.on(GameEventType.BOARD_CLEAR, this.handleGameBoardClear, this);
        this.node.on(GameEventType.GAME_FAILED, this.handleGameFailed, this);

        if (this.propPanel) {
            this.propPanel.node.on('use-prop', this.handleUseProp, this);
        }
    }

    /**
     * 启动游戏
     * @protected
     */
    protected async startGame() {
        if (!this._gameOver) {
            error('游戏已经启动');
            return false;
        }

        if (!this.updateNextLevelData()) {
            error('更新下一等级数据失败');
            return false;
        }

        // log('startGame')
        if (this.gameItem !== null && this.levelData === null) {
            error('startGame failed')
            return false;
        }

        this._gameOver = false;

        // 重置各种计数
        this.resetUsePropCount();
        this.resetEnterStageTime();
        this.resetWatchAdCount();

        // 隐藏所有的窗口
        this.hideAllModal(true);

        // 启动定时器
        await this.updateCountDownTimer();

        // 设置关卡信息
        await this.updateLevelInfo();

        // 更新游戏棋盘
        await this.updateGameBoard();

        // 游戏计数
        if (this.sublevel == 1) {
            UserDataManager.instance.countPlayCount();
        }

        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.EnterStage, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            stage_times: UserDataManager.instance.userData.playInfo.playCount,
        });

        // this.hideSublevelIsComingModal();

        return true;
    }

    /**
     * 更新关卡信息
     * @protected
     */
    protected async updateLevelInfo() {
        const levelData = this.levelData! as GameLevelData;
        if (levelData == null) {
            return;
        }

        // 注入关卡数据
        this.setLevel(levelData.id, this.sublevel, levelData.name);

        // 注入道具数据
        if (this.propPanel) {
            let propConfigs: PropConfigArray = [];
            for (const cfg of levelData.props) {
                propConfigs.push({
                    propId: cfg[0] as PropId,
                    getWay: cfg[1] as PropGetWay,
                    count: cfg[2],
                });
            }
            await this.propPanel.setProps(propConfigs);
        }
    }

    /**
     * 更新游戏棋盘
     * @protected
     */
    protected abstract updateGameBoard(): Promise<void>;

    /**
     * 更新下一个关卡的数据
     * @protected
     */
    protected updateNextLevelData() {
        const levelId = UserDataManager.instance.getGameLevel(this.getGameId);
        const nextLevelId = levelId + 1;

        const levelData = GameLevelManager.instance.getLevel(nextLevelId)
        if (levelData == null) {
            error('查询关卡数据失败：', nextLevelId);
            return false;
        }

        // log('获取到关卡信息：', levelData.id)

        this._levelData = levelData;

        return true;
    }

    /**
     * 获取游戏名
     * @protected
     */
    protected abstract get gameName(): string;

    /**
     * 获取资源包名
     * @protected
     */
    protected abstract get bundleName(): string;

    /**
     * 获取主关卡号
     * @protected
     */
    protected get level(): number {
        const levelData = this.levelData! as GameLevelData;
        return levelData ? levelData.id : -1;
    }

    /**
     * 获取奖励列表
     * @protected
     */
    protected get rewards(): GameAwardMap {
        const levelData = this.levelData! as GameLevelData;
        // console.log('rewards', levelData, levelData.awards);
        return levelData ? levelData.awards : [];
    }

    /**
     * 获取游戏ID
     * @protected
     */
    protected get getGameId(): number {
        const gameItem = this.gameItem! as GameItem;
        return gameItem ? gameItem.id : 0;
    }

    /**
     * 游戏完成进度
     */
    public abstract get progressPercentage(): number;

    /**
     * 检测游戏是否已经结束
     */
    public abstract checkGameOver(): boolean;

    /**
     * 给予奖励
     * @param rewards 奖励
     * @protected
     */
    protected giveReward(rewards: GameAwardMap) {
        for (let [awardType, count] of rewards) {
            switch (awardType) {
                case GameAwardType.SCORE:
                    UserDataManager.instance.increaseGold = count;
                    break
                case GameAwardType.SKIN:
                    break
            }
        }
    }

    /**
     * 加载子关卡数据
     * @protected
     */
    protected async loadSublevelData<T>(): Promise<T> {
        const levelData = this.levelData! as GameLevelData;
        if (levelData.sublevels == null) {
            return null;
        }

        const sublevelId = levelData.sublevels[this.sublevel - 1];

        return await loadSublevelData(this.bundleName, sublevelId) as T;
    }

    /**
     * 增加倒计时时间
     * @param addTime 增加的时间
     * @protected
     */
    protected addCountDownTime(addTime: number) {
        if (this.countDown == null) {
            return;
        }
        this.countDown.addCountDownTime(addTime);
    }

    /**
     * 更新定时器
     * @protected
     */
    protected async updateCountDownTimer() {
        if (this.countDown == null) {
            return;
        }

        const levelData = this.levelData! as GameLevelData;

        if (levelData.countDownSecond !== undefined && levelData.countDownSecond > 0) {
            this.countDown.show();
            this.startCountDown(levelData.countDownSecond)
        } else {
            this.countDown.hide();
        }
    }

    /**
     * 初始化物理系统
     * @protected
     */
    protected initPhysicsSystem2D() {
        PhysicsSystem2D.instance.enable = this.physicsEnable;

        if (!PhysicsSystem2D.instance.enable) {
            return;
        }

        log('重力值：', PhysicsSystem2D.instance.gravity)

        if (this.physicsDebug) {
            PhysicsSystem2D.instance.debugDrawFlags = EPhysics2DDrawFlags.Aabb |
                EPhysics2DDrawFlags.Pair |
                EPhysics2DDrawFlags.CenterOfMass |
                EPhysics2DDrawFlags.Joint |
                EPhysics2DDrawFlags.Shape;
        }
    }

    /**
     * 设置关卡信息
     * @param level 主关卡号
     * @param sublevel 子关卡号
     * @param levelName 关卡名
     * @protected
     */
    protected setLevel(level: number, sublevel: number, levelName?: string) {
        if (this.levelInfo) {
            this.levelInfo.setLevel(level, levelName)
            this.levelInfo.setSublevel(sublevel)
        }
    }

    /**
     * 隐藏所有的模态窗口
     * @protected
     */
    protected hideAllModal(exceptComing: boolean = false) {
        this.hidePauseGameModal();
        this.hideLevelFailModal();
        this.hideLevelFinishModal();
        this.hideTickCross();
        if (exceptComing) {
            this.hideSublevelIsComingModal();
        }
        this.hideResurrectModal();
    }

    /**
     * 启动定时器
     * @param countDownTime 倒计时时间，单位：秒。
     * @protected
     */
    protected startCountDown(countDownTime: number) {
        if (this.countDown) {
            this.countDown.startCountDown(countDownTime);
        }
    }

    /**
     * 停止定时器
     * @protected
     */
    protected stopCountDown() {
        if (this.countDown) {
            this.countDown.stopCountDown();
        }
    }

    /**
     * 暂停倒计时
     * @protected
     */
    protected pauseCountDown() {
        if (this.countDown) {
            this.countDown.pauseCountDown();
        }
    }

    /**
     * 恢复倒计时
     * @protected
     */
    protected resumeCountDown() {
        if (this.countDown) {
            this.countDown.resumeCountDown();
        }
    }

    /**
     * 打开模态窗口 - 暂停游戏
     * @protected
     */
    protected async showPauseGame() {
        this.pauseCountDown();

        await this._pauseGameModal.show(this.node, "common/prefabs/games/pause_game")
    }

    /**
     * 隐藏模态窗口 - 暂停游戏
     * @protected
     */
    protected hidePauseGameModal() {
        this._pauseGameModal.hide()

        if (this.countDown) {
            this.countDown.resumeCountDown();
        }
    }

    /**
     * 打开模态窗口 - 关卡挑战成功
     * @param rewards 奖励
     * @param giveReward
     * @protected
     */
    protected async showLevelFinish(rewards: GameAwardMap, giveReward: boolean = false) {
        this.hideAllModal();

        await this._gameSuccessModal.show(this.node, "common/prefabs/games/level_finish");

        const modal = this._gameSuccessModal.node.getComponent(LevelFinish);
        if (modal) {
            const reward = getGameAwardCount(rewards, GameAwardType.SCORE) || 0;

            modal.setLevelRewardScore(reward);

            // console.log('showLevelFinish', reward, giveReward);

            if (giveReward && reward > 0) {
                await modal.giveReward(reward, function () {
                    this.giveReward(this.rewards);
                    modal.updateMyScore();
                }.bind(this));
            }
        }
    }

    /**
     * 隐藏模态窗口 - 关卡挑战成功
     * @protected
     */
    protected hideLevelFinishModal() {
        this._gameSuccessModal.hide();
    }

    /**
     * 打开模态窗口 - 关卡挑战失败
     * @protected
     */
    protected async showLevelFail() {
        this.hideAllModal();

        await this._gameFailedModal.show(this.node, "common/prefabs/games/level_failed");
    }

    /**
     * 隐藏模态窗口 - 关卡挑战失败
     * @protected
     */
    protected hideLevelFailModal() {
        this._gameFailedModal.hide();
    }

    /**
     * 打开模态窗口 - 困难关卡来袭
     * @protected
     */
    protected async showSublevelIsComing() {
        this.hideAllModal();

        await this._sublevelIsComingModal.show(this.node, "common/prefabs/games/hard_sublevel_is_coming", 'resources', false);
    }

    /**
     * 隐藏模态窗口 - 困难关卡来袭
     * @protected
     */
    protected hideSublevelIsComingModal() {
        this._sublevelIsComingModal.hide();
    }

    /**
     * 打开模态窗口 - 复活游戏
     * @protected
     */
    protected async showResurrectModal() {
        this.hideAllModal();
        await this._resurrectModal.show(this.node, "common/prefabs/games/resurrect", 'resources', true);
    }

    /**
     * 隐藏模态窗口 - 复活游戏
     * @protected
     */
    protected hideResurrectModal() {
        this._resurrectModal.hide();
    }

    /**
     * 显示√×
     * @param success 游戏成功，游戏失败。
     * @protected
     */
    protected showTickCross(success: boolean) {
        if (this.tickCross == null) {
            return null;
        }
        if (success) {
            return this.tickCross.success();
        } else {
            return this.tickCross.fail();
        }
    }

    /**
     * 隐藏√×
     * @protected
     */
    protected hideTickCross() {
        if (this.tickCross) {
            this.tickCross.hide();
        }
    }

    /**
     * 显示道具栏
     * @param show 显示或者隐藏
     * @protected
     */
    protected showPropPanel(show: boolean) {
        if (this.propPanel) {
            this.propPanel.node.active = show;
        }
    }

    /**
     * 显示道具提示信息
     * @protected
     * @param showTime 显示的时间，单位：秒。
     */
    protected showPropTips(showTime: number = 2) {
        if (this.propPanel) {
            this.propPanel.showTips(showTime);
        }
    }

    /**
     * 回调方法 - 返回主页
     * @protected
     */
    protected async handleReturnHome() {
        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.ExitStage, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            stage_progress: this.progressPercentage * 1000,
            stage_times: UserDataManager.instance.userData.playInfo.playCount,
            over_times: UserDataManager.instance.getSublevelFailCount(this.sublevel),
            ad_times: this.watchAdCount,
            pass_stage: false,
            duration: this.stageCostSeconds,
            easy_bricks: 0,
            shuffle_times: 0,
            respawn_times: 0,
            prompt_times: this.usePropCount('hint'),
            back_times: this.usePropCount('undo'),
            extra_time_times: this.usePropCount('add_time'),
            turn_times: this.usePropCount('flip'),
            fly_away_times: this.usePropCount('fly_away'),
        });

        GameSceneManager.instance.startScene(SceneName.Main, 'home');
    }

    /**
     * 回调方法 - 倒计时结束
     * @protected
     */
    protected async handleGameTimerTimeout() {
        // log('倒计时结束！')
        await this.handleGameFailed();
    }

    /**
     * 回调方法 - 返回游戏
     * @protected
     */
    protected handleResumeGame() {
        this.hidePauseGameModal();
    }

    /**
     * 回调方法 - 显示游戏列表
     * @protected
     */
    protected handleShowGameList() {
        GameSceneManager.instance.startScene(SceneName.Main, 'resources', {data: {needShowGameList: true}});
    }

    /**
     * 回调方法 - 重试当前关卡
     * @protected
     */
    protected async handleRetryCurrentLevel() {
        await this.handleEnterNextLevel();
    }

    /**
     * 分享到群组
     * @protected
     */
    protected handleShareGroup() {

    }

    /**
     * 回调方法 - 复活游戏
     * @protected
     */
    protected async handleResurrect() {
        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.ShowAd, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            ad_type: AdType.RewardedVideoAd,
            opportunity: AdOpportunity.Resurgence,
        });

        // 显示视频广告
        this.countWatchAdCount();
        await IntegrationPlatform.instance.showVideoAd(async function (isEnded: boolean) {
            GameAudioManager.instance.resumeMusic();
            if (isEnded) {
                await this.resurrectGame();
            } else {
                this.resumeCountDown();
            }
        }.bind(this));
    }

    /**
     * 复活游戏
     * @protected
     */
    protected resurrectGame() {
        this.countUsePropCount(PropName.Resurrect);

        this.hideAllModal();
        this._gameOver = false;
        this.startCountDown(60);

        this.checkGameOver();
    }

    /**
     * 回调方法 - 显示当前关卡失败
     * @protected
     */
    protected async handleShowLevelFailed() {
        await this.showLevelFail();
    }

    /**
     * 回调方法 - 获取双倍积分，并进入下一个大关卡
     * @protected
     */
    protected async handleDoubleReward() {
        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.ShowAd, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            ad_type: AdType.RewardedVideoAd,
            opportunity: AdOpportunity.DoubleReward,
        });

        // 显示视频广告
        this.countWatchAdCount();
        await IntegrationPlatform.instance.showVideoAd(async function (isEnded: boolean) {
            GameAudioManager.instance.resumeMusic();
            if (isEnded) {
                await this.doubleReward();
            } else {
                this.resumeCountDown();
            }
        }.bind(this));
    }

    /**
     * 双倍奖励
     * @protected
     */
    protected async doubleReward() {
        // console.log('doubleReward');

        const modal = this._gameSuccessModal.node.getComponent(LevelFinish);
        if (modal) {
            const reward = modal.reward;
            if (reward > 0) {
                // 再给一次奖励
                // log('doubleReward', this.rewards)
                this.giveReward(this.rewards);

                await modal.giveReward(reward, async function () {
                    this.hideAllModal();

                    // 进入下一大关
                    await this.handleEnterNextLevel();
                }.bind(this));
            }
        } else {
            this.hideAllModal();

            // 再给一次奖励
            // log('doubleReward', this.rewards)
            this.giveReward(this.rewards);

            // 进入下一大关
            await this.handleEnterNextLevel();
        }
    }

    /**
     * 回调方法 - 进入下一个大关卡
     * @protected
     */
    protected async handleEnterNextLevel() {
        // 重置子关卡号
        this.resetSublevel();

        // 开始下一个关卡游戏
        if (!await this.startGame()) {
            // 启动失败，直接返回主页
            await this.handleReturnHome();
        }

        this.hideSublevelIsComingModal();
    }

    /**
     * 回调方法 - 跳过关卡
     * @protected
     */
    protected async handleSkipCurrentLevel() {
        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.ShowAd, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            ad_type: AdType.RewardedVideoAd,
            opportunity: AdOpportunity.SkipStage,
        });

        // 显示视频广告
        console.log('显示视频广告');
        this.countWatchAdCount();
        await IntegrationPlatform.instance.showVideoAd(async function (isEnded: boolean) {
            GameAudioManager.instance.resumeMusic();
            if (isEnded) {
                await this.skipCurrentLevel();
            } else {
                this.resumeCountDown();
            }
        }.bind(this));
    }

    /**
     * 跳过关卡
     * @protected
     */
    protected async skipCurrentLevel() {
        this.hideAllModal();
        this.stopCountDown();
        this._gameOver = true;

        if (!this.isSublevelDone) {
            tween(this.node)
                .call(function () {
                    this.showSublevelIsComing().then();

                    this._sublevel = 2;
                    this.startGame().then();
                }.bind(this))
                .delay(2)
                .call(function () {
                    this.hideSublevelIsComingModal();
                }.bind(this))
                .start();
        } else {
            UserDataManager.instance.upgradeGameLevel(this.getGameId);

            this.updateNextLevelData()

            await this.showLevelFinish(this.rewards, false);
        }
    }

    /**
     * 回调方法 - 游戏清空
     * @protected
     */
    protected async handleGameBoardClear() {
        await this.handleGameFinished();
    }

    /**
     * 回调方法 - 游戏胜利
     * @protected
     */
    protected async handleGameFinished() {
        console.log('回调方法 - 游戏胜利', this._gameOver);

        if (this._gameOver) {
            return;
        }
        this._gameOver = true;

        await GameAudioManager.instance.playAudio(AudioName.GameWin);

        this.stopCountDown();

        this.hideAllModal();

        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.ExitStage, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            stage_progress: this.progressPercentage * 1000,
            stage_times: UserDataManager.instance.userData.playInfo.playCount,
            over_times: UserDataManager.instance.getSublevelFailCount(this.sublevel),
            ad_times: this.watchAdCount,
            pass_stage: true,
            duration: this.stageCostSeconds,
            easy_bricks: 0,
            shuffle_times: 0,
            respawn_times: 0,
            resurrect_times: this.usePropCount(PropName.Resurrect),
            prompt_times: this.usePropCount(PropName.Hint),
            back_times: this.usePropCount(PropName.Undo),
            extra_time_times: this.usePropCount(PropName.AddTimes),
            turn_times: this.usePropCount(PropName.Flip),
            fly_away_times: this.usePropCount(PropName.FlyAway),
            ufo_times: this.usePropCount(PropName.Ufo),
        });

        const tn = this.showTickCross(true)
        if (!this.isSublevelDone) {
            tn
                .delay(0.5)
                .call(async function () {
                    this.hideTickCross();

                    // 转场动画
                    this.showSublevelIsComing().then(function () {
                    }.bind(this));

                    // 开始下一个关卡
                    this._sublevel = 2;
                    this.startGame().then(function () {
                        console.log('进入第二个子关卡');
                    });

                }.bind(this))
                .delay(2)
                .call(function () {
                    this.hideSublevelIsComingModal();
                }.bind(this))
                // .union()
                .start();
        } else {
            tn
                // .delay(1)
                .call(async function () {
                    this.hideTickCross();

                    // log('showLevelFinish', this.rewards)
                    // this.giveReward(this.rewards);

                    UserDataManager.instance.countWinCount();
                    UserDataManager.instance.upgradeGameLevel(this.getGameId);

                    this.updateNextLevelData()

                    await this.showLevelFinish(this.rewards, true);
                }.bind(this))
                // .union()
                .start()
        }
    }

    /**
     * 回调方法 - 游戏失败
     * @protected
     */
    protected async handleGameFailed() {
        if (this._gameOver) {
            return;
        }

        this._gameOver = true;

        await GameAudioManager.instance.playAudio(AudioName.GameLost);

        UserDataManager.instance.countSublevelFailCount(this.sublevel);

        // 上报事件
        await IntegrationPlatform.instance.reportEvent(EventType.OverStage, {
            stage: this.getStageString,
            new_user: UserDataManager.instance.userData.newUser,
            stage_times: UserDataManager.instance.userData.playInfo.playCount,
            stage_progress: this.progressPercentage * 1000,
            over_times: UserDataManager.instance.getSublevelFailCount(this.sublevel),
        });

        this.stopCountDown();

        this.showTickCross(false).call(async function () {
            // 隐藏叉叉
            this.hideTickCross();

            // 爆炸特效

            // 显示对话框
            await this.showResurrectModal();
        }.bind(this)).start();
    }

    /**
     * 回调方法 - 暂停游戏
     * @protected
     */
    protected async handlePauseGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showPauseGame();
    }

    /**
     * 回调方法 - 使用道具
     * @param propButton 道具按钮
     * @protected
     */
    protected async handleUseProp(propButton: PropButton) {
        // console.log('BaseGame.handleUseProp')
        if (!await this.prepareUseProp(propButton.propId)) {
            return;
        }

        // 暂停计时器
        this.pauseCountDown();

        switch (propButton.propGetWay) {
            case PropGetWay.WatchVideo:
                // 上报事件
                await IntegrationPlatform.instance.reportEvent(EventType.ShowAd, {
                    stage: this.getStageString,
                    new_user: UserDataManager.instance.userData.newUser,
                    ad_type: AdType.RewardedVideoAd,
                    opportunity: PropIdToAdOpportunity(propButton.propId),
                });

                // 显示视频广告
                this.countWatchAdCount();
                await IntegrationPlatform.instance.showVideoAd(async function (isEnded: boolean) {
                    GameAudioManager.instance.resumeMusic();
                    if (isEnded) {
                        await this.doUseProp(propButton);

                        propButton.updateUseCount();
                        propButton.updateFlag();

                        this.countUsePropCount(propButton.propName);
                    }

                    this.resumeCountDown();

                }.bind(this));
                break

            case PropGetWay.ShareGroup:
                break

            case PropGetWay.Free:
                await this.doUseProp(propButton);

                propButton.updateUseCount();
                propButton.updateFlag();

                this.countUsePropCount(propButton.propName);
                this.resumeCountDown();
                break
        }
    }

    /**
     * 准备使用道具
     * @param propId 道具ID
     * @protected
     */
    protected abstract prepareUseProp(propId: PropId): Promise<boolean>;

    /**
     * 使用道具
     * @param propButton 道具按钮
     * @protected
     */
    protected abstract doUseProp(propButton: PropButton): Promise<boolean>;

    /**
     * 查询游戏信息
     * @protected
     */
    protected async queryGameInfo() {
        const sceneName = this.gameName;

        await GameItemManager.instance.loadGames();

        const gameItem = GameItemManager.instance.getGameBySceneName(sceneName);
        if (gameItem == null) {
            error('错误的游戏场景：', sceneName);
            return false;
        }

        this._gameItem = gameItem;

        const levelId = UserDataManager.instance.getGameLevel(gameItem.id);
        const nextLevelId = levelId + 1;

        log(`当前小游戏【${gameItem.name}】 当前关卡：${nextLevelId}-${this.sublevel}`)
    }
}
