import {_decorator, Component, Label} from 'cc';

import Maths from 'db://assets/resources/libs/utils/maths';

const {ccclass, property} = _decorator;

const PROP_TIPS: string[] = [
    "试一试可快速消除哦！",
    "道具让闯关更轻松！",
    "需要帮忙吗？"
];

@ccclass('prop_tips')
export class PropTips extends Component {
    @property(Label)
    labelTips: Label = null;

    /**
     * 显示提示信息
     */
    show() {
        this.labelTips.string = Maths.getArrayRandomElement(PROP_TIPS);
        this.node.active = true;
    }

    /**
     * 隐藏提示信息
     */
    hide() {
        this.node.active = false;
    }
}
