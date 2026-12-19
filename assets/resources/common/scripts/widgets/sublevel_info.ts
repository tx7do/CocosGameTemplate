import {_decorator, Component, Sprite, Label} from 'cc';

const {ccclass, property} = _decorator;

@ccclass('sublevel_info')
export class SublevelInfo extends Component {
    @property(Sprite)
    spriteGrey: Sprite = null;

    @property(Sprite)
    spriteBright: Sprite = null;

    @property(Label)
    labelNumber: Label = null;

    start() {

    }

    // 设置关卡数
    setLevelNumber(level: number) {
        this.labelNumber.string = level.toString();
    }

    // 设置通关状态
    setPassStatus(passed: boolean) {
        if (passed) {
            this.spriteGrey.node.active = false;
            this.spriteBright.node.active = true;
        } else {
            this.spriteGrey.node.active = true;
            this.spriteBright.node.active = false;
        }
    }
}
