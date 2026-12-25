import {Node, Prefab, instantiate, log, error, isValid} from 'cc';

import TweenUtils from "db://assets/resources/libs/utils/tween";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

// 模态窗口
export class Modal {
    private _node: Node = null;

    public get node() {
        return this._node;
    }

    // 打开窗口
    public async show(parent: Node, prefabPath: string, bundleName: string = 'resources', useAnimate: boolean = true, onDestroy?: Function) {
        if (this._node != null || isValid(this._node)) {
            return false;
        }

        let [prefab, err] = await resLoader.asyncLoad<Prefab>(bundleName, prefabPath, Prefab);
        if (err) {
            error('create modal failed, err:' + err);
            return false;
        }

        const newNode = instantiate(prefab);
        this._node = newNode
        parent.addChild(newNode)
        this._node.setPosition(0, 0);

        this._node.on(Node.EventType.NODE_DESTROYED, this.onDestroy.bind(this))
        if (onDestroy) {
            this._node.on(Node.EventType.NODE_DESTROYED, onDestroy)
        }

        if (useAnimate) {
            TweenUtils.showModal(this._node).call(() => {
                if (this._node && isValid(this._node)) {
                    this._node.emit('animate-done');
                }
            }).start();
        }

        return true;
    }

    // 关闭窗口
    public hide() {
        if (this._node != null && isValid(this._node)) {
            this._node.destroy();
        }
        this._node = null;
    }

    private onDestroy() {
        this._node = null;
        log('Modal.onDestroy')
    }
}
