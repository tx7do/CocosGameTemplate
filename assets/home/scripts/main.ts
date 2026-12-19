import {_decorator, Color, Component, Label, Node, UITransform} from 'cc';

import GameStarter from "db://assets/resources/common/scripts/games/game_starter";
import GameItemManager, {GameItem} from "db://assets/resources/common/scripts/configs/game_list";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import SystemSetting from "db://assets/resources/common/scripts/configs/system_configs";
import UserDataManager from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {SceneName} from "db://assets/resources/common/scripts/configs/scene_list";
import {localization} from "db://assets/resources/libs/utils/localization";
import {SettingsPanel} from "db://assets/resources/common/scripts/widgets/settings_panel";

const {ccclass} = _decorator;

const COLOR_TEXT = new Color(235, 235, 235, 255);
const COLOR_DIM = new Color(160, 160, 160, 255);
const COLOR_ACCENT = new Color(120, 200, 110, 255);

/**
 * 大厅（模板版，UI 全部代码搭建，无 prefab 依赖）：
 * 标题 + 游戏列表（game_list.json 驱动）+ 音乐/音效开关 + 版本号。
 * 想换自己的大厅 UI 时，直接改 _buildUI（或换成 prefab 体系）。
 */
@ccclass('main')
export class MainScene extends Component {
    private _musicLabel: Label = null;
    private _effectLabel: Label = null;

    async start() {
        GameSceneManager.instance.init(SceneName.Main);

        // 加载数据
        SystemSetting.instance.loadConfig();
        UserDataManager.instance.loadUserData();
        await localization.init();

        // 大厅 BGM
        await GameAudioManager.instance.playMusic(AudioName.MainBGM);

        // 搭建 UI
        this._buildUI();
    }

    // ---------- UI 搭建 ----------

    private _buildUI() {
        this._makeLabel(localization.t('lobby.title'), 56, COLOR_TEXT, 480);
        // 存档消费方：展示金币（sample_game 加分写进存档，回大厅可见变化）
        this._makeLabel(localization.t('lobby.gold', {n: UserDataManager.instance.gold}), 30, COLOR_DIM, 380);

        this._musicLabel = this._makeLabel(this._musicText(), 30, COLOR_DIM, -260);
        this._bindClick(this._musicLabel.node, this._toggleMusic);
        this._effectLabel = this._makeLabel(this._effectText(), 30, COLOR_DIM, -330);
        this._bindClick(this._effectLabel.node, this._toggleEffect);
        const settingsEntry = this._makeLabel(localization.t('lobby.settings'), 30, COLOR_DIM, -400);
        this._bindClick(settingsEntry.node, () => {
            GameAudioManager.instance.playAudio(AudioName.UiClick);
            SettingsPanel.show(this.node);
        });

        this._makeLabel(IntegrationPlatform.instance.getVersion(), 22, COLOR_DIM, -620);

        this._buildGameList();
    }

    private async _buildGameList() {
        await GameItemManager.instance.loadGames();

        let y = 140;
        for (const game of GameItemManager.instance.getGames) {
            const label = this._makeLabel(`▶ ${game.name}`, 44, COLOR_ACCENT, y);
            this._bindClick(label.node, () => this._enterGame(game));
            y -= 110;
        }
    }

    // ---------- 交互 ----------

    private async _enterGame(game: GameItem) {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await GameStarter.startGameWithLoading(game.scene, this.node);
    }

    private _toggleMusic = async () => {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        const enable = !SystemSetting.instance.options.enableMusic;
        SystemSetting.instance.enableMusic(enable);
        // 即时生效：关→停 BGM，开→恢复
        if (enable) {
            GameAudioManager.instance.resumeMusic();
        } else {
            GameAudioManager.instance.stopMusic();
        }
        this._musicLabel.string = this._musicText();
    };

    private _toggleEffect = async () => {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        SystemSetting.instance.enableEffect(!SystemSetting.instance.options.enableEffect);
        this._effectLabel.string = this._effectText();
    };

    private _musicText(): string {
        return localization.t('settings.music', {on: localization.t(SystemSetting.instance.options.enableMusic ? 'common.on' : 'common.off')});
    }

    private _effectText(): string {
        return localization.t('settings.effect', {on: localization.t(SystemSetting.instance.options.enableEffect ? 'common.on' : 'common.off')});
    }

    // ---------- 代码搭 UI 的小工具 ----------

    /**
     * 生成一个文本节点
     * @param text     文案
     * @param fontSize 字号
     * @param color    颜色
     * @param y        纵向位置（相对本节点中心）
     * @returns Label，调用方自行 _bindClick 挂交互
     */
    private _makeLabel(text: string, fontSize: number, color: Color, y: number): Label {
        const node = new Node('label');
        const ui = node.addComponent(UITransform);
        ui.setContentSize(500, Math.round(fontSize * 2));

        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.3);
        label.color = color;
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;

        node.setPosition(0, y, 0);
        this.node.addChild(node);

        return label;
    }

    private _bindClick(node: Node, handler: () => void) {
        node.on(Node.EventType.TOUCH_END, handler, this);
    }
}
