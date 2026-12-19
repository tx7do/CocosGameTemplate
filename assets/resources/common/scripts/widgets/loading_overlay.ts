import {_decorator, assetManager, Component, director, error, Label, Node, UITransform, view} from "cc";

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";

const {ccclass} = _decorator;

/**
 * 代码搭建的加载覆盖层（全屏 + 「加载中 x%」提示）。
 * 由 GameStarter 在进入游戏前挂到当前场景，走完 preloadScene 后自动销毁。
 */
@ccclass('loading_overlay')
export class LoadingOverlay extends Component {
    private _tip: Label = null;
    private _sceneName: string;
    private _bundleName: string;
    private _failTimer: number = -1;

    /**
     * 在 parent 下创建覆盖层并开始预加载场景
     * @param parent     覆盖层挂载的父节点
     * @param sceneName  目标场景名
     * @param bundleName 目标场景所在 bundle
     */
    public static show(parent: Node, sceneName: string, bundleName: string = 'resources'): LoadingOverlay {
        const node = new Node('loading_overlay');
        const ui = node.addComponent(UITransform);
        const size = view.getVisibleSize();
        ui.setContentSize(size.width, size.height);
        parent.addChild(node);

        const overlay = node.addComponent(LoadingOverlay);
        overlay._start(sceneName, bundleName);
        return overlay;
    }

    private _start(sceneName: string, bundleName: string) {
        this._sceneName = sceneName;
        this._bundleName = bundleName;

        this._buildUI();

        // 兜底：加载异常卡死时 15 秒后销毁覆盖层，避免永远停在「加载中」
        this._failTimer = setTimeout(() => {
            if (this.node == null || !this.node.isValid) {
                return;
            }
            if (this._tip != null) {
                this._tip.string = '加载失败，请重试';
            }
            this.scheduleOnce(() => this.node.destroy(), 1.5);
        }, 15 * 1000);

        if (bundleName == 'resources') {
            director.preloadScene(sceneName, this._onProgress.bind(this), this._onLoaded.bind(this));
        } else {
            assetManager.loadBundle(bundleName, (err: Error | null, bundle) => {
                if (err != null) {
                    error('load bundle failed:', err);
                    return;
                }
                bundle.preloadScene(sceneName, this._onProgress.bind(this), this._onLoaded.bind(this));
            });
        }
    }

    private _buildUI() {
        const tipNode = new Node('tip');
        const tipUi = tipNode.addComponent(UITransform);
        tipUi.setContentSize(400, 60);
        tipNode.setPosition(0, 0, 0);
        this.node.addChild(tipNode);

        this._tip = tipNode.addComponent(Label);
        this._tip.string = '加载中...';
        this._tip.fontSize = 36;
        this._tip.lineHeight = 44;
        this._tip.horizontalAlign = Label.HorizontalAlign.CENTER;
        this._tip.verticalAlign = Label.VerticalAlign.CENTER;
    }

    private _onProgress(completedCount: number, totalCount: number, _: any) {
        if (this._tip != null) {
            this._tip.string = `加载中 ${Math.round(completedCount / totalCount * 100)}%`;
        }
    }

    private _onLoaded() {
        if (this._failTimer !== -1) {
            clearTimeout(this._failTimer);
            this._failTimer = -1;
        }
        GameSceneManager.instance.startScene(this._sceneName, this._bundleName, {
            onSceneLaunched: () => {
                this.node.destroy();
            }
        });
    }

    protected onDestroy() {
        if (this._failTimer !== -1) {
            clearTimeout(this._failTimer);
            this._failTimer = -1;
        }
    }
}
