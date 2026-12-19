import {_decorator, Component, error, Sprite, SpriteFrame, ProgressBar, director} from 'cc';

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {SceneName} from "db://assets/resources/common/scripts/configs/scene_list";

const {ccclass, property} = _decorator;

@ccclass('splash')
export class SplashScene extends Component {
    @property(Sprite)
    logo: Sprite = null;

    @property(ProgressBar)
    progressBar: ProgressBar = null;

    /**
     * 进入场景
     * @protected
     */
    protected startScene() {
        this.node.active = true;
        director.preloadScene(SceneName.Main, this.onLoadSceneProgress.bind(this), this.onSceneLoaded.bind(this));

        // GameSceneManager.instance.startScene(SceneName.Main);
    }

    protected async start() {
        // 初始化SDK
        await IntegrationPlatform.instance.init();

        // 切到主页面
        this.startScene();
    }

    protected async onLoad() {
        await this.loadLogo();
    }

    /**
     * 加载LOGO
     * @protected
     */
    protected async loadLogo(bundleName: string = 'resources') {
        const index = 1;

        let [spriteFrame, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "splash/textures/logo" + index + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load logo sprite frame failed, err:' + err);
            return false;
        }

        this.logo.spriteFrame = spriteFrame;

        return true;
    }

    protected onLoadSceneProgress(completedCount: number, totalCount: number, _: any) {
        this.progressBar.progress = completedCount / totalCount;
    }

    protected onSceneLoaded() {
        // 启动场景
        GameSceneManager.instance.startScene(SceneName.Main, 'home', {
            onSceneLaunched: () => {
                // this.node.active = false;
                // this.node.destroy();
            }
        });
    }
}
