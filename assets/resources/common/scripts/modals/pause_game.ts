import {_decorator, Component} from 'cc';

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {GameEventType} from "db://assets/resources/common/scripts/games/interface";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass} = _decorator;

@ccclass('pause_game')
export class PauseGame extends Component {
    private _needBattleBGM: boolean = true;

    protected async start() {
        await GameAudioManager.instance.playMusic(AudioName.RestBGM);
    }

    protected async onDestroy() {
        if (this._needBattleBGM) {
            await GameAudioManager.instance.playMusic(AudioName.BattleBGM);
        }
    }

    protected async handleGotoHome() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this._needBattleBGM = false;

        this.node.parent.emit(GameEventType.GOTO_HOME);
    }

    protected async handleReturnGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.RETURN_GAME);
    }

    protected async handleSkipCurrentLevel() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.SKIP_LEVEL);
    }

    protected async handleShare() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.SHARE_GROUP);
    }

    protected async handleMoreGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.SHOW_GAME_LIST);
    }
}
