import {Color, Label, Node, UITransform, view} from 'cc';

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {eventBus} from "db://assets/resources/libs/utils/event_bus";

/**
 * 新手引导框架（P4 扩展）：步骤队列驱动，代码搭建，完成状态持久化。
 *
 * 每一步 = 文案 + 完成触发方式（三选一）：
 *   {tap: Node}          点击指定节点后进入下一步
 *   {event: '名字'}      EventBus 收到指定事件后进入下一步
 *   （都不填）            点击引导遮罩任意处进入下一步
 *
 * 全部步骤完成 → 写入 `guide_done_<key>` 持久化并广播 'guide:finished'，
 * 下次 begin 同名引导直接跳过（新手引导只弹一次）。
 *
 * 高亮挖孔属于玩法定制（遮罩挖洞需要 Mask/Graphics），模板不内置；
 * 需要时重写 _buildOverlay 在目标区域留出透明区即可。
 */
export interface GuideStep {
    text: string;
    trigger?: {tap?: Node; event?: string};
}

export class GuideRunner extends Singleton<GuideRunner>() {
    private _panel: Node = null;
    private _key = '';
    private _steps: GuideStep[] = [];
    private _idx = 0;
    private _cleanups: Array<() => void> = [];

    protected constructor() {
        super();
    }

    /** 该引导是否已完成（持久化） */
    public done(key: string): boolean {
        return IntegrationPlatform.instance.getStorage(`guide_done_${key}`) != null;
    }

    /**
     * 开始引导。已完成则直接跳过并返回 false；未完成返回 true 并显示第一步。
     */
    public begin(parent: Node, opts: {key: string; steps: GuideStep[]}): boolean {
        if (opts.steps.length === 0 || this.done(opts.key)) {
            return false;
        }
        this.close();
        this._key = opts.key;
        this._steps = opts.steps;
        this._idx = 0;
        this._panel = new Node('guide_panel');
        parent.addChild(this._panel);
        this._showStep();
        return true;
    }

    /** 跳过剩余步骤（等同完成） */
    public skip() {
        this.finish();
    }

    /** 完成引导：持久化 + 广播 + 收尾 */
    public finish() {
        if (!this._panel) {
            return;
        }
        IntegrationPlatform.instance.setStorage(`guide_done_${this._key}`, true);
        eventBus.emit('guide:finished', this._key);
        this.close();
    }

    /** 关闭面板并解除全部临时监听（单条清理抛错不中断其余；过期/失效节点自动跳过） */
    public close() {
        for (const fn of this._cleanups) {
            try {
                fn();
            } catch (e) {
                console.warn('[GuideRunner] 清理动作异常（多为场景已销毁的过期监听）:', e);
            }
        }
        this._cleanups = [];
        if (this._panel && this._panel.isValid) {
            this._panel.destroy();
        }
        this._panel = null;
        this._idx = 0;
        this._steps = [];
    }

    private _showStep() {
        this._cleanupStep();
        const step = this._steps[this._idx];
        this._buildOverlay(step.text);

        if (step.trigger?.event) {
            const onEvent = () => this.advance();
            eventBus.on(step.trigger.event, onEvent, this);
            this._cleanups.push(() => {
                if (!eventBus) {
                    return;
                }
                eventBus.off(step.trigger!.event!, onEvent, this);
            });
        } else if (step.trigger?.tap) {
            const node = step.trigger.tap;
            const onTap = () => this.advance();
            node.on(Node.EventType.TOUCH_END, onTap, this);
            // 场景销毁后节点失效，过期清理必须跳过（否则 off 已销毁节点会炸）
            this._cleanups.push(() => {
                if (node == null || !node.isValid) {
                    return;
                }
                node.off(Node.EventType.TOUCH_END, onTap, this);
            });
        } else {
            // 无触发：点击遮罩任意处推进
            const onTap = () => this.advance();
            this._panel.on(Node.EventType.TOUCH_END, onTap, this);
            this._cleanups.push(() => {
                const p = this._panel;
                if (p == null || !p.isValid) {
                    return;
                }
                p.off(Node.EventType.TOUCH_END, onTap, this);
            });
        }
    }

    private advance() {
        this._cleanupStep();
        this._idx++;
        if (this._idx >= this._steps.length) {
            this.finish();
        } else {
            this._showStep();
        }
    }

    private _cleanupStep() {
        for (const fn of this._cleanups) {
            fn();
        }
        this._cleanups = [];
    }

    /** 遮罩 + 底部文案条（代码搭建；面板需要全屏 UITransform——绑定了 TOUCH 事件的节点必须带 UITransform，否则指针派发器排序会崩） */
    private _buildOverlay(text: string) {
        const panel = this._panel;
        const old = panel.getChildByName('guide_tip');
        if (old && old.isValid) {
            old.destroy();
        }

        // 全屏热区：无触发步骤的「点任意处继续」靠它接收触摸
        if (!panel.getComponent(UITransform)) {
            const ui = panel.addComponent(UITransform);
            const size = view.getVisibleSize();
            ui.setContentSize(size.width, size.height);
        }

        const tip = new Node('guide_tip');
        const label = tip.addComponent(Label);
        label.string = `${text}\n${this._steps[this._idx].trigger ? '' : '（点击任意处继续）'}`;
        label.fontSize = 26;
        label.lineHeight = 34;
        label.color = new Color(255, 255, 255, 255);
        tip.setPosition(0, -420, 0);
        panel.addChild(tip);
    }
}
