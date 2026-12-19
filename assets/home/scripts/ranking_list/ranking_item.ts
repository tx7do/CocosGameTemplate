import {_decorator, Label, log, math, Node, Sprite} from 'cc';
import {VirtualGridListBaseItem} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list_base_item";
import {RankingItem} from "db://assets/resources/common/scripts/configs/ranking_list";

const {ccclass, property} = _decorator;

@ccclass('ranking_item')
export class RankingItemWidget extends VirtualGridListBaseItem {
    @property({
        type: Sprite,
        tooltip: '背景图 - 橙色'
    })
    background_1: Sprite = null;
    @property({
        type: Sprite,
        tooltip: '背景图 - 桃红'
    })
    background_2: Sprite = null;
    @property({
        type: Sprite,
        tooltip: '背景图 - 蓝色'
    })
    background_3: Sprite = null;
    @property({
        type: Sprite,
        tooltip: '背景图 - 棕色'
    })
    background_4: Sprite = null;
    @property({
        type: Sprite,
        tooltip: '背景图 - 绿色'
    })
    background_5: Sprite = null;

    @property({
        type: Node,
        tooltip: '皇冠1'
    })
    crown_1: Node = null;
    @property({
        type: Node,
        tooltip: '皇冠2'
    })
    crown_2: Node = null;
    @property({
        type: Node,
        tooltip: '皇冠3'
    })
    crown_3: Node = null;
    @property({
        type: Node,
        tooltip: '其他'
    })
    crown_other: Node = null;


    @property({
        type: Label,
        tooltip: '排名'
    })
    labelRanking: Label = null;

    @property({
        type: Label,
        tooltip: '队伍名称'
    })
    labelProvince: Label = null;

    @property({
        type: Label,
        tooltip: '省份玩家数'
    })
    labelPeopleCount: Label = null;

    public setData(ranking: number, province: string, peopleCount: number) {
        this.labelRanking.string = ranking.toString()
        this.labelProvince.string = province + '队'
        this.labelPeopleCount.string = peopleCount.toString() + '人'

        this.background_1.node.active = false;
        this.background_2.node.active = false;
        this.background_3.node.active = false;
        this.background_4.node.active = false;
        this.background_5.node.active = false;

        this.labelRanking.node.active = true;
        switch (ranking) {
            case 1:
                // rankingColor = math.color(213, 144, 23);
                this.crown_1.active = true;
                this.background_1.node.active = true;
                break

            case 2:
                // rankingColor = math.color(211, 53, 111);
                this.crown_2.active = true;
                this.background_2.node.active = true;
                break

            case 3:
                // rankingColor = math.color(45, 124, 183);
                this.crown_3.active = true;
                this.background_3.node.active = true;
                break

            default:
                // rankingColor = math.color(255, 255, 255);
                this.crown_1.active = false;
                this.crown_2.active = false;
                this.crown_3.active = false;
                this.crown_other.active = true;

                this.background_4.node.active = true;
                break
        }
    }

    start() {
    }

    onDestroy() {
        super.onDestroy();
        // this.node.targetOff();
    }

    /**
     * 点击触发选择事件
     */
    onSelect() {
        log('select _' + this.getItemIndex);
        this.updateSelectionStatus();
    }

    onUnselect() {
        log('unselect _' + this.getItemIndex);
        this.updateSelectionStatus();
    }

    dataChanged() {
        super.dataChanged();

        const data: RankingItem = this.data as RankingItem;
        this.setData(data.ranking, data.province, data.peopleCount)

        this.updateSelectionStatus();
    }

    updateSelectionStatus() {
    }
}
