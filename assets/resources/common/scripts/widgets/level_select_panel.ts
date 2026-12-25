import {Color, Label, Node, UITransform, view} from 'cc';

import {localization} from "db://assets/resources/libs/utils/localization";

const TEXT = new Color(235, 235, 235, 255);
const LOCKED = new Color(110, 110, 110, 255);

/**
 * 选关面板（代码搭建可复用）：网格排列 1..total 关卡按钮，
 * 已解锁可点（回调 onPick），未解锁灰色不可点。
 * 解锁进度由调用方传入（通常来自 LevelFlow.unlocked()）。
 */
export class LevelSelectPanel {
    private static _panel: Node = null;

    public static show(parent: Node, opts: {total: number; unlocked: number; gameId?: number; onPick: (index: number) => void}) {
        this.close();
        const panel = new Node('level_select_panel');
        // 绑定 TOUCH 事件的节点必须有 UITransform（否则指针派发器排序崩溃）
        const panelUi = panel.addComponent(UITransform);
        const size = view.getVisibleSize();
        panelUi.setContentSize(size.width, size.height);
        parent.addChild(panel);
        this._panel = panel;

        const title = new Node('title');
        const titleLabel = title.addComponent(Label);
        titleLabel.string = localization.t('level.select');
        titleLabel.fontSize = 40;
        titleLabel.lineHeight = 48;
        title.setPosition(0, 420, 0);
        panel.addChild(title);

        const perRow = 5;
        const spacingX = 120;
        const spacingY = 110;
        const startX = -((Math.min(opts.total, perRow) - 1) * spacingX) / 2;

        for (let i = 0; i < opts.total; i++) {
            const row = Math.floor(i / perRow);
            const col = i % perRow;
            const unlocked = i <= opts.unlocked;

            const node = new Node(`lv_${i}`);
            const label = node.addComponent(Label);
            label.string = unlocked ? String(i + 1) : localization.t('level.locked');
            label.fontSize = 36;
            label.lineHeight = 44;
            label.color = unlocked ? TEXT : LOCKED;
            label.horizontalAlign = Label.HorizontalAlign.CENTER;
            label.verticalAlign = Label.VerticalAlign.CENTER;

            node.setPosition(startX + col * spacingX, 280 - row * spacingY, 0);
            panel.addChild(node);

            if (unlocked) {
                node.on(Node.EventType.TOUCH_END, () => {
                    this.close();
                    opts.onPick(i);
                }, this);
            }
        }

        const closeBtn = new Node('close_btn');
        const closeLabel = closeBtn.addComponent(Label);
        closeLabel.string = localization.t('common.close');
        closeLabel.fontSize = 32;
        closeLabel.lineHeight = 40;
        closeLabel.color = TEXT;
        closeLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        closeLabel.verticalAlign = Label.VerticalAlign.CENTER;
        closeBtn.setPosition(0, -260, 0);
        panel.addChild(closeBtn);
        closeBtn.on(Node.EventType.TOUCH_END, () => {
            this.close();
        }, this);

        panel.on(Node.EventType.TOUCH_END, (e: any) => {
            if (e && e.target === panel) {
                this.close();
            }
        }, this);
    }

    public static close() {
        if (this._panel && this._panel.isValid) {
            this._panel.destroy();
        }
        this._panel = null;
    }
}
