import {_decorator, Label, Node} from 'cc';

import {GameBase} from "db://assets/resources/common/scripts/games/game_base";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {GameScope} from "db://assets/resources/libs/utils/game_scope";
import {LevelFlow} from "db://assets/resources/libs/utils/level_flow";
import {LevelSelectPanel} from "db://assets/resources/common/scripts/widgets/level_select_panel";
import UserDataManager from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {localization} from "db://assets/resources/libs/utils/localization";
import {GuideRunner} from "db://assets/resources/libs/utils/guide_runner";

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
    private _flow: LevelFlow = LevelFlow.instance;
    private _pauseBtn: Node = null;

    protected start() {
        this._flow.begin({gameId: 1001, totalLevels: 5});
        this._refresh();
        this.addBtn.on(Node.EventType.TOUCH_END, this._onAdd, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this._onBack, this);
        this._makePauseButton();
        this._makeLevelLabels();
        this._beginGuideIfNeeded();
    }

    /** 新手引导演示：首次进入时三步走（加分 → 说明 → 暂停），完成后不再弹 */
    private _beginGuideIfNeeded() {
        if (GuideRunner.instance.done('sample_guide')) {
            return;
        }
        GuideRunner.instance.begin(this.node, {key: 'sample_guide', steps: [
            {text: localization.t('guide.s1'), trigger: {tap: this.addBtn}},
            {text: localization.t('guide.s2')},
            {text: localization.t('guide.s3'), trigger: {tap: this._pauseBtn}},
        ]});
    }

    /** 关卡显示 + 选关入口（演示 LevelFlow / LevelSelectPanel） */
    private _makeLevelLabels() {
        const levelLabel = new Node('level_label');
        const levelComp = levelLabel.addComponent(Label);
        levelComp.string = this._levelText();
        levelComp.fontSize = 28;
        levelComp.lineHeight = 34;
        levelLabel.setPosition(-240, 480, 0);
        this.node.addChild(levelLabel);
        this._levelLabel = levelComp;

        const selectBtn = new Node('select_btn');
        const selectLabel = selectBtn.addComponent(Label);
        selectLabel.string = localization.t('level.select');
        selectLabel.fontSize = 28;
        selectLabel.lineHeight = 34;
        selectBtn.setPosition(-240, 430, 0);
        this.node.addChild(selectBtn);
        selectBtn.on(Node.EventType.TOUCH_END, () => {
            LevelSelectPanel.show(this.node, {
                total: this._flow.total,
                unlocked: this._flow.unlocked(),
                onPick: (index: number) => {
                    this._flow.goto(index);
                    this._score = 0;
                    this._refresh();
                    this._updateLevel();
                },
            });
        }, this);
    }

    private _levelText(): string {
        return localization.t('sample.level', {n: this._flow.current + 1});
    }

    private _updateLevel() {
        if (this._levelLabel && this._levelLabel.node && this._levelLabel.node.isValid) {
            this._levelLabel.string = this._levelText();
        }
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
        this._pauseBtn = node;
    }

    protected onDestroy() {
        super.onDestroy();
        GuideRunner.instance.close();
        this.addBtn?.off(Node.EventType.TOUCH_END, this._onAdd, this);
        this.backBtn?.off(Node.EventType.TOUCH_END, this._onBack, this);
    }

    private async _onAdd() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this._score++;
        UserDataManager.instance.increaseGold = 1; // 写进用户存档

        // 关卡目标演示：达到目标分 = 通关 → 解锁下一关
        const target = (this._flow.current + 1) * 10;
        if (this._score >= target) {
            this._flow.complete();
            this.showResult(true, {
                onRestart: () => {
                    this._flow.next();
                    this._score = 0;
                    this._refresh();
                    this._updateLevel();
                },
            });
            return;
        }
        this._refresh();
    }

    private async _onBack() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        GameSceneManager.instance.backScene();
    }

    private _refresh() {
        this.scoreLabel.string = localization.t('sample.score', {n: this._score});
    }

    private _levelLabel: Label = null;
}
