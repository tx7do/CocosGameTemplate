import {_decorator, Component, Label, Node, tween} from 'cc';

import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {CoinFlyer} from "db://assets/resources/libs/utils/coin_flyer";

import {GameScoreInfo} from "db://assets/home/scripts/game_score_info";
import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

const {ccclass, property} = _decorator;

@ccclass('level_finish')
export class LevelFinish extends Component {
    @property(GameScoreInfo)
    protected labelMyScore: GameScoreInfo = null;

    @property(GameScoreInfo)
    protected labelLevelReward: GameScoreInfo = null;

    @property(Label)
    protected labelPlayCount: Label = null;

    @property(Label)
    protected labelFinishCount: Label = null;

    @property(Node)
    protected doubleRewardButton: Node = null;

    @property(CoinFlyer)
    protected coinFlyer: CoinFlyer = null;

    protected _rewardScore: number = 0;

    public get reward(): number {
        return this._rewardScore;
    }

    /**
     * 更新我的积分
     */
    public updateMyScore() {
        this.setMyScore(UserDataManager.instance.gold);
    }

    /**
     * 更新游戏统计次数
     */
    public updatePlayCount() {
        this.setPlayCount(UserDataManager.instance.userData.playInfo.playCount);
        this.setFinishCount(UserDataManager.instance.userData.playInfo.winCount);
    }

    /**
     * 设置今日挑战次数
     * @param count 次数
     */
    public setPlayCount(count: number) {
        if (this.labelPlayCount) {
            this.labelPlayCount.string = count.toString();
        }
    }

    /**
     * 设置今日通关次数
     * @param count 次数
     */
    public setFinishCount(count: number) {
        if (this.labelFinishCount) {
            this.labelFinishCount.string = count.toString();
        }
    }

    /**
     * 设置通关奖励分数
     * @param score 奖励积分
     */
    public setLevelRewardScore(score: number) {
        if (this.labelLevelReward) {
            this.labelLevelReward.gameScore = score;
        }
        this._rewardScore = score;
        this.doubleRewardButton.active = score > 0;
    }

    /**
     * 设置我的分数
     * @param score
     */
    public setMyScore(score: number) {
        if (this.labelMyScore) {
            this.labelMyScore.gameScore = score;
        }
    }

    public async giveReward(reward: number, callback: Function) {
        await this.coinFlyer.playCoinFlyAnim(reward, this.labelLevelReward.node.position, this.labelMyScore.node.position, 60, function () {
            this.labelMyScore.updateMyScore();

            tween(this.node)
                .delay(0.5)
                .call(function () {
                    if (callback) {
                        callback();
                    }
                })
                .start();
        }.bind(this));
    }

    protected start() {
        this.updateMyScore();
        this.updatePlayCount();
    }

    protected async handleGotoHome() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.GOTO_HOME);
    }

    protected async handleNextLevel() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.NEXT_LEVEL);
    }

    protected async handleDoubleScore() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.DOUBLE_REWARD);
    }
}
