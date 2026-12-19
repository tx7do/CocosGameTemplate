import {_decorator, error, Label, log, Node, Sprite, SpriteFrame} from 'cc';

import {VirtualGridListBaseItem} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list_base_item";
import {LocationItem} from "db://assets/resources/common/scripts/configs/location_list";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

const {ccclass, property} = _decorator;

@ccclass('location_item')
export class location_item extends VirtualGridListBaseItem {
    @property({
        type: Label,
        tooltip: '队伍名称'
    })
    labelProvince: Label = null;

    @property({
        type: Label,
        tooltip: '排名'
    })
    labelRanking: Label = null;

    @property({
        type: Label,
        tooltip: '省份玩家数'
    })
    labelPeopleCount: Label = null;

    @property({
        type: Sprite,
        tooltip: '舞台背景图'
    })
    stage_board: Sprite = null;

    @property({
        type: Sprite,
        tooltip: '排名背景图'
    })
    ranking_board: Sprite = null;

    @property({
        type: Node,
        tooltip: '舞台'
    })
    stage: Node = null;

    start() {

    }

    public async setData(ranking: number, province: string, peopleCount: number) {
        this.labelProvince.string = province + '队'
        this.labelRanking.string = '第' + ranking.toString() + '名'
        this.labelPeopleCount.string = peopleCount.toString()

        await this.loadStageImage(ranking);
        await this.loadRankingImage(ranking);
    }

    protected async loadStageImage(ranking: number, bundleName: string = 'home') {
        ranking = ranking > 4 ? 5 : ranking;
        let [texture, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "textures/location_list/stage_board_" + ranking.toString() + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load stage background image failed, err:' + err);
        } else {
            this.stage_board.spriteFrame = texture;
        }
    }

    protected async loadRankingImage(ranking: number, bundleName: string = 'home') {
        ranking = ranking > 4 ? 5 : ranking;
        let [texture, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "textures/location_list/ranking_board_" + ranking.toString() + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load ranking background image failed, err:' + err);
        } else {
            this.ranking_board.spriteFrame = texture;
        }
    }

    onDestroy() {
        super.onDestroy();
        // this.node.targetOff();
    }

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

        const data = this.data as LocationItem;
        this.setData(data.ranking, data.province, data.peopleCount)

        this.updateSelectionStatus();
    }

    updateSelectionStatus() {
    }
}
