import {_decorator, Component, Node, Tween, tween, math, log} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('tick_cross')
export class TickCross extends Component {
    @property(Node)
    private tick: Node = null;

    @property(Node)
    private cross: Node = null;

    private _tweenTick: Tween<Node> = null;
    private _tweenCross: Tween<Node> = null;

    start() {
        this.hide();
    }

    hide() {
        this.tick.active = false;
        this.cross.active = false;
    }

    animate(success: boolean) {
        this.tick.active = success;
        this.cross.active = !success;

        if (success) {
            this.tick.setScale(0, 0);
        } else {
            this.cross.setScale(0, 0);
        }

        if (this._tweenTick) {
            this._tweenTick.stop();
        }
        if (this._tweenCross) {
            this._tweenCross.stop();
        }

        const tn = tween(success ? this.tick : this.cross)
            .to(0.2, {scale: math.v3(1, 1, 0)}, {easing: "backOut"}).delay(0.8);

        if (success) {
            this._tweenTick = tn;
        } else {
            this._tweenCross = tn;
        }

        return tn;
    }

    success() {
        log('success');
        return this.animate(true);
    }

    fail() {
        return this.animate(false);
    }
}
