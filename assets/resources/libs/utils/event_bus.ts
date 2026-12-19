import {Singleton} from "db://assets/resources/libs/utils/singleton";

type Handler = (payload?: any) => void;

/**
 * 事件总线：模块间解耦通信。
 * 用法：
 *   EventBus.instance.on('game:pause', this.onPause, this);
 *   EventBus.instance.emit('game:pause');
 *   EventBus.instance.off('game:pause', this.onPause, this);
 * 约定：事件名用 '域:事件' 形式（如 'game:pause'、'lang:changed'）。
 */
export class EventBus extends Singleton<EventBus>() {
    private _handlers: Map<string, Array<{fn: Handler; target?: any}>> = new Map();

    protected constructor() {
        super();
    }

    /** 订阅；同一 handler+target 只订阅一次 */
    public on(event: string, fn: Handler, target?: any) {
        if (!this._handlers.has(event)) {
            this._handlers.set(event, []);
        }
        const list = this._handlers.get(event)!;
        if (list.some((h) => h.fn === fn && h.target === target)) {
            return;
        }
        list.push({fn, target});
    }

    /** 订阅一次：触发后自动移除 */
    public once(event: string, fn: Handler, target?: any) {
        const wrap = (payload?: any) => {
            this.off(event, wrap, undefined);
            fn.call(target, payload);
        };
        this.on(event, wrap, undefined);
    }

    /** 取消订阅 */
    public off(event: string, fn: Handler, target?: any) {
        const list = this._handlers.get(event);
        if (!list) {
            return;
        }
        const idx = list.findIndex((h) => h.fn === fn && h.target === target);
        if (idx !== -1) {
            list.splice(idx, 1);
        }
        if (list.length === 0) {
            this._handlers.delete(event);
        }
    }

    /** 触发；handler 抛错不影响其它 handler */
    public emit(event: string, payload?: any) {
        const list = this._handlers.get(event);
        if (!list) {
            return;
        }
        for (const {fn, target} of [...list]) {
            try {
                fn.call(target, payload);
            } catch (e) {
                console.error(`[EventBus] handler error for "${event}":`, e);
            }
        }
    }

    /** 清空某个事件（或全部）的订阅 */
    public clear(event?: string) {
        if (event) {
            this._handlers.delete(event);
        } else {
            this._handlers.clear();
        }
    }
}

// 全局单例导出，方便业务侧直接 import 使用
export const eventBus = EventBus.instance;
