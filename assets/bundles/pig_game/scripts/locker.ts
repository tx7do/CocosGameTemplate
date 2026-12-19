import {_decorator, Component, sp} from 'cc';

const {ccclass, property} = _decorator;

enum Animate {
    Locked = 'animation',
    Unlock = 'animation2'
}

@ccclass('locker')
export class Locker extends Component {
    @property(sp.Skeleton)
    locker: sp.Skeleton = null;

    private _lockerIndex = 1;

    public get lockerIndex() {
        return this._lockerIndex;
    }

    public set lockerIndex(index: number) {
        this._lockerIndex = index;
    }

    /**
     * 设置锁的类型
     * @param index
     */
    public setLocker(index: number) {
        this.locker.setSkin(`suo${index}`);
        this.locker.setAnimation(0, Animate.Locked, true);
    }

    /**
     * 解锁
     */
    public unlock() {
        this.locker.setAnimation(0, Animate.Unlock, false);
    }

    protected start() {
        this.setLocker(1);
    }
}
