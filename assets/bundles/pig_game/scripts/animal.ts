import {
    _decorator,
    Component,
    Node,
    sp,
    log,
    math,
    tween,
    Tween,
    error,
    Touch,
    EventKeyboard,
    KeyCode,
    Input,
    input,
    UITransform,
    Graphics,
} from 'cc';

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

import {BUNDLE_NAME, RUN_SPEED, RUN_OUT_DISTANCE, GRID_CELL_SIZE, ANIMAL_SIZE_FACTOR} from "./consts";
import {GameAudio} from "./game_audios";
import {Cell, Dir, getDirectionByAngle, getGameOffset} from "./grid";

const {ccclass, property} = _decorator;

/**
 * 动物类型（= spines/animals/ 下的资源名，14 种可选）
 */
export enum AnimalType {
    Zhu = 'zhu',            // 粉猪
    Niu = 'niu',            // 奶牛
    Yang = 'yang',          // 绵羊
    Xiong = 'xiong',        // 熊
    Gou = 'gou',            // 狗
    Hu = 'hu',              // 老虎
    Huli = 'huli',          // 狐狸
    Tu = 'tu',              // 兔子
    Xiang = 'xiang',        // 大象
    Heizhu = 'heizhu',      // 黑猪
    Ji1 = 'ji1',            // 鸡1
    Ji2 = 'ji2',            // 鸡2
    Ya1 = 'ya1',            // 鸭1
    Ya2 = 'ya2',            // 鸭2
}

/**
 * 动物的骨骼动画名（对齐原版 y 枚举）
 */
enum AnimalAnimate {
    IDLE = 'daiji',         // 待机
    HINT = 'daiji2',        // 提示高亮
    FLY = 'fei',            // 飞
    RUN = 'pao',            // 跑
    BURNED = 'shaojiao',    // 烧焦
    FAINT = 'yun',          // 晕
}

/**
 * 撞击特效动画名
 */
enum ImpactAnimate {
    Impact = 'zhuang',      // 撞击
}

/**
 * 动物状态
 */
enum AnimalState {
    Ready = 1,      // 待命
    Run = 2,        // 奔跑
    Hit = 3,        // 击中
}

/**
 * 控制模式
 */
export enum ControlMode {
    Play,       // 游戏模式
    Editor,     // 编辑器模式
    Flip,       // 翻转模式
    FlyAway,    // 飞走模式
    Hint,       // 高亮提示模式
}

/**
 * 各动物骨架素材高度（spine 单位），用于把棋子缩放到格子大小
 */
const SKELETON_HEIGHT: Record<string, number> = {
    zhu: 131, niu: 137.86, yang: 150.63,
    xiong: 142.39, gou: 142.39, hu: 131.95, huli: 124.95,
    tu: 123.95, xiang: 131.92, heizhu: 131,
    ji1: 129.58, ji2: 115.78, ya1: 131.58, ya2: 131.58,
};

/**
 * 撤销记录（对齐原版 clickItemDataList 条目）
 */
export interface MoveRecord {
    animal: Animal;
    animalType: string;
    position: math.Vec3;    // 移动前局部坐标
    angle: number;          // 移动前朝向
    scale: number;          // 挂接时的缩放
    headCell: Cell;         // 移动前头格
}

/**
 * 跑猪棋子（网格模型，对齐原版 Level-22095_animalMix）。
 *
 * 逻辑位置恒等于所在格子的格心：点击瞬间由棋盘算好整条路径，
 * 之后沿格心匀速补间；撞动物/被挡只是撞晕回弹的表现动画，逻辑格子不变。
 */
@ccclass('animal')
export class Animal extends Component {
    @property(sp.Skeleton)
    animal: sp.Skeleton = null;

    @property(sp.Skeleton)
    impact: sp.Skeleton = null;

    @property(Graphics)
    line: Graphics = null;

    private _state: AnimalState = AnimalState.Ready;
    private _animalType: string;
    private _selected: boolean = false;
    private _locked: boolean = false;       // 被笼子锁住（不可点击）
    private _isFinish: boolean = false;     // 已逃出棋盘
    private _isAnimation: boolean = false;  // 移动/撞晕表现动画播放中

    private _cell: Cell = {col: 0, row: 0}; // 头格（=所在格）
    private _dir: Dir = Dir.Up;
    private _scale: number = 1;             // 挂接缩放（undo 恢复用）

    private _moveTween: Tween<Node> = null;

