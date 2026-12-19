import {_decorator, Component, Node, tween, math} from "cc";

const {ccclass, property} = _decorator;

@ccclass('prop_flyer')
export class PropFlyer extends Component {
    @property(Node)
    light: Node = null;

    @property(Node)
    propBoard: Node = null;

    start() {
        tween(this.light)
            .by(0.1, {angle: 10})
            .repeatForever()
            .start();
    }

    public fly(pos: math.Vec3, callback: Function) {
        tween(this.propBoard)
            .delay(1)
            .to(1, {position: pos})
            .call(() => callback())
            .start();
    }
}
