import {_decorator, Component, error, math, sp, UITransform} from 'cc';

import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";
import {BUNDLE_NAME} from "./consts";
import {math as ccMath} from 'cc';

const {ccclass, property} = _decorator;

/**
 * 捕食者（对齐原版 wanderLayer 游走动物：路径点循环巡逻 + 接触判定）
 *
 * 特点：
 * 1. 沿巡逻路径（格坐标点列）匀速循环，到端点反向；
 * 2. 奔跑中的小动物靠近捕食者则游戏结束（判定在棋盘每帧距离检测中）。
 */
@ccclass('predator')
export class Predator extends Component {
    @property(sp.Skeleton)
    predator: sp.Skeleton = null;

    private _selected: boolean = false; // 选中状态
    private _animalName: string;        // 动物名

    // 巡逻状态
    private _waypoints: ccMath.Vec2[] = [];     // 局部坐标路径点
    private _index: number = 0;
    private _speed: number = 400;               // 像素/秒
    private _moving: boolean = false;
    private _dirVec: ccMath.Vec2 = ccMath.v2();
    private _startPos: ccMath.Vec2 = ccMath.v2();
    private _endPos: ccMath.Vec2 = ccMath.v2();

    /**
     * 动物名
     */
    public get animalName() {
        return this._animalName;
    }

    public get selected() {
        return this._selected;
    }

    public set selected(selected: boolean) {
        if (selected) {
            this.node.emit('selected', this.node);
        }
        this._selected = selected;
    }

    /**
     * 致命判定半径（对齐原版公式 p.width/3 的捕食者侧）
     */
    public get killRadius(): number {
        const ui = this.node.getComponent(UITransform);
        return ui ? ui.width / 3 : 0;
    }

    /**
     * 激活动物
     */
    public set activePredator(active: boolean) {
        this.node.active = active;
        this.predator.node.active = active;
    }

    /**
     * 配置巡逻（管理器挂接时调用，存下路径与速度）
     */
    public setupPatrol(waypoints: ccMath.Vec2[], speed: number) {
        this._waypoints = waypoints;
        this._index = 0;
        this._speed = speed > 0 ? speed : 400;
        this._moving = false;
    }

    /**
     * 开始巡逻（使用 setupPatrol 存下的配置；无路径则原地待机）
     */
    public startPatrol() {
        this._index = 0;
        this._moving = false;
        if (this._waypoints.length > 0) {
            this.setConfig();
        }
    }

    /**
     * 开始走往当前路径点（对齐原版 setConfig/startMove）
     */
    private setConfig() {
        if (this._waypoints[this._index]) {
            this.startMove();
        }
    }

    private startMove() {
        const cur = this.node.position;
        const end = this._waypoints[this._index];
        this._startPos = ccMath.v2(cur.x, cur.y);
        this._endPos = ccMath.v2(end.x, end.y);
        this._dirVec = ccMath.v2(end.x - cur.x, end.y - cur.y);
        const mag = this._dirVec.length();
        if (mag <= 0.001) {
            this.arrive();
            return;
        }
        this._dirVec = this._dirVec.multiplyScalar(1 / mag);
        this._moving = true;
    }

    protected update(dt: number) {
        if (!this._moving) {
            return;
        }

        const step = this._speed * dt;
        const pos = this.node.position;
        const moved = ccMath.v2(pos.x - this._startPos.x, pos.y - this._startPos.y);
        const remain = this._endPos.subtract(this._startPos).length() - moved.length();

        if (remain < step) {
            // 到点（对齐原版 overPos：落在路径点上）
            this.node.setPosition(this._endPos.x, this._endPos.y, pos.z);
            this.arrive();
            return;
        }

        this.node.setPosition(pos.x + this._dirVec.x * step, pos.y + this._dirVec.y * step, pos.z);
        this.updateFaceAngle();
    }

    /**
     * 到达路径点：前进下标，走完一圈则反向循环（对齐原版 update 的循环逻辑）
     */
    private arrive() {
        this._moving = false;
        this._index++;
        if (this._index >= this._waypoints.length) {
            // 走完一圈：反向再来（对齐原版 isLoop 的 wPoints.reverse）
            this._waypoints.reverse();
            this._index = 0;
        }
        this.setConfig();
    }

    /**
     * 朝移动方向转身
     */
    private updateFaceAngle() {
        const angle = -ccMath.toDegree(this._dirVec.signAngle(ccMath.v2(0, 1)));
        this.node.angle = angle;
    }

    /**
     * 加载动物动画
     */
    public async loadSpine(animalName: string) {
        const spineName = "spines/animals/" + animalName;

        const [asset, err] = await resLoader.asyncLoad<sp.SkeletonData>(BUNDLE_NAME, spineName, sp.SkeletonData);
        if (err) {
            error('load animal spine failed, err:' + err);
            return false;
        }

        this.predator.skeletonData = asset;
        this.predator.setAnimationCacheMode(sp.AnimationCacheMode.SHARED_CACHE);
        this.predator.node.getComponent(UITransform).anchorPoint = math.v2(0.5, 0)

        this._animalName = animalName;

        return true;
    }
}
