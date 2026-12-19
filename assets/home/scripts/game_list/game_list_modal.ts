import {_decorator, Component, Node} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('game_list_modal')
export class game_list_modal extends Component {
    async start() {
        // await GameItemManager.instance.loadGames()
    }

    handleReturn() {
        this.node.destroy()
        // GameSceneManager.instance.startScene(SceneName.Main);
    }
}
