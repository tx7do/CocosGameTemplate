import {error, instantiate, Node, Prefab} from "cc";

import GameItemManager from "db://assets/resources/common/scripts/configs/game_list";

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

import {Loading} from "db://assets/loading/scripts/loading";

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
     * 启动游戏
     * @param bundleName 资源包名
     * @param parent 父窗口
     */
    static async startGameWithLoading(bundleName: string = 'resources', parent: Node) {
        let [prefab, err] = await resLoader.asyncLoad<Prefab>('loading', "prefabs/loading", Prefab);
        if (err) {
            error('create loading failed, err:' + err);
            return null;
        }

        const newNode = instantiate(prefab);
        parent.addChild(newNode)

        const loading = newNode.getComponent(Loading)

        loading.startScene(GAME_SCENE_NAME, bundleName);
    }
}
