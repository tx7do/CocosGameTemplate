import {_decorator, Component, error, Label, Node, Sprite, SpriteFrame} from 'cc';

import {GameScoreInfo} from "db://assets/home/scripts/game_score_info";

import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import DailyAttendanceItemManager, {RewardType} from "db://assets/resources/common/scripts/configs/daily_attendance";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {CoinFlyer} from "db://assets/resources/libs/utils/coin_flyer";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {AdOpportunity, AdType, EventType} from "db://assets/resources/libs/platform/report_event";

const {ccclass, property} = _decorator;

@ccclass('daily_attendance')
export class DailyAttendance extends Component {
    @property(GameScoreInfo)
    labelMyScore: GameScoreInfo = null;

    @property([Node])
    signedMasks: Node[] = new Array(7);

    @property([Sprite])
    rewardSprites: Sprite[] = new Array(7);

    @property([Label])
    rewardLabels: Label[] = new Array(7);

    @property(Node)
    protected attendanceButton: Node = null;

    @property(Node)
    protected doubleScoreButton: Node = null;

    @property(CoinFlyer)
    protected coinFlyer: CoinFlyer = null;

    protected async start() {
        await this.updateItems();

        this.updateMyScore();
        this.updateButton();
        this.updateAttendanceMask();
    }

    /**
     * 更新我的分数
     */
    public updateMyScore() {
        // 预制里 labelMyScore 引用断链，从场景里兜底查找金币栏
        if (!this.labelMyScore) {
            const scene = this.node.scene;
            if (scene && scene.walk) {
                scene.walk((n) => {
                    if (this.labelMyScore) return;
                    n.getComponents(GameScoreInfo).forEach((c) => {
                        if (c.updateMyScore) this.labelMyScore = c;
                    });
                });
            }
        }
        if (this.labelMyScore) {
            this.labelMyScore.updateMyScore();
        }
    }

    /**
     * 刷新签到数据
     * @private
     */
    private async updateItems() {
        await DailyAttendanceItemManager.instance.loadConfig();
        if (DailyAttendanceItemManager.instance.items.length != 7) {
            return;
        }

        // 重置签到数据
        if (UserDataManager.instance.needResetDailyAttendance()) {
            UserDataManager.instance.resetDailyAttendance();
        }

        for (let i = 0; i < DailyAttendanceItemManager.instance.items.length; i++) {
            const item = DailyAttendanceItemManager.instance.items[i];

            this.rewardLabels[i].string = item.reward.toString();

            let sprName: string = '';
            switch (item.type) {
                case RewardType.Score:
                    sprName = 'icon_golds';
                    break
                case RewardType.Time:
                    sprName = 'icon_times';
                    break
                case RewardType.Skin:
                    sprName = '';
                    break
            }

            let [texture, err] = await resLoader.asyncLoad<SpriteFrame>('home', "textures/daily_attendance/" + sprName + '/spriteFrame', SpriteFrame);
            if (err) {
                error('load daily attendance icon image failed, err:' + err);
            } else {
                this.rewardSprites[i].spriteFrame = texture;
            }
        }
    }

    /**
     * 刷新已签到
     * @private
     */
    private updateAttendanceMask() {
        for (let i = 0; i < this.signedMasks.length; i++) {
            this.signedMasks[i].active = UserDataManager.instance.attendanceCount >= (i + 1);
        }
    }

    private updateButton() {
        const can = UserDataManager.instance.canDailyAttendanceToday();
        this.attendanceButton.active = can;
        this.doubleScoreButton.active = can;
    }

    /**
     * 关闭
     * @private
     */
    private async handleGotoHome() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
        this.node.destroy()
    }

    /**
     * 签到
     * @private
     */
    private async handleAttendance() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);

        if (!UserDataManager.instance.canDailyAttendanceToday()) {
            return;
        }

        // 签到
        if (UserDataManager.instance.dailyAttendance()) {
            const item = DailyAttendanceItemManager.instance.getItemsByDay(UserDataManager.instance.attendanceCount);
            // console.log(item, UserDataManager.instance.attendanceCount);
            if (!item) {
                error('cannot found daily attendance item');
                return;
            }

            this.updateAttendanceMask();

            switch (item.type) {
                case RewardType.Score:
                    const reward = item.reward;
                    await this.coinFlyer.playCoinFlyAnim(reward, this.attendanceButton.position, this.labelMyScore.node.position, 60, function () {
                        UserDataManager.instance.increaseGold = reward;
                        this.labelMyScore.updateMyScore();
                        this.node.destroy();
                    }.bind(this));
                    break;
                case RewardType.Time:
                    break;
                case RewardType.Skin:
                    break;
            }
        }
    }

    /**
     * 双倍领取
     * @private
     */
    private async handleDoubleScore() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)

        if (!UserDataManager.instance.canDailyAttendanceToday()) {
            return;
        }

        await IntegrationPlatform.instance.reportEvent(EventType.ShowAd, {
            stage: '',
            new_user: UserDataManager.instance.userData.newUser,
            ad_type: AdType.RewardedVideoAd,
            opportunity: AdOpportunity.DoubleReward,
        });

        console.log('显示视频广告');
        await IntegrationPlatform.instance.showVideoAd(function (isEnded: boolean) {
            GameAudioManager.instance.resumeMusic();
            if (isEnded) {
                this.doDailyAttendance();
            }
        }.bind(this));
    }

    private async doDailyAttendance() {
        // 签到
        const did = UserDataManager.instance.dailyAttendance();
        if (!did) {
            return;
        }

        const item = DailyAttendanceItemManager.instance.getItemsByDay(UserDataManager.instance.attendanceCount);
        if (!item) {
            error('cannot found daily attendance item');
            return;
        }

        this.updateAttendanceMask();

        switch (item.type) {
            case RewardType.Score:
                const reward = (item.reward * 2);
                await this.coinFlyer.playCoinFlyAnim(reward, this.doubleScoreButton.position, this.labelMyScore.node.position, 130, function () {
                    UserDataManager.instance.increaseGold = reward;
                    this.labelMyScore.updateMyScore();
                    this.node.destroy();
                }.bind(this));
                break;

            case RewardType.Time:
                // TODO 赠送的是免费游戏时间，只有一个主游戏，没啥意义。
                this.node.destroy();
                break;

            case RewardType.Skin:
                this.node.destroy();
                break;
        }
    }
}
