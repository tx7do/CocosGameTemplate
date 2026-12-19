import {_decorator, Component, Label, Node} from 'cc';
import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";

const {ccclass, property} = _decorator;

@ccclass('game_score_info')
export class GameScoreInfo extends Component {
    @property({
        type: Label,
        tooltip: '游戏积分'
    })
    labelScore: Label = null;

    @property({
        type: Node,
        tooltip: '金币'
    })
    icon: Node = null;

    @property({
        tooltip: '是否更新为我自己的游戏积分'
    })
    enableUpdateMyScore: boolean = true;

    /**
     * 修改积分数
     * @param score
     */
    public set gameScore(score: number) {
        this.labelScore.string = 'X' + score.toString();
        this.updateIconPosition();
    }

    /**
     * 更新成为我自己的积分
     */
    public updateMyScore() {
        this.gameScore = UserDataManager.instance.gold;
    }

    /**
     * 更新金币图标的坐标
     * @protected
     */
    protected updateIconPosition() {
        this.icon.setPosition(this.labelScore.node.position.x - 40, this.icon.position.y);
        // console.log('updateIconPosition', this.labelScore.string, this.labelScore.node.position, this.icon.position);
    }

    protected start() {
        if (this.enableUpdateMyScore) {
            this.updateMyScore();
        }
    }
}
