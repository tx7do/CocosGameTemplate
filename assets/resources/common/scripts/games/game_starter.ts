import {error, Node} from "cc";

import GameItemManager from "db://assets/resources/common/scripts/configs/game_list";

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {LoadingOverlay} from "db://assets/resources/common/scripts/widgets/loading_overlay";

const GAME_SCENE_NAME: string = 'scenes/game';

// 小游戏启动器
export default class GameStarter {
    /**
     * 启动游戏
     * @param bundleName 资源包名
     */
    static async startGameWithSceneName(bundleName: string = 'resources'): Promise<boolean> {
        const sceneName: string = GAME_SCENE_NAME;

        await GameItemManager.instance.loadGames();

        const gameItem = GameItemManager.instance.getGameBySceneName(bundleName);
        if (gameItem == null) {
            error('错误的游戏场景：', bundleName);
            return false;
        }

        // 启动场景
        GameSceneManager.instance.startScene(sceneName, bundleName);

        return true;
    }

    /**
     * 启动游戏（带代码搭建的加载覆盖层）
     * @param bundleName 资源包名
     * @param parent     覆盖层挂载的父节点（通常是当前场景 Canvas）
     */
    static async startGameWithLoading(bundleName: string = 'resources', parent: Node) {
        await GameItemManager.instance.loadGames();

        const gameItem = GameItemManager.instance.getGameBySceneName(bundleName);
        if (gameItem == null) {
            error('错误的游戏场景：', bundleName);
            return;
        }

        LoadingOverlay.show(parent, GAME_SCENE_NAME, bundleName);
    }
}
