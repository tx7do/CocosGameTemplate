import {Color, Label, Node} from 'cc';

import SystemSetting from "db://assets/resources/common/scripts/configs/system_configs";
import {CacheUtils} from "db://assets/resources/libs/utils/cache_utils";
import {localization} from "db://assets/resources/libs/utils/localization";
import {eventBus} from "db://assets/resources/libs/utils/event_bus";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const TEXT_COLOR = new Color(235, 235, 235, 255);

interface Row {
    name: string;
    text: () => string;
    onActivate: () => void;
}

/**
 * 设置面板（P4，代码搭建可复用）：音乐/音效/震动/帧率/语言/清理缓存。
 * 启动期与游戏内共用：SettingsPanel.show(任意 Canvas 节点)。
 * 多语言切换通过 lang:changed 事件自动刷新行文案。
 */
export class SettingsPanel {
    private static _panel: Node = null;
    private static _rows: Row[] = [];
    private static _status: Label = null;

    public static show(parent: Node) {
        if (this._panel && this._panel.isValid) {
            return;
        }

        const panel = new Node('settings_panel');
        parent.addChild(panel);
        this._panel = panel;
        this._status = null;

        eventBus.on('lang:changed', this._refresh, this);

        this._label(panel, localization.t('settings.title'), 44, 480, 'row_title');

        const opts = SystemSetting.instance.options;
        const onOff = (on: boolean) => localization.t(on ? 'common.on' : 'common.off');
        const langName = () => (localization.language === 'en' ? 'English' : '中文');

        this._rows = [
            {name: 'row_music', text: () => localization.t('settings.music', {on: onOff(opts.enableMusic)}), onActivate: () => {
                const next = !opts.enableMusic;
                SystemSetting.instance.enableMusic(next);
                if (next) {
                    GameAudioManager.instance.resumeMusic();
                } else {
                    GameAudioManager.instance.stopMusic();
                }
            }},
            {name: 'row_effect', text: () => localization.t('settings.effect', {on: onOff(opts.enableEffect)}), onActivate: () => SystemSetting.instance.enableEffect(!opts.enableEffect)},
            {name: 'row_vibrate', text: () => localization.t('settings.vibrate', {on: onOff(opts.enableVibrate)}), onActivate: () => SystemSetting.instance.enableVibrate(!opts.enableVibrate)},
            {name: 'row_fps', text: () => localization.t('settings.fps', {fps: String(opts.targetFrameRate)}), onActivate: () => SystemSetting.instance.setTargetFrameRate(opts.targetFrameRate === 60 ? 30 : 60)},
            {name: 'row_lang', text: () => localization.t('settings.lang', {lang: langName()}), onActivate: () => localization.setLanguage(localization.language === 'en' ? 'zh' : 'en')},
            {name: 'row_cache', text: () => localization.t('settings.cache'), onActivate: () => {
                const cleared = CacheUtils.clearGameBundles();
                this._setRow('row_status', localization.t('settings.cache.done', {n: cleared.length}));
            }},
        ];

        let y = 360;
        for (const row of this._rows) {
            this._label(panel, row.text(), 32, y, row.name, () => {
                GameAudioManager.instance.playAudio(AudioName.UiClick);
                row.onActivate();
                this._refresh();
            });
            y -= 90;
        }

        // 操作结果行（清理缓存后的反馈）
        this._label(panel, '', 24, y, 'row_status');
        this._status = null;
        const statusNode = panel.getChildByName('row_status');
        this._status = statusNode.getComponent(Label);

        y -= 90;
        this._label(panel, localization.t('common.close'), 32, y, 'row_close', () => this.close());
    }

    public static close() {
        eventBus.off('lang:changed', this._refresh, this);
        if (this._panel && this._panel.isValid) {
            this._panel.destroy();
        }
        this._panel = null;
        this._rows = [];
        this._status = null;
    }

    private static _refresh() {
        if (!this._panel || !this._panel.isValid) {
            eventBus.off('lang:changed', this._refresh, this);
            return;
        }
        this._setRow('row_title', localization.t('settings.title'));
        for (const row of this._rows) {
            this._setRow(row.name, row.text());
        }
        this._setRow('row_close', localization.t('common.close'));
    }

    private static _setRow(name: string, text: string) {
        const node = this._panel && this._panel.getChildByName(name);
        if (node && node.isValid) {
            node.getComponent(Label)!.string = text;
        }
    }

    private static _label(parent: Node, text: string, fontSize: number, y: number, name?: string, onClick?: () => void): Label {
        const node = new Node(name || 'label');
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.3);
        label.color = TEXT_COLOR;
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        node.setPosition(0, y, 0);
        parent.addChild(node);
        if (onClick) {
            node.on(Node.EventType.TOUCH_END, onClick, null);
        }
        return label;
    }
}
