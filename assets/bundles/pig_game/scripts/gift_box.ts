import {_decorator, Component, sp} from 'cc';

const {ccclass, property} = _decorator;

enum AnimationType {
    Animation = 'animation',
    Animation2 = 'animation2',
}

@ccclass('gift_box')
export class GiftBox extends Component {
    @property(sp.Skeleton)
    spine: sp.Skeleton = null;

    protected start() {
        this.spine.setCompleteListener(this.onAnimationComplete.bind(this));
    }

    protected handleClickGiftBox() {
        console.log('handleClickGiftBox');
    }

    protected onAnimationComplete(trackEntry: sp.spine.TrackEntry) {
        if (trackEntry.animation.name === AnimationType.Animation) {
            this.spine.setAnimation(0, AnimationType.Animation2, false);
        } else if (trackEntry.animation.name === AnimationType.Animation2) {
            this.spine.setAnimation(0, AnimationType.Animation, false);
        }
    }
}
