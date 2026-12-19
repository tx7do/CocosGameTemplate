import {_decorator, log, Label, Sprite, SpriteFrame, Node, error} from 'cc';

import {VirtualGridListBaseItem} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list_base_item";
import GameStarter from "db://assets/resources/common/scripts/games/game_starter";
import {GameItem} from "db://assets/resources/common/scripts/configs/game_list";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

const {ccclass, property} = _decorator;

@ccclass('game_item')
export class game_item extends VirtualGridListBaseItem {
    @property({
        type: Label,
        tooltip: '游戏名称'
    })
    labelGameName: Label = null;

    @property({
        type: Sprite,
        tooltip: '游戏图标'
    })
    icon: Sprite = null;

    @property({
        type: Node,
        tooltip: '摄像头'
    })
    camera: Node = null;

    @property({
        type: Node,
        tooltip: '红缎带'
    })
    redDamask: Node = null;

    @property({
        type: Label,
        tooltip: '红缎带文本'
    })
    labelRedDamask: Label = null;

    start() {
    }

    async setData(id: number, name: string, hot?: boolean, newest?: boolean, needWatchAd?: boolean) {
        if (hot) {
            this.redDamask.active = true;
            this.labelRedDamask.string = '热门';
        } else if (newest) {
            this.redDamask.active = true;
            this.labelRedDamask.string = '新';
        } else {
            this.redDamask.active = false;
        }

        if (this.camera) {
            this.camera.active = needWatchAd;
        }

        this.labelGameName.string = name;

        let [texture, err] = await resLoader.asyncLoad<SpriteFrame>('home', "textures/game/icons/" + id.toString() + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load game icon image failed, err:' + err);
        } else {
            // const spriteFrame = new SpriteFrame();
            // spriteFrame.texture = texture;
            this.icon.spriteFrame = texture;
        }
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

        this.handleEnterGame();
    }

    onUnselect() {
        log('unselect _' + this.getItemIndex);
        this.updateSelectionStatus();
    }

    async dataChanged() {
        super.dataChanged();

        const data = this.data as GameItem;
        await this.setData(data.id, data.name, data.hot, data.newest, false)

        this.updateSelectionStatus();
    }

    updateSelectionStatus() {
    }

    protected async handleEnterGame() {
        const data = this.data as GameItem;
        console.log('handleEnterGame', data.scene);
        await GameStarter.startGameWithLoading(data.scene, this.node.parent.parent.parent.parent.parent);
    }
}