    private static _controlMode: ControlMode = ControlMode.Play;    // 控制模式
    private static _callbackControl: Function = null;               // 道具操作回调
    private static _enableMove: boolean = true;                     // 全局移动闸
    private static _spineCache: Map<string, sp.SkeletonData> = new Map<string, sp.SkeletonData>();

    /**
     * 重置静态变量
     */
    public static resetStatic() {
        Animal._callbackControl = null;
        Animal._enableMove = true;
    }

    /**
     * 解除全局移动闸（幂等）
     */
    public static unlockMove() {
        Animal._enableMove = true;
    }

    /**
     * 动物类型名（= spine 资源名）
     */
    public get animalType() {
        return this._animalType;
    }

    /**
     * 选取状态
     */
    public get selected() {
        return this._selected;
    }

    public set selected(selected: boolean) {
        this.setSelected(selected, true);
    }

    public setSelected(selected: boolean, notify: boolean) {
        this._selected = selected;
        if (selected) {
            this.startHint();
        } else {
            this.startIdle();
        }

        if (selected && notify) {
            this.node.emit('selected', this.node);
        }
    }

    /**
     * 动画名
     */
    public get animate() {
        return this.animal.animation;
    }

    /**
     * 激活动物
     */
    public set activeAnimal(active: boolean) {
        this.node.active = active;
        this.animal.node.active = active;
    }

    /**
     * 打开辅助线绘制
     */
    public set enableAuxiliaryLine(enable: boolean) {
        this.line.node.active = enable;
        this.line.enabled = enable;

        if (enable) {
            this.drawAuxiliaryLine();
        } else {
            this.line.clear();
        }
    }

    public static set controlMode(mode: ControlMode) {
        Animal._controlMode = mode;
    }

    public static get controlMode(): ControlMode {
        return Animal._controlMode;
    }

    public static set callbackControl(func: Function) {
        Animal._callbackControl = func;
    }

    /**
     * 是否允许运动（待命 + 全局闸开启 + 未锁定 + 未完成）
     */
    public get canRun() {
        return Animal._enableMove && this._state == AnimalState.Ready && !this._locked && !this._isFinish;
    }

    public get isFinish() {
        return this._isFinish;
    }

    public set isFinish(value: boolean) {
        this._isFinish = value;
    }

    public get locked() {
        return this._locked;
    }

    public set locked(value: boolean) {
        this._locked = value;
    }

    public get isAnimation() {
        return this._isAnimation;
    }

    public set isAnimation(value: boolean) {
        this._isAnimation = value;
    }

    public get cell(): Cell {
        return this._cell;
    }

    public set cell(value: Cell) {
        this._cell = value;
    }

    public get dir(): Dir {
        return this._dir;
    }

    public set dir(value: Dir) {
        this._dir = value;
    }

    public get scaleValue(): number {
        return this._scale;
    }

    public set scaleValue(value: number) {
        this._scale = value;
    }

    protected start() {
        this.initNode();
    }

    protected initNode() {
        this.animal.setCompleteListener(this.handleAnimationCompleted.bind(this));
        this.impact.setCompleteListener(this.handleAnimationCompleted.bind(this));

        this.startIdle();
    }

