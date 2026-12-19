import {_decorator, Component, Node} from 'cc';

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass, property} = _decorator;

@ccclass('favorite')
export class Favorite extends Component {
    start() {

    }

    private async handleGotoHome() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
        this.node.destroy()
    }

    private async handleFavorite() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
    }
}
