import {_decorator, Component, log, Button, Node, EventTouch} from 'cc';

import SystemSetting from "db://assets/resources/common/scripts/configs/system_configs";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";

const {ccclass, property} = _decorator;

@ccclass('game_setting')
export class GameSetting extends Component {
    // 开关当前状态（纯节点开关：root 下有 on/off 两个子节点）
    private _audioOn: boolean = true;
    private _musicOn: boolean = true;
    private _switchAudio: Node = null;
    private _switchMusic: Node = null;

    start() {
        this._audioOn = SystemSetting.instance.options.enableEffect;
        this._musicOn = SystemSetting.instance.options.enableMusic;

        this._switchAudio = this.findChildByName(this.node, 'switch_audio');
        this._switchMusic = this.findChildByName(this.node, 'switch_music');

        if (this._switchAudio) {
            this.applySwitchVisual(this._switchAudio, this._audioOn);
            this._switchAudio.on(Node.EventType.TOUCH_END, this.onToggleAudio, this);
        }
        if (this._switchMusic) {
            this.applySwitchVisual(this._switchMusic, this._musicOn);
            this._switchMusic.on(Node.EventType.TOUCH_END, this.onToggleMusic, this);
        }
        // 关闭按钮（原版为底部“确 认”，右上角关闭保留同样绑定）
        const closeBtn = this.findChildByName(this.node, 'button_close');
        if (closeBtn) {
            closeBtn.on(Button.EventType.CLICK, this.handleClose.bind(this));
        }
        // 原版底部“确 认”按钮
        const confirmBtn = this.findChildByName(this.node, 'btn_confirm');
        if (confirmBtn) {
            confirmBtn.on(Button.EventType.CLICK, this.handleClose.bind(this));
        }
    }

    private findChildByName(root: Node, name: string): Node {
        let found: Node = null;
        root.walk((n) => {
            if (!found && n.name === name) found = n;
        });
        return found;
    }

    private applySwitchVisual(root: Node, checked: boolean) {
        const on = root.getChildByName('on');
        const off = root.getChildByName('off');
        if (on) on.active = checked;
        if (off) off.active = !checked;
    }

    private onToggleAudio(event: EventTouch) {
        this._audioOn = !this._audioOn;
        if (this._switchAudio) this.applySwitchVisual(this._switchAudio, this._audioOn);
        SystemSetting.instance.enableEffect(this._audioOn);
        log(this._audioOn ? '音效打开' : '音效关闭');
    }

    private onToggleMusic(event: EventTouch) {
        this._musicOn = !this._musicOn;
        if (this._switchMusic) this.applySwitchVisual(this._switchMusic, this._musicOn);
        SystemSetting.instance.enableMusic(this._musicOn);
        log(this._musicOn ? '音乐打开' : '音乐关闭');
        this.node.parent.emit("game-setting-changed", this._musicOn, this._audioOn);
    }

    async handleClose() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick)
        this.node.destroy()
    }
}
