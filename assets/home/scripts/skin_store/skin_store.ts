import {_decorator, Component} from 'cc';

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";

import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {SceneName} from "db://assets/resources/common/scripts/configs/scene_list";

import {GameScoreInfo} from "db://assets/home/scripts/game_score_info";
import {SkinList} from "db://assets/home/scripts/skin_store/skin_list";

const {ccclass, property} = _decorator;

@ccclass('skin_store')
export class SkinStoreScene extends Component {
    @property(GameScoreInfo)
    labelMyScore: GameScoreInfo = null;

    @property(SkinList)
    private skinList: SkinList;

    async start() {
        this.node.on('skin-buy-success', this.onSkinBuySuccess.bind(this));

        await GameAudioManager.instance.playMusic(AudioName.RestBGM);
    }

    async handleReturn() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
        GameSceneManager.instance.startScene(SceneName.Main, 'home');
    }

    async handleAddScore() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
    }

    protected onSkinBuySuccess() {
        this.labelMyScore.updateMyScore();
    }
}
