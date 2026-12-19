import {_decorator, Component, EventTouch, tween} from 'cc';
import {PropButton} from "db://assets/resources/common/scripts/props/prop_button";
import {PropButtonCount, PropConfigArray} from "db://assets/resources/common/scripts/configs/prop_list";
import {PropTips} from "db://assets/resources/common/scripts/props/prop_tips";

const {ccclass, property} = _decorator;

@ccclass('prop_panel')
export class PropPanel extends Component {
    @property(PropButton)
    propButtons: Array<PropButton> = new Array<PropButton>(PropButtonCount);

    @property(PropTips)
    tips: PropTips = null;

    /**
     * 设置道具信息
     * @param propConfigs 道具信息
     */
    public async setProps(propConfigs: PropConfigArray): Promise<boolean> {
        if (propConfigs.length !== PropButtonCount) {
            return false;
        }

        for (let i: number = 0; i < propConfigs.length; i++) {
            const cfg = propConfigs[i];
            await this.propButtons[i].setProp(cfg);
        }

        return true;
    }

    /**
     * 显示道具提示信息
     * @param showTime 显示的时间，单位：秒。
     */
    public showTips(showTime: number = 2) {
        tween(this.node)
            .call(function () {
                this.tips.show();
            }.bind(this))
            .delay(showTime)
            .call(function () {
                this.hideTips();
            }.bind(this))
            .start();
    }

    /**
     * 隐藏提示信息
     */
    public hideTips() {
        this.tips.hide();
    }
}