    protected onEnable() {
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    protected onDisable() {
        this.node.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    /**
     * 加载动物骨骼（按类型名加载 spines/animals/<type>）
     */
    public async loadSpine(animalType: string) {
        const spineName = "spines/animals/" + animalType;

        let skeletonData: sp.SkeletonData;
        if ((skeletonData = Animal._spineCache.get(spineName)) == null) {
            const [asset, err] = await resLoader.asyncLoad<sp.SkeletonData>(BUNDLE_NAME, spineName, sp.SkeletonData);
            if (err) {
                error('load animal spine failed, err:' + err);
                return false;
            }
            skeletonData = asset;
            Animal._spineCache.set(spineName, skeletonData);
        }

        this.animal.skeletonData = skeletonData;
        this.animal.setAnimationCacheMode(sp.AnimationCacheMode.SHARED_CACHE);

        // 素材以格心为中心显示（prefab 里 (0,-204) 底部对齐的偏移是给旧 408 高素材设计的，
        // 新原版骨骼仅 ~131 高，沿用会造成视觉整体下坠一个多格子）
        this.animal.node.getComponent(UITransform).anchorPoint = math.v2(0.5, 0.5);
        this.animal.node.setPosition(0, 0);
        this.impact.node.setPosition(0, 0);

        this._animalType = animalType;

        return true;
    }

    /**
     * 初始化棋子（挂接到棋盘时调用）
     * @param cell 所在格
     * @param angle 朝向角度（0 = 头朝上）
     * @param scale 缩放（0 时按骨架高度自适应格子）
     * @param cellSize 格子边长（动态网格关卡与默认值可能不同）
     */
    public setup(cell: Cell, angle: number, scale: number, cellSize: number = GRID_CELL_SIZE) {
        this._cell = {...cell};
        this._dir = getDirectionByAngle(angle);
        this.node.angle = angle;
        this._scale = scale > 0 ? scale : this.adaptiveScale(cellSize);
        this.node.setScale(this._scale, this._scale, 1);
        // 点击区域收窄为格子大小，避免透明区域误点（原版为多边形点击区）
        const ui = this.node.getComponent(UITransform);
        ui.setContentSize(cellSize, cellSize);
    }

    /**
     * 按骨架高度把棋子缩放到一格大小
     */
    public adaptiveScale(cellSize: number = GRID_CELL_SIZE): number {
        const height = SKELETON_HEIGHT[this._animalType] || 131;
        return (cellSize * ANIMAL_SIZE_FACTOR) / height;
    }

    /**
     * 开始移动（对齐原版点击流程：路径在点击瞬间完全确定）
     * @param board 所属棋盘
     * @returns 是否真正起跑
     */
    public run(board: IAnimalBoard): boolean {
        if (!this.canRun || this._isAnimation) {
            return false;
        }

        const headCell = {...this._cell};
        const path = board.getMovePath(this);

        if (path.length == 0) {
            // 路径为空：已在边缘格则直接冲出，否则原地撞晕（对齐原版点击处理）
            this.recordMove(board);
            if (board.isOnEdge(headCell.col, headCell.row)) {
                this.goOut(board);
                return true;
            }
            this.checkFaceItem(board);
            return false;
        }

        this.recordMove(board);

        // 更新占用：清旧格、写终点格（终点为边缘格则不写，对齐原版 updateItemData）
        const endCell = path[path.length - 1];
        board.updateItemData(this, headCell, endCell);

        this.playAnimalAnimate(AnimalAnimate.RUN, true);
        this._state = AnimalState.Run;
        this._isAnimation = true;
        this.playAudioStep().then();

        IntegrationPlatform.instance.vibrate(false);

        const nodes: math.Vec2[] = [board.cellToLocal(headCell.col, headCell.row),
            ...path.map(c => board.cellToLocal(c.col, c.row))];

        // 到达路径终点：边缘格冲出，否则撞晕回弹（对齐原版 move 递归终点）
        this._moveTween = this.buildMoveTween(nodes, () => {
            this._cell = endCell;
            this._moveTween = null;

            if (board.isOnEdge(endCell.col, endCell.row)) {
                this.goOut(board);
            } else {
                this.checkFaceItem(board);
            }
        });
        return true;
    }

    /**
     * 逐段匀速补间（对齐原版 move：每段时间 = 距离 / 速度）
     */
    private buildMoveTween(nodes: math.Vec2[], onDone: Function): Tween<Node> {
        let t = tween(this.node);
        for (let i = 1; i < nodes.length; i++) {
            const dur = math.Vec2.distance(nodes[i - 1], nodes[i]) / RUN_SPEED;
            t = t.to(dur, {position: math.v3(nodes[i].x, nodes[i].y, 0)});
        }
        return t.call(() => onDone()).start();
    }

    /**
     * 撞晕回弹（对齐原版 checkFaceItem：向阻挡格移动 20% → 晕 → 弹回）
     */
    public checkFaceItem(board: IAnimalBoard) {
        const head = board.cellToLocal(this._cell.col, this._cell.row);
        const next = board.nextCell(this._cell.col, this._cell.row, this._dir);

        if (!board.isBlocked(next.col, next.row)) {
            // 前方没有阻挡物（路径因出界而终止），直接回待命
            this.playAnimalAnimate(AnimalAnimate.IDLE, true);
            this._isAnimation = false;
            this._state = AnimalState.Ready;
            board.checkWin();
            return;
        }

        const target = board.cellToLocal(next.col, next.row);
        const dist = math.Vec2.distance(head, target);
        const dur = dist / RUN_SPEED;
        const offset = target.subtract(head).multiplyScalar(0.2);

        this._isAnimation = true;
        this._moveTween = tween(this.node)
            .to(dur, {position: math.v3(head.x + offset.x, head.y + offset.y, 0)})
            .call(() => {
                this.playAnimalAnimate(AnimalAnimate.FAINT, false);
                this.startImpact();
            })
            .delay(0.3)
            .call(() => {
                this.playAnimalAnimate(AnimalAnimate.RUN, true);
            })
            .to(dur, {position: math.v3(head.x, head.y, 0)})
            .call(() => {
                this.playAnimalAnimate(AnimalAnimate.IDLE, true);
                this._isAnimation = false;
                this._state = AnimalState.Ready;
                board.checkWin();
            })
            .start();
    }

    /**
     * 记录移动（供撤销）
     */
    private recordMove(board: IAnimalBoard) {
        board.pushMoveRecord({
            animal: this,
            animalType: this._animalType,
            position: math.v3(this.node.position),
            angle: this.node.angle,
            scale: this._scale,
            headCell: {...this._cell},
        });
    }

    /**
     * 冲出棋盘（对齐原版 goOut：沿方向飞出固定距离后消失）
     */
    public goOut(board: IAnimalBoard) {
        if (this._isFinish) {
            return;
        }
        this._isFinish = true;
        this._isAnimation = true;

        const offset = getGameOffset(this._dir).multiplyScalar(RUN_OUT_DISTANCE);
        const dur = RUN_OUT_DISTANCE / RUN_SPEED;

        this._moveTween = tween(this.node)
            .by(dur, {position: math.v3(offset.x, offset.y, 0)})
            .call(() => {
                this._isAnimation = false;
                this.node.active = false;
                board.onAnimalEscaped(this);
            })
            .start();
    }

    /**
     * 掉头（转向道具，对齐原版 reverseAngle：原地转向）
     */
    public flip() {
        this.rotate(this.node.angle + 180);
        this._dir = getDirectionByAngle(this.node.angle);
        if (Animal._callbackControl) {
            Animal._callbackControl();
            Animal._callbackControl = null;
        }
        Animal._controlMode = ControlMode.Play;
    }

    /**
     * 小猪飞走（飞走道具）
     */
    public flyAway() {
        this._isAnimation = true;
        this.animal.setAnimation(0, AnimalAnimate.FLY, false);
    }

    /**
     * 旋转
     */
    public rotate(angle: number) {
        this.node.setRotationFromEuler(0, 0, angle);
    }

    /**
     * 开始动画 - 空闲态
     */
    public startIdle() {
        this.playAnimalAnimate(AnimalAnimate.IDLE, true);
        this._state = AnimalState.Ready;
    }

    /**
     * 开始动画 - 高亮
     */
    public startHint() {
        this.playAnimalAnimate(AnimalAnimate.HINT, true);
    }

    /**
     * 开始动画 - 飞天
     */
    public startFly() {
        this.playAnimalAnimate(AnimalAnimate.FLY, true);
    }

    /**
     * 开始特效 - 碰撞特效
     */
    public startImpact() {
        this.impact.node.active = true;
        this.impact.setAnimation(0, ImpactAnimate.Impact, false);
        this.playAudioImpact().then();
    }

    /**
     * 开始动画 - 眩晕
     */
    public startFaint() {
        this.playAnimalAnimate(AnimalAnimate.FAINT, false);
    }

    /**
     * 开始动画 - 烧焦（火山命中，对齐原版 N.fire 表现）
     */
    public startBurned() {
        this.playAnimalAnimate(AnimalAnimate.BURNED, false);
    }

    /**
     * 播放音效 - 碰撞
     */
    protected async playAudioImpact() {
        await GameAudioManager.instance.playAudio('audios/animals/' + this.animalType + '_impact', 1, BUNDLE_NAME);
    }

    /**
     * 播放音效 - 奔跑的脚步声
     */
    protected async playAudioStep() {
        await GameAudioManager.instance.playAudio(GameAudio.AnimalStep, 1, BUNDLE_NAME);
    }

    /**
     * 播放动画
     */
    protected playAnimalAnimate(animateName: string, loop: boolean = true) {
        if (!this.animal.skeletonData) {
            return;
        }
        if (this.animal.animation == animateName) {
            return;
        }
        this.animal.setAnimation(0, animateName, loop);
    }

    /**
     * 动画播完回调
     */
    protected handleAnimationCompleted(x: sp.spine.TrackEntry) {
        switch (x.animation.name) {
            case AnimalAnimate.FAINT:
                log(x.animation.name, '晕完了！');
                this.startIdle();
                break

            case ImpactAnimate.Impact:
                this.impact.node.active = false;
                break

            case AnimalAnimate.FLY:
                if (Animal._callbackControl) {
                    // 回调契约是 Node（调用方要移除该动物）
                    Animal._callbackControl(this.node);
                    Animal._callbackControl = null;
                }
                Animal._controlMode = ControlMode.Play;
                break
        }
    }

    protected async onTouchEnd(_: Touch) {
        // 奔跑/撞晕表现动画中的棋子不可再点击（对齐原版 getClickItem 跳过 isAnimation）
        if (this._isAnimation) {
            return;
        }

        switch (Animal._controlMode) {
            case ControlMode.Editor:
                this.selected = true;
                log('选中动物', this);
                return

            // 被笼子锁住的棋子不可操作（对齐原版 getClickItem 跳过 [P]）
            case ControlMode.Flip:
            case ControlMode.FlyAway:
            case ControlMode.Hint:
            case ControlMode.Play:
                if (this._locked || this._isFinish) {
                    return;
                }
                break;
        }

        switch (Animal._controlMode) {
            case ControlMode.Flip:
                this.flip();
                Animal._controlMode = ControlMode.Play;
                return;

            case ControlMode.FlyAway:
                this.flyAway();
                return;

            case ControlMode.Hint:
            case ControlMode.Play:
                this.node.parent.emit('click_animal', this);
                return;
        }
    }

    protected onKeyDown(_: EventKeyboard) {
    }

    protected onKeyUp(event: EventKeyboard) {
        if (Animal._controlMode != ControlMode.Editor) {
            return
        }

        if (!this.selected) {
            return;
        }

        const moveStep = 2;
        switch (event.keyCode) {
            case KeyCode.KEY_R:
                this.rotate(this.node.angle + 45);
                break;
            case KeyCode.KEY_T:
                this.rotate(this.node.angle - 45);
                break;

            case KeyCode.KEY_N:
                this.enableAuxiliaryLine = true;
                break;
            case KeyCode.KEY_M:
                this.enableAuxiliaryLine = false;
                break;

            case KeyCode.DELETE:
                this.node.destroy()
                break;

            case KeyCode.ARROW_LEFT:
                this.node.setPosition(this.node.position.x - moveStep, this.node.position.y);
                break
            case KeyCode.ARROW_RIGHT:
                this.node.setPosition(this.node.position.x + moveStep, this.node.position.y);
                break
            case KeyCode.ARROW_UP:
                this.node.setPosition(this.node.position.x, this.node.position.y + moveStep);
                break
            case KeyCode.ARROW_DOWN:
                this.node.setPosition(this.node.position.x, this.node.position.y - moveStep);
                break
        }
    }

    /**
     * 绘制辅助线（编辑器调试用）
     */
    public drawAuxiliaryLine() {
        const ctx = this.line;
        ctx.clear();

        const ui = this.node.getComponent(UITransform);
        const w = ui.width / 2;
        const h = ui.height / 2;
        const lineLength = GRID_CELL_SIZE;

        ctx.strokeColor = math.color().fromHEX('#FF0000');
        ctx.moveTo(-w, lineLength);
        ctx.lineTo(-w, -lineLength);
        ctx.moveTo(w, lineLength);
        ctx.lineTo(w, -lineLength);
        ctx.moveTo(lineLength, h);
        ctx.lineTo(-lineLength, h);
        ctx.moveTo(lineLength, -h);
        ctx.lineTo(-lineLength, -h);
        ctx.stroke();
    }

    /**
     * 失败必须发到挂 BaseGame 的节点（棋盘的父节点）
     */
    protected failGame() {
        this.node.parent?.parent?.emit(GameEventType.GAME_FAILED, this.node);
    }
}

/**
 * 棋盘对棋子的能力接口（避免循环引用，由 AnimalBoard 实现）
 */
export interface IAnimalBoard {
    /** 计算移动路径（不含起点） */
    getMovePath(animal: Animal): Array<Cell>;
    /** 是否边缘格 */
    isOnEdge(col: number, row: number): boolean;
    /** 该格是否被阻挡（动物/关闭的笼门等） */
    isBlocked(col: number, row: number): boolean;
    /** 前方一格 */
    nextCell(col: number, row: number, dir: Dir): Cell;
    /** 格子边长（动态网格关卡与默认值可能不同） */
    readonly cellSize: number;
    /** 格子 -> 棋盘局部坐标 */
    cellToLocal(col: number, row: number): math.Vec2;
    /** 更新占用（清旧格写新格；终点为边缘格时不占格） */
    updateItemData(animal: Animal, from: Cell, to: Cell);
    /** 占用格子 */
    occupyCell(col: number, row: number, animal: Animal);
    /** 清除格子占用 */
    clearCell(col: number, row: number, animal: Animal);
    /** 压入撤销记录 */
    pushMoveRecord(record: MoveRecord);
    /** 动物冲出棋盘回调 */
    onAnimalEscaped(animal: Animal);
    /** 移动结束后检查胜利 */
    checkWin();
}
