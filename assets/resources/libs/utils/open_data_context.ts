import {Color, ImageAsset, Sprite, SpriteFrame, Texture2D} from "cc";

import GameUtils from "db://assets/resources/libs/utils/utils";

/**
 * 微信开放数据域主域封装（好友排行榜等）。
 * 仅微信小游戏可用；其它环境全部空实现/不可用。
 *
 * 架构（微信限制：好友数据只能在独立子域访问）：
 *   主域 postMessage → 子域（open-data-context/）拉 getFriendCloudStorage → 绘制 sharedCanvas
 *   主域 attachToSprite 把 sharedCanvas 定时刷进 Sprite 显示
 *
 * 构建面板（微信）需填「开放数据域代码目录」= open-data-context（见 docs/OPEN_DATA.md）。
 */
const wxAny = () => (globalThis as any).wx;

export class OpenDataContext {
    /** 当前平台是否支持开放数据域 */
    public static available(): boolean {
        try {
            const ctx = wxAny()?.getOpenDataContext?.();
            return !!GameUtils.isWxGame() && !!ctx;
        } catch (e) {
            return false;
        }
    }

    /** 向子域发消息（不可用环境为空操作） */
    public static post(msg: object) {
        if (!this.available()) {
            return;
        }
        wxAny().getOpenDataContext().postMessage(msg);
    }

    /** 请求好友排行榜（子域负责拉数据并绘制） */
    public static postRanking(scoreKey: string, score: number) {
        this.post({action: 'ranking', scoreKey, score});
    }

    /**
     * 把子域 sharedCanvas 内容定时刷进指定 Sprite（排行榜显示组件）。
     * @returns 停止刷新的函数（不需要时调用）
     */
    public static attachToSprite(sprite: Sprite, fps = 10): () => void {
        if (!this.available()) {
            console.warn('[OpenData] 当前平台不支持开放数据域');
            return () => {};
        }
        const canvas = wxAny().getOpenDataContext().canvas;
        const texture = new Texture2D();
        const spriteFrame = new SpriteFrame();
        texture.image = new ImageAsset(canvas);
        spriteFrame.texture = texture;
        sprite.spriteFrame = spriteFrame;

        const timer = setInterval(() => {
            try {
                texture.uploadData(canvas);
            } catch (e) {
                // 子域未绘制时忽略
            }
        }, Math.max(33, Math.round(1000 / fps)));

        return () => clearInterval(timer);
    }
}
