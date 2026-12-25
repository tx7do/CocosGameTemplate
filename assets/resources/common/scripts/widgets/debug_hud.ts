import {director, Director, game, Label, Node} from 'cc';

import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {getEnv} from "db://assets/resources/common/scripts/configs/env_config";
import UserDataManager from "db://assets/resources/common/scripts/configs/user_data";
import {localization} from "db://assets/resources/libs/utils/localization";
import {assetManager} from "cc";

/**
 * 调试 HUD（对标 Unity 版 --debug-hud）：实测 FPS / 版本 / 环境 / 已加载 bundle / 金币。
 * DebugHud.toggle(canvas) 常显；真机排查时挂上即可。
 */
export class DebugHud {
    private static _node: Node = null;
    private static _label: Label = null;
    private static _frames = 0;
    private static _fps = 0;
    private static _timer: ReturnType<typeof setInterval> | -1 = -1;

    private static _onUpdate = () => {
        this._frames++;
    };

    public static toggle(parent: Node) {
        if (this._node && this._node.isValid) {
            this.hide();
        } else {
            this.show(parent);
        }
    }

    public static show(parent: Node) {
        if (this._node && this._node.isValid) {
            return;
        }
        this._node = new Node('debug_hud');
        parent.addChild(this._node);

        this._label = this._node.addComponent(Label);
        this._label.fontSize = 20;
        this._label.lineHeight = 26;

        director.on(Director.EVENT_AFTER_UPDATE, this._onUpdate);
        this._timer = setInterval(() => {
            this._fps = this._frames;
            this._frames = 0;
            this._update();
        }, 1000);
        this._update();
    }

    public static hide() {
        director.off(Director.EVENT_AFTER_UPDATE, this._onUpdate);
        if (this._timer !== -1) {
            clearInterval(this._timer);
            this._timer = -1;
        }
        if (this._node && this._node.isValid) {
            this._node.destroy();
        }
        this._node = null;
        this._label = null;
    }

    private static _update() {
        if (!this._label || !this._node || !this._node.isValid) {
            return;
        }
        const bundleCache = (assetManager as any).bundles;
        let bundles = 0;
        if (bundleCache && typeof bundleCache.forEach === 'function') {
            bundleCache.forEach(() => {
                bundles++;
            });
        } else if (bundleCache) {
            bundles = Object.keys(bundleCache).length;
        }
        this._label.string = [
            `${this._fps} FPS (目标 ${game.frameRate})`,
            `v${IntegrationPlatform.instance.getVersion()} env=${getEnv()}`,
            `bundles=${bundles}`,
            `${localization.t('lobby.gold', {n: UserDataManager.instance.gold})}`,
        ].join('\n');
    }
}
