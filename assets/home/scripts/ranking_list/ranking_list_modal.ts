import {_decorator, Component, log} from 'cc';

import {RankingList} from "db://assets/home/scripts/ranking_list/ranking_list";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass, property} = _decorator;

@ccclass('ranking_list_modal')
export class RankingListModal extends Component {
    @property(RankingList)
    private rankingList: RankingList;

    onLoad() {
        this.node.on('animate-done', function () {
            log('animate-done');
            // this.rankingList.showList()
            // this.rankingList.scrollToTop()
        }.bind(this))
    }

    async handleReturn() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
        this.node.destroy()
    }
}
