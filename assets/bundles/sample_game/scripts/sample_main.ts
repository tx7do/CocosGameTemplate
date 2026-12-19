import {_decorator, Label, Node} from 'cc';

import {GameBase} from "db://assets/resources/common/scripts/games/game_base";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import UserDataManager from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass, property} = _decorator;

/**
 * 最小示例玩法：加分（写入用户存档 gold）+ 暂停（游戏基座）+ 返回大厅。
 * 证明容器链路：大厅 → bundle → scenes/game → backScene 回大厅。
 * 整个 bundle 无图片资源：文字即按钮（TOUCH_END），不需要可整目录删除。
 */
@ccclass('sample_game_main')
export class SampleGameMain extends GameBase {
    @property(Label)
    scoreLabel: Label = null;

    @property(Node)
    addBtn: Node = null;

    @property(Node)
    backBtn: Node = null;

    private _score: number = 0;

    protected start() {
        this._refresh();
        this.addBtn.on(Node.EventType.TOUCH_END, this._onAdd, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this._onBack, this);
        this._makePauseButton();
    }

    private _makePauseButton() {
        const node = new Node('pause_btn');
        const label = node.addComponent(Label);
        label.string = localization.t('sample.pause');
        label.fontSize = 32;
        label.lineHeight = 40;
        node.setPosition(280, 480, 0);
        this.node.addChild(node);
        node.on(Node.EventType.TOUCH_END, () => {
            GameAudioManager.instance.playAudio(AudioName.UiClick);
            this.pause();
        }, this);
    }

    protected onDestroy() {
        this.addBtn?.off(Node.EventType.TOUCH_END, this._onAdd, this);
        this.backBtn?.off(Node.EventType.TOUCH_END, this._onBack, this);
    }

    private async _onAdd() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this._score++;
        UserDataManager.instance.increaseGold = 1; // 写进用户存档
        this._refresh();
    }

    private async _onBack() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        GameSceneManager.instance.backScene();
    }

    private _refresh() {
        this.scoreLabel.string = localization.t('sample.score', {n: this._score});
    }
}
