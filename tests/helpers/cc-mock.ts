/**
 * 'cc' 模块的测试桩。
 * 只覆盖被测链路用到的符号；被测模块透过 db:// 别名导入本仓库源码，
 * 所以这里 mock 的是 'cc' 本身，源码保持零改动。
 * Node/Label/UITransform/Color/AudioSource 是可断言的轻量假实现（FakeNode 支持事件触发）。
 */
import {vi} from 'vitest';

export function makeStorage() {
    const store: Record<string, string> = {};
    return {
        store,
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => {
            store[k] = v;
        },
        removeItem: (k: string) => {
            delete store[k];
        },
    };
}

export class FakeNode {
    static EventType = {TOUCH_END: 'touch_end', TOUCH_START: 'touch_start'};

    name: string;
    parent: FakeNode | null = null;
    children: FakeNode[] = [];
    private _comps: any[] = [];
    private _handlers: Record<string, Array<{fn: any; target?: any; tgt?: any}>> = {};
    x = 0;
    y = 0;

    constructor(name = '') {
        this.name = name;
    }

    setPosition(x: number, y: number, _z?: number) {
        this.x = x;
        this.y = y;
    }

    addComponent(cls: any) {
        const c = new cls();
        c.node = this;
        this._comps.push(c);
        return c;
    }

    getComponent(cls: any) {
        return this._comps.find((c) => c instanceof cls) || null;
    }

    addChild(n: FakeNode) {
        this.children.push(n);
        n.parent = this;
    }

    getChildByName(name: string): FakeNode | null {
        return this.children.find((c) => c.name === name) || null;
    }

    on(ev: string, fn: any, tgt?: any) {
        (this._handlers[ev] ||= []).push({fn, tgt});
    }

    off(ev: string, fn: any, tgt?: any) {
        const l = this._handlers[ev] || [];
        const i = l.findIndex((h) => h.fn === fn && h.tgt === tgt);
        if (i >= 0) {
            l.splice(i, 1);
        }
    }

    /** 测试用：手动触发某事件的所有 handler */
    trigger(ev: string, payload?: any) {
        for (const h of [...(this._handlers[ev] || [])]) {
            h.fn.call(h.tgt, payload);
        }
    }

    private _destroyed = false;

    destroy() {
        this._destroyed = true;
        if (this.parent) {
            this.parent.children = this.parent.children.filter((c) => c !== this);
            this.parent = null;
        }
    }

    get isValid() {
        return !this._destroyed;
    }
}

export class FakeLabel {
    static HorizontalAlign = {LEFT: 0, CENTER: 1, RIGHT: 2};
    static VerticalAlign = {TOP: 0, CENTER: 1, BOTTOM: 2};
    string = '';
    fontSize = 30;
    lineHeight = 30;
    color: any = null;
    horizontalAlign = 0;
    verticalAlign = 0;
}

export class FakeUITransform {
    contentSize = {width: 0, height: 0};
    setContentSize(w: number, h: number) {
        this.contentSize = {width: w, height: h};
    }
}

export class FakeColor {
    r = 255;
    g = 255;
    b = 255;
    a = 255;
    constructor(r?: number, g?: number, b?: number, a?: number) {
        if (r !== undefined) this.r = r;
        if (g !== undefined) this.g = g;
        if (b !== undefined) this.b = b;
        if (a !== undefined) this.a = a;
    }
}

export class FakeAudioSource {
    clip: any = null;
    volume = 1;
    loop = false;
    stopped = false;
    play() {
        this.stopped = false;
    }
    stop() {
        this.stopped = true;
    }
    pause() {}
    resume() {
        this.play();
    }
    playOneShot() {}
}

export function ccStub(storage = makeStorage()) {
    return {
        sys: {
            localStorage: storage,
            platform: '',
            Platform: {WECHAT_GAME: 'wechat-game', BYTEDANCE_MINI_GAME: 'bytedance-mini-game'},
        },
        game: {frameRate: 60},
        view: {getVisibleSize: () => ({width: 750, height: 1334})},
        director: {
            getScene: () => null,
            getScheduler: () => ({pauseTarget: vi.fn(), resumeTarget: vi.fn()}),
            addPersistRootNode: vi.fn(),
            on: vi.fn(),
            off: vi.fn(),
        },
        Director: {EVENT_AFTER_UPDATE: 'after_update'},
        Node: FakeNode,
        Label: FakeLabel,
        UITransform: FakeUITransform,
        Color: FakeColor,
        AudioSource: FakeAudioSource,
        resources: {},
        assetManager: {},
        js: {},
        Asset: class {},
        AssetManager: class {},
        JsonAsset: class {},
        AudioClip: class {},
        error: vi.fn(),
        log: vi.fn(),
        warn: vi.fn(),
    };
}
