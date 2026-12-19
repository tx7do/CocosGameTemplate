import {Singleton} from "db://assets/resources/libs/utils/singleton";

/**
 * 退出清场作用域（对标 Unity 版 GameScope）：
 * 游戏开始时 begin(名字)，把定时器销毁/事件解绑/临时资源释放等清理动作 add 进来，
 * 退出时 end(名字) 统一按登记的**逆序**执行——防止玩法代码遗漏清理造成泄漏。
 *
 * 用法：
 *   GameScope.instance.begin('my_game');
 *   const timer = setInterval(tick, 1000);
 *   GameScope.instance.add('my_game', () => clearInterval(timer));
 *   eventBus.on('x', this.onX, this);
 *   GameScope.instance.add('my_game', () => eventBus.off('x', this.onX, this));
 *   // 退出游戏时：
 *   GameScope.instance.end('my_game');
 */
export class GameScope extends Singleton<GameScope>() {
    private _scopes: Map<string, Array<() => void>> = new Map();

    protected constructor() {
        super();
    }

    /** 开启（或重置）一个作用域；同名作用域已有未执行的清理会被先执行 */
    public begin(name: string) {
        this.end(name);
        this._scopes.set(name, []);
    }

    /** 登记清理动作，end 时逆序执行 */
    public add(name: string, cleanup: () => void) {
        if (!this._scopes.has(name)) {
            this._scopes.set(name, []);
        }
        this._scopes.get(name)!.push(cleanup);
    }

    /** 执行并关闭作用域（逆序） */
    public end(name: string) {
        const fns = this._map_get(name);
        for (let i = fns.length - 1; i >= 0; i--) {
            try {
                fns[i]();
            } catch (e) {
                console.error(`[GameScope] cleanup error in "${name}":`, e);
            }
        }
        this._scopes.delete(name);
    }

    public has(name: string): boolean {
        return this._scopes.has(name);
    }

    private _map_get(name: string): Array<() => void> {
        return this._scopes.get(name) || [];
    }
}
