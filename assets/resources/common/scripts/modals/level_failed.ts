import {_decorator, Component, Label} from 'cc';

import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";

import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

const {ccclass, property} = _decorator;

@ccclass('level_failed')
export class LevelFailed extends Component {
    @property(Label)
    labelPlayCount: Label = null;

    @property(Label)
    labelFinishCount: Label = null;

    /**
     * 更新游戏统计次数
     */
    public updatePlayCount() {
        this.setPlayCount(UserDataManager.instance.userData.playInfo.playCount)
        this.setFinishCount(UserDataManager.instance.userData.playInfo.winCount)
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

    protected start() {
        this.updatePlayCount();
    }

    protected async handleGotoHome() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.GOTO_HOME);
    }

    protected async handleRetryThisLevel() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.RETRY_LEVEL);
    }

    protected async handleSkipCurrentLevel() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.SKIP_LEVEL);
    }

    protected async handleMoreGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.SHOW_GAME_LIST);
    }
}
