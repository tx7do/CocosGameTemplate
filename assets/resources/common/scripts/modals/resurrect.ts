import {_decorator, Component} from 'cc';
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

const {ccclass, property} = _decorator;

@ccclass('resurrect')
export class Resurrect extends Component {
    private async handleCancel() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.destroy();
        this.node.parent.emit(GameEventType.SHOW_LEVEL_FAILED);
    }

    private async handleUseProp() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit(GameEventType.RESURRECT);
    }
}
