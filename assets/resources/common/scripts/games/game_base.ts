import {Component, director, Label, Node, _decorator} from 'cc';

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {SettingsPanel} from "db://assets/resources/common/scripts/widgets/settings_panel";
import {localization} from "db://assets/resources/libs/utils/localization";

const {ccclass, property} = _decorator;

/**
 * 游戏基座（P4）：游戏根脚本继承它，获得暂停/继续、结算面板、返回大厅。
 *
 * 暂停实现是**调度器 target 级**（scheduler.pauseTarget）而非 director.pause：
 * 玩法逻辑冻结，但渲染与 UI 触摸事件照常，暂停面板上的按钮可以正常点。
 *
 * 用法：
 *   export class MyGame extends GameBase { ... }
 *   this.pause();  this.resume();  this.showResult(true, {onRestart: ...});
 */
@ccclass('game_base')
export class GameBase extends Component {
    /** 玩法逻辑根节点（暂停时冻结其所有组件的调度器）；不设则用本节点 */
    @property(Node)
    gameplayRoot: Node = null;

    private _paused = false;
    private _overlay: Node = null;
    private _frozenTargets: any[] = [];

    /** 玩法是否处于暂停 */
    public get paused() {
        return this._paused;
    }

    protected onLoad() {
        // Android 物理返回键：游戏内返回键 = 暂停/继续切换（微信端不支持拦截，空实现）
        IntegrationPlatform.instance.onBackPress(() => this.onBackKey());
    }

    protected onDestroy() {
        IntegrationPlatform.instance.onBackPress(null);
        if (this._paused) {
            this._paused = false;
            const scheduler = director.getScheduler();
            for (const comp of this._frozenTargets) {
                if (comp && comp.isValid) {
                    scheduler.resumeTarget(comp);
                }
            }
            this._frozenTargets = [];
            GameAudioManager.instance.resume();
        }
        this._closeOverlay();
    }

    private onBackKey() {
        if (this._paused) {
            this.resume();
        } else {
            this.pause();
        }
    }

    /** 暂停玩法（UI 与本基座不受影响） */
    public pause() {
        if (this._paused) {
            return;
        }
        this._paused = true;

        const scheduler = director.getScheduler();
        const root = this.gameplayRoot || this.node;
        this._frozenTargets = [];
        for (const comp of root.getComponentsInChildren(Component)) {
            if (comp === this) {
                continue;
            }
            scheduler.pauseTarget(comp as any);
            this._frozenTargets.push(comp);
        }

        GameAudioManager.instance.pause();
        this.onPause();
        const t = (k: string) => localization.t(k);
        this._showOverlay(t('game.paused'), [
            [t('game.resume'), () => this.resume()],
            [t('settings.title'), () => SettingsPanel.show(this.node)],
            [t('game.share'), () => IntegrationPlatform.instance.share({title: localization.t('share.title')})],
            [t('game.back'), () => this.backToLobby()],
        ]);
    }

    /** 继续玩法 */
    public resume() {
        if (!this._paused) {
            return;
        }
        this._paused = false;
        this._closeOverlay();

        const scheduler = director.getScheduler();
        for (const comp of this._frozenTargets) {
            if (comp && comp.isValid) {
                scheduler.resumeTarget(comp);
            }
        }
        this._frozenTargets = [];

        GameAudioManager.instance.resume();
        this.onResume();
    }

    /**
     * 结算面板（胜利 / 失败）。
     * @param win 是否胜利
     * @param opts onRestart：点「再来一局」的回调（默认重载当前场景）；onBack：点「返回大厅」前回调
     */
    public showResult(win: boolean, opts: {onRestart?: () => void; onBack?: () => void} = {}) {
        const t = (k: string) => localization.t(k);
        const actions: Array<[string, () => void]> = [
            [t('game.restart'), () => {
                this._closeOverlay();
                if (opts.onRestart) {
                    opts.onRestart();
                } else if (this.node && this.node.isValid) {
                    setTimeout(() => director.loadScene(director.getScene().name), 0);
                }
            }],
            [t('game.back'), () => {
                this._closeOverlay();
                if (opts.onBack) {
                    opts.onBack();
                } else {
                    this.backToLobby();
                }
            }],
        ];
        this._showOverlay(win ? t('game.win') : t('game.lose'), actions);
    }

    /** 返回大厅（走场景栈） */
    public backToLobby() {
        GameSceneManager.instance.backScene();
    }

    /** 暂停时回调（子类重写：停掉自己的计时器/动画等） */
    protected onPause() {
    }

    /** 继续时回调 */
    protected onResume() {
    }

    // ---------- 代码搭 UI 的小工具 ----------

    private _showOverlay(title: string, actions: Array<[string, () => void]>) {
        this._closeOverlay();
        this._overlay = new Node('game_overlay');
        this.node.addChild(this._overlay);

        this._makeLabel(this._overlay, title, 60, 120);
        let y = -60;
        for (const [text, handler] of actions) {
            this._makeLabel(this._overlay, text, 40, y, handler);
            y -= 90;
        }
    }

    private _closeOverlay() {
        if (this._overlay && this._overlay.isValid) {
            this._overlay.destroy();
        }
        this._overlay = null;
    }

    private _makeLabel(parent: Node, text: string, fontSize: number, y: number, onClick?: () => void) {
        const node = new Node('label');
        node.addComponent(Label);
        const label = node.getComponent(Label)!;
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.3);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        node.setPosition(0, y, 0);
        parent.addChild(node);
        if (onClick) {
            node.on(Node.EventType.TOUCH_END, onClick, this);
        }
        return label;
    }
}
