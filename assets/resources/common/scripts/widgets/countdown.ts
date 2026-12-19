import {_decorator, Component, Label, sp, log} from 'cc';
import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

const {ccclass, property} = _decorator;

function getCurrentTime(): string {
    const now = new Date();
    return now.toTimeString()
}

enum BOMB_ANIMATE {
    IDLE = 'daiji', // 待机
    BURST = 'zha',  // 爆炸
}

@ccclass('countdown')
export class CountDown extends Component {
    private _countTime: number = 0;
    private _pause: boolean = false;

    start() {
        // this.startCountDown(60);
    }

    show() {
        this.node.active = true;
    }

    hide() {
        this.node.active = false;
    }

    // 设置倒计时时间
    setCountDownTime(countTime: number) {
        this._countTime = countTime;
        this.updateCountDownTime();
    }

    // 更新倒计时时间
    private updateCountDownTime() {
        this.getComponentInChildren(Label).string = String(this._countTime);
    }

    // 显示倒计时时间
    showCountDownTime(show: boolean) {
        this.getComponentInChildren(Label).node.active = show;
    }

    // 增加倒计时的时间
    public addCountDownTime(addTime: number) {
        this._countTime += addTime;
    }

    // 启动倒计时
    startCountDown(countTime: number) {
        this.playBombAnimation(BOMB_ANIMATE.IDLE, true);
        this.showCountDownTime(true);

        this.setCountDownTime(countTime);

        this._pause = false;

        // log(this.countTime, getCurrentTime())

        this.schedule(this.handleSchedule, 1, countTime - 1, 1);
    }

    // 暂停定时器
    pauseCountDown() {
        this._pause = true;
        this.unschedule(this.handleSchedule);
    }

    // 恢复定时器
    resumeCountDown() {
        if (this._pause == false) {
            return;
        }
        this._pause = false;
        this.schedule(this.handleSchedule, 1, this._countTime - 1, 1);
    }

    // 停止定时器
    stopCountDown() {
        this._pause = false;
        this.unschedule(this.handleSchedule);
    }

    // 播放炸弹的动画
    playBombAnimation(ani: string, loop: boolean) {
        const bomb = this.getComponentInChildren(sp.Skeleton)
        bomb.setAnimation(0, ani, loop)
        bomb.setCompleteListener(this.handleAnimationCompleted.bind(this))

        // log('playBombAnimation', ani, loop)
    }

    // 动画播完回调
    private handleAnimationCompleted(x: sp.spine.TrackEntry) {
        if (x.animation.name == BOMB_ANIMATE.BURST) {
            log(x.animation.name, 'Bomb Burst 炸完了！');
            this.node.parent.emit(GameEventType.GAME_TIMEOUT);
        }
    }

    private handleSchedule() {
        --this._countTime;
        if (this._countTime < 0) {
            this._countTime = 0;
        }

        // log(this.countTime, getCurrentTime());

        this.updateCountDownTime();

        if (this._countTime <= 0) {
            this.handleTimeout();
        }
    }

    // 定时器到期回调
    private handleTimeout() {
        log('handleTimeout')
        // this.playBombAnimation(BOMB_ANIMATE.BURST, false);
        this.showCountDownTime(false);

        this.node.parent.emit(GameEventType.GAME_TIMEOUT)
    }
}
