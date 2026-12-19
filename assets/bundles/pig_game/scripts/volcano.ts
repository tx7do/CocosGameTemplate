import {_decorator, Component, sp, Node, tween, Tween, math, UITransform} from "cc";

const {ccclass, property} = _decorator;

/**
 * 火山（对齐原版 volcano 组件：喷发期 onfire 标志 + 判定方每帧距离检测）
 *
 * 特点：
 * 1. 按照一定的频率喷发（startingTime 延迟 → 喷发 fireTime → 静止 silentTime 循环）；
 * 2. 喷发期 isFiring = true，奔跑中的小动物靠近火焰则游戏结束（判定在棋盘每帧距离检测中）。
 */
@ccclass('volcano')
export class Volcano extends Component {
    @property(sp.Skeleton)
    fire: sp.Skeleton = null;

    @property(Node)
    fireMount: Node = null;

    @property(Node)
    silentMount: Node = null;

    private _selected: boolean = false; // 选中状态

    private _delayTime: number = 0;     // 初始延迟喷发时间
    private _fireTime: number = 5;      // 喷发时间
    private _silentTime: number = 5;    // 静止时间

    private _fireSpeed: number = 1;      // 喷发速度

    private _fireTween: Tween<Node> = null; // 喷发循环（start/activeAll/addVolcano 多路调用，重启前必须停掉旧循环）

    private _isFiring: boolean = false;  // 喷发期标志（对齐原版 node.onfire）

    public get selected() {
        return this._selected;
    }

    public set selected(selected: boolean) {
        if (selected) {
            this.node.emit('selected', this.node);
        }
        this._selected = selected;
    }

    /**
     * 喷发期标志（对齐原版 node.onfire，判定方每帧读取）
     */
    public get isFiring() {
        return this._isFiring;
    }

    /**
     * 致命判定半径（对齐原版公式 fire.width/3 的火山侧）
     */
    public get killRadius(): number {
        const ui = this.fire ? this.fire.node.getComponent(UITransform) : null;
        return ui ? ui.width / 3 : 0;
    }

    /**
     * 激活火山
     */
    public set activeVolcano(active: boolean) {
        this.node.active = active;
        this.fire.node.active = active;
    }

    /**
     * 设置喷发的频率
     */
    public set fireSpeed(speed: number) {
        if (speed < 1) {
            speed = 1;
        }
        if (speed > 3) {
            speed = 3;
        }
        this._fireSpeed = speed;
    }

    /**
     * 设置喷发的时间
     */
    public setFireTime(delayTime: number, fireTime: number, silentTime: number) {
        this._delayTime = delayTime;
        this._fireTime = fireTime;
        this._silentTime = silentTime;
    }

    public startFire() {
        if (this._fireTween != null) {
            this._fireTween.stop();
        }

        this._fireTween = tween(this.node)
            .delay(this._delayTime)
            .call(function () {
                this.changeFireAnimation(this._fireSpeed);
            }.bind(this))
            .delay(this._fireTime)
            .call(function () {
                this.stopFireAnimation();
            }.bind(this))
            .delay(this._silentTime)
            .union()
            .repeatForever()
            .start();
    }

    start() {
        this.startFire();
    }

    protected onDestroy() {
        if (this._fireTween != null) {
            this._fireTween.stop();
        }
    }

    /**
     * 开始喷发
     */
    public changeFireAnimation(speed: number) {
        this._isFiring = true;
        if (this.fire) {
            this.fire.node.active = true;
            this.fire.setAnimation(0, `animation${speed}`, true);
        }
        if (this.fireMount) {
            this.fireMount.active = true;
        }
        if (this.silentMount) {
            this.silentMount.active = false;
        }
    }

    /**
     * 停止喷发
     */
    public stopFireAnimation() {
        this._isFiring = false;
        if (this.fire) {
            this.fire.node.active = false;
        }
        if (this.fireMount) {
            this.fireMount.active = false;
        }
        if (this.silentMount) {
            this.silentMount.active = true;
        }
    }
}
