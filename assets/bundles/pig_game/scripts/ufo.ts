import {_decorator, Component, sp} from 'cc';
import {Animal} from "./animal";

const {ccclass, property} = _decorator;

enum AnimationType {
    Animation = 'animation',
    Animation2 = 'animation2',
}

@ccclass('ufo')
export class UFO extends Component {
    @property(sp.Skeleton)
    spine: sp.Skeleton = null;

    /**
     * 开始飞行
     */
    public startFly() {
        this.spine.setAnimation(0, AnimationType.Animation, false);
    }

    /**
     * 开始收割小动物
     */
    public startPickup() {
        this.spine.setAnimation(0, AnimationType.Animation2, false);
    }
}
