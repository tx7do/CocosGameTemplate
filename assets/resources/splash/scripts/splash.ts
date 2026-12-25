import {_decorator, Component, director, error, Label} from 'cc';

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {SceneName} from "db://assets/resources/common/scripts/configs/scene_list";

const {ccclass, property} = _decorator;

/**
 * 启动页：初始化平台 SDK → 预加载大厅 → 跳转。
 * 无 LOGO 资源依赖；进度提示是可选的 Label（场景里不挂也能跑）。
 */
@ccclass('splash')
export class SplashScene extends Component {
    @property(Label)
    tip: Label = null;

    protected async start() {
        // 初始化 SDK
        await IntegrationPlatform.instance.init();

        // 预加载大厅场景
        director.preloadScene(SceneName.Main, this._onProgress.bind(this), this._onLoaded.bind(this));
    }

    private _onProgress(completedCount: number, totalCount: number, _: any) {
        if (this.tip != null && totalCount > 0) {
            this.tip.string = `加载中 ${Math.round(completedCount / totalCount * 100)}%`;
        }
    }

    private _onLoaded(err?: Error) {
        if (err) {
            error('preload main scene failed:', err);
            if (this.tip != null) {
                this.tip.string = '加载失败';
            }
            return;
        }
        GameSceneManager.instance.startScene(SceneName.Main);
    }
}
