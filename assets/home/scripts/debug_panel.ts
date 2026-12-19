import {_decorator, Component, EditBox, Node} from 'cc';

import GameStarter from "db://assets/resources/common/scripts/games/game_starter";
import {GameScene} from "db://assets/resources/common/scripts/configs/scene_list";
import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";

const {ccclass, property} = _decorator;

@ccclass('debug_panel')
export class DebugPanel extends Component {
    @property(EditBox)
    editLevel: EditBox = null;

    async handleButtonEnterSampleGame() {
        if (this.editLevel.string.length === 0) {
            return
        }

        const levelId = Number(this.editLevel.string);
        UserDataManager.instance.setGameLevel(1001, levelId - 1);

        await GameStarter.startGameWithLoading(GameScene.SampleGame, this.node.parent);
    }
}
