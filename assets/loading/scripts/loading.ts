import {
    _decorator,
    Component,
    Label,
    ProgressBar,
    Sprite,
    director,
    log,
    SpriteFrame,
    error,
    assetManager,
    AssetManager
} from 'cc';

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

const {ccclass, property} = _decorator;

@ccclass('loading')
export class Loading extends Component {
    @property(Sprite)
    logo: Sprite = null;

    @property(Label)
    text: Label = null;

    @property(ProgressBar)
    progressBar: ProgressBar = null;

    private _sceneName: string;
    private _bundleName: string;

    /**
     * 启动场景
     * @param sceneName 场景名
     * @param bundleName 资源包名
     */
    public startScene(sceneName: string, bundleName: string = 'resources') {
        this.node.active = true;

        this._sceneName = sceneName;
        this._bundleName = bundleName;

        if (bundleName == 'resources') {
            director.preloadScene(sceneName, this.onLoadSceneProgress.bind(this), this.onSceneLoaded.bind(this));
        } else {
            assetManager.loadBundle(bundleName, (err: Error | null, bundle: AssetManager.Bundle) => {
                if (err != null) {
                    error(sceneName + ' load bundle failed:', err);
                    return;
                }

                bundle.preloadScene(sceneName, this.onLoadSceneProgress.bind(this), this.onSceneLoaded.bind(this));
            });
        }
    }

    /**
     * 加载LOGO
     * @protected
     */
    protected async loadLogo(bundleName: string = 'loading') {
        const index = 1;

        let [spriteFrame, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "textures/logo" + index + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load logo sprite frame failed, err:' + err);
            return false;
        }

        this.logo.spriteFrame = spriteFrame;

        return true;
    }

    protected async start() {
    }

    protected async onLoad() {
        await this.loadLogo();
    }

    protected onDestroy() {
        log('加载页销毁');
    }

    protected onLoadSceneProgress(completedCount: number, totalCount: number, _: any) {
        this.progressBar.progress = completedCount / totalCount;
    }

    protected onSceneLoaded() {
        log('onSceneLoaded', this._sceneName, this._bundleName);

        // 启动场景
        GameSceneManager.instance.startScene(this._sceneName, this._bundleName,
            {
                onSceneLaunched: () => {
                    // this.node.active = false;
                    // this.node.destroy();
                }
            });
    }
}
