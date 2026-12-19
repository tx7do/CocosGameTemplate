import {
    _decorator,
    Component,
    Graphics,
    log,
    math,
    Node,
    Prefab,
    sp,
    Tween,
    UIOpacity,
    UITransform,
    instantiate,
    error,
    isValid,
} from 'cc';

import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

import {GameEventType} from "db://assets/resources/common/scripts/games/interface";

import {
    AnimalData,
    GameBoard,
    GridConfig,
    KeyCageData,
    PredatorData,
    VolcanoData
} from "./game_level";

import AnimalManager from "./animal_manager";
import VolcanoManager from "./volcano_manager";
import PredatorManager from "./predator_manager";
import CageKeyManager, {KeyCageRecord} from "./key_cage_manager";
import {Animal, ControlMode, IAnimalBoard, MoveRecord} from "./animal";
import {BUNDLE_NAME, GRID_COLS, GRID_ROWS, GRID_CELL_SIZE, GRID_ORIGIN_X, GRID_ORIGIN_Y, RUN_SPEED} from "./consts";
import {Cell, Dir, Grid, getDirectionByAngle} from "./grid";

const {ccclass, property} = _decorator;

/**
 * 跑猪棋盘（对齐原版 Level-22095_animalMix 的棋盘职责）：
 *
 * 1. 持有网格与占用表，路径/阻挡/边界全部是离散查询；
 * 2. 每帧对奔跑中的动物做圆形距离判定（火山喷发/捕食者/钥匙）；
 * 3. 持有撤销记录栈（clickItemDataList 同构）；
 * 4. 胜负判定：全部逃出 = 胜；火烧/被捕 = 败（超时由 BaseGame 处理）。
 */
@ccclass('animal_board')
export class AnimalBoard extends Component implements IAnimalBoard {
    private _animalManager: AnimalManager = null;
    private _volcanoManager: VolcanoManager = null;
    private _predatorManager: PredatorManager = null;
    private _keyCageManager: CageKeyManager = null;

    private _grid: Grid = null;
    private _cellOwner: Map<string, Animal> = new Map();    // 格子占用（"col_row" -> animal）
    private _moveRecords: Array<MoveRecord> = [];           // 撤销栈
    private _hintList: Array<Animal> = [];                  // 提示高亮中的动物
    private _over: boolean = false;                         // 本局已结束

    @property(Prefab)
    private animalPrefab: Prefab = null;

    @property(Prefab)
    private volcanoPrefab: Prefab = null;

    @property(Prefab)
    private predatorPrefab: Prefab = null;

    @property(Prefab)
    private keyPrefab: Prefab = null;

    @property(Prefab)
    private cagePrefab: Prefab = null;

    @property(Prefab)
    private lockerPrefab: Prefab = null;

    @property(Graphics)
    gridLine: Graphics = null;

    protected start() {
        this.ensureManagers();
        this.registerEvent();
    }

    /**
     * 确保管理器就绪（loadLevel 可能在 start 之前被调用）
     */
    protected ensureManagers() {
        if (this._animalManager == null) {
            this._animalManager = new AnimalManager(this.animalPrefab);
        }
        if (this._volcanoManager == null) {
            this._volcanoManager = new VolcanoManager(this.volcanoPrefab);
        }
        if (this._predatorManager == null) {
            this._predatorManager = new PredatorManager(this.predatorPrefab);
        }
    }

    public get grid() {
        return this._grid;
    }

    /**
     * 格子边长（IAnimalBoard）
     */
    public get cellSize(): number {
        return this._grid ? this._grid.cellSize : GRID_CELL_SIZE;
    }

    public get animalManager() {
        return this._animalManager;
    }

    public get keyCageManager() {
        return this._keyCageManager;
    }

    /**
     * 剩余动物数量
     */
    public get leftAnimalCount(): number {
        return this._animalManager.activeCount;
    }

    /**
     * 总计动物数量
     */
    public get totalAnimalCount(): number {
        return this._animalManager.totalCount;
    }

    /**
     * 游戏完成进度
     */
    public get progressPercentage(): number {
        return this._animalManager.progressPercentage;
    }

    /**
     * 启用背景图
     */
    public set enableBackground(enable: boolean) {
        const bg = this.node.getChildByName('background');
        if (bg) {
            bg.active = enable;
        }
    }

    /**
     * 启用格子线
     */
    public set enableGridLine(enable: boolean) {
        this.gridLine.node.active = enable;
        this.gridLine.enabled = enable;
    }

    /**
     * 随机获取动物
     */
    public randomGetAnimal(animalCount: number): Array<Animal> {
        return this._animalManager.randomGetAnimal(animalCount);
    }

    /**
     * 加载关卡
     */
    public async loadLevel(gameBoard: GameBoard, gridConfig?: GridConfig) {
        this.ensureManagers();
        this.removeAll();
        this._over = false;

        const cols = gridConfig ? gridConfig.cols : GRID_COLS;
        const rows = gridConfig ? gridConfig.rows : GRID_ROWS;
        const cellSize = gridConfig ? gridConfig.cellSize : GRID_CELL_SIZE;
        const originX = -((cols - 1) / 2) * cellSize;
        const originY = ((rows - 1) / 2) * cellSize;
        this._grid = new Grid(cols, rows, cellSize, originX, originY);
        this._cellOwner.clear();
        this._moveRecords.length = 0;
        this._hintList.length = 0;

        this._keyCageManager = new CageKeyManager(this.keyPrefab, this.cagePrefab, this.lockerPrefab);
        this._keyCageManager.onCageOpened = this.handleCageOpened.bind(this);

        // 第一遍：锁笼（动物进格前先知道笼区）
        const cageDataList = gameBoard.filter(item => item[0] == 'key_cage') as Array<KeyCageData>;
        const isCaged = (col: number, row: number): boolean => {
            for (const d of cageDataList) {
                if (col >= d[4] && col <= d[4] + d[6] - 1 && row >= d[5] && row <= d[5] + d[7] - 1) {
                    return true;
                }
            }
            return false;
        };

        // 第二遍：放置实体
        for (const item of gameBoard) {
            if (item[0] == 'volcano') {
                await this._volcanoManager.loadLevelData(this.node, item as VolcanoData, this.cellToLocal.bind(this));
            } else if (item[0] == 'predator') {
                await this._predatorManager.loadLevelData(this.node, item as PredatorData, this.cellToLocal.bind(this));
            } else if (item[0] == 'key_cage') {
                await this._keyCageManager.loadLevelData(this.node, item as KeyCageData, this.cellToLocal.bind(this), cellSize);
            } else {
                await this._animalManager.loadLevelData(this.node, item as AnimalData, this);
            }
        }

        // 第三遍：笼内动物上锁
        for (const animal of this._animalManager.actives) {
            if (isValid(animal.node) && isCaged(animal.cell.col, animal.cell.row)) {
                animal.locked = true;
            }
        }

        this._animalManager.activeAll();
        this._volcanoManager.activeAll();
        this._predatorManager.activeAll();
        this._keyCageManager.activeAll();
    }

    /**
     * 添加一只动物（编辑器/undo 重建用）
     */
    public async addAnimal(animalType: string, col: number, row: number, angle: number, scale: number = 0) {
        return await this._animalManager.addAnimal(this.node, animalType, {col, row}, angle, this, scale)
    }

    /**
     * 移除一只动物
     */
    public removeAnimal(animal: Node) {
        this._animalManager.removeAnimal(animal, this)
    }

    /**
     * 移除掉所有
     */
    public removeAll() {
        this._animalManager?.removeAll();
        this._volcanoManager?.removeAll();
        this._predatorManager?.removeAll();
        this._keyCageManager?.removeAll();
        this._cellOwner.clear();
        this._moveRecords.length = 0;
        this._hintList.length = 0;
        // 注意：click_animal 监听在 start() 注册一次常驻，这里不能 off
        // （loadLevel 开头会调用 removeAll，off 掉会导致点击全部失效）
    }

    /**
     * 检查游戏是否已经结束了（全部逃出 = 胜）
     */
    public checkGameOver(): boolean {
        if (this.leftAnimalCount <= 0) {
            this.node.parent.emit(GameEventType.BOARD_CLEAR);
            return true;
        }
        return false;
    }

    // ------------------------------------------------------------------
    // IAnimalBoard 实现
    // ------------------------------------------------------------------

    /**
     * 计算移动路径（不含起点）
     */
    public getMovePath(animal: Animal): Array<Cell> {
        return this._grid.getMovePath(animal.cell.col, animal.cell.row, animal.dir);
    }

    public isOnEdge(col: number, row: number): boolean {
        return this._grid.onTheEdge(col, row);
    }

    public isBlocked(col: number, row: number): boolean {
        return this._grid.getCellState(col, row) != 0;
    }

    public nextCell(col: number, row: number, dir: Dir): Cell {
        return this._grid.nextCell(col, row, dir);
    }

    public cellToLocal(col: number, row: number): math.Vec2 {
        return this._grid.cellToLocal(col, row);
    }

    /**
     * 占用格子
     */
    public occupyCell(col: number, row: number, animal: Animal) {
        if (!this._grid.inRange(col, row)) {
            return;
        }
        this._grid.setCellState(col, row, 1);
        this._cellOwner.set(`${col}_${row}`, animal);
    }

    /**
     * 清除格子占用（owner 匹配才清，防止误清新主人的格子）
     */
    public clearCell(col: number, row: number, owner: Animal) {
        if (!this._grid.inRange(col, row)) {
            return;
        }
        const key = `${col}_${row}`;
        if (this._cellOwner.get(key) === owner) {
            this._grid.setCellState(col, row, 0);
            this._cellOwner.delete(key);
        }
    }

    /**
     * 更新占用（对齐原版 updateItemData：清旧格写新格，边缘格不占用）
     */
    public updateItemData(animal: Animal, from: Cell, to: Cell) {
        this.clearCell(from.col, from.row, animal);
        if (!this._grid.onTheEdge(to.col, to.row)) {
            this.occupyCell(to.col, to.row, animal);
        }
    }

    /**
     * 压入撤销记录
     */
    public pushMoveRecord(record: MoveRecord) {
        this._moveRecords.push(record);
    }

    /**
     * 撤销最后一步（对齐原版 func_withdraw：恢复位置/朝向/占用，动物已消失则重建）
     */
    public async undoLastMove(): Promise<boolean> {
        if (this._moveRecords.length == 0) {
            return false;
        }

        const record = this._moveRecords.pop();
        const animal = record.animal;

        if (isValid(animal) && isValid(animal.node)) {
            // 清除当前占用（终点格）
            this.clearCell(animal.cell.col, animal.cell.row, animal);
            Tween.stopAllByTarget(animal.node);
            animal.node.active = true;
            animal.isFinish = false;
            animal.isAnimation = false;
            animal.node.setPosition(record.position.x, record.position.y);
            animal.rotate(record.angle);
            animal.dir = getDirectionByAngle(record.angle);
            animal.cell = {...record.headCell};
            animal.scaleValue = record.scale;
            animal.startIdle();
        } else {
            // 已消失（UFO/飞走收走）：按记录重建
            const node = await this.addAnimal(record.animalType, record.headCell.col, record.headCell.row, record.angle, record.scale);
            if (node) {
                const rebuilt = node.getComponent(Animal);
                rebuilt.isFinish = false;
                rebuilt.startIdle();
            }
        }

        // 恢复起点占用
        const restored = isValid(animal) && isValid(animal.node) ? animal : this._animalManager.actives[this._animalManager.actives.length - 1];
        if (restored) {
            this.occupyCell(record.headCell.col, record.headCell.row, restored);
        }

        Animal.unlockMove();

        return true;
    }

    /**
     * 动物冲出棋盘回调
     */
    public onAnimalEscaped(animal: Animal) {
        this.removeAnimal(animal.node);

        log('剩余动物数量：', this.leftAnimalCount);

        this.checkWin();
    }

    /**
     * 移动结束后检查胜利
     */
    public checkWin() {
        if (this._over) {
            return;
        }
        const rest = this._animalManager.actives.filter(a => isValid(a.node) && !a.isFinish);
        if (rest.length == 0) {
            this._over = true;
            this.node.parent.emit(GameEventType.BOARD_CLEAR);
        }
    }

    /**
     * 是否有可撤销的移动
     */
    public get canUndo(): boolean {
        return this._moveRecords.length > 0;
    }

    /**
     * 棋盘已结束标记（失败时置位，阻断后续胜利判定）
     */
    public markOver() {
        this._over = true;
    }

    // ------------------------------------------------------------------
    // 点击处理
    // ------------------------------------------------------------------

    protected registerEvent() {
        this.node.on('click_animal', (animal: Animal) => {
            this.handleClickAnimal(animal);
        }, this);

        this.node.on(GameEventType.OBJECT_RUN_OUTSIDE, function (animal: Node) {
            if (animal.active) {
                animal.active = false;
                this.handleAnimalRunOutside(animal)
            }
        }.bind(this), this)
    }

    protected handleAnimalRunOutside(animal: Node) {
        this.removeAnimal(animal);
        log('剩余动物数量：', this.leftAnimalCount);
    }

    /**
     * 点击动物（Play/Hint 模式统一入口）
     */
    protected async handleClickAnimal(animal: Animal) {
        if (this._over) {
            return;
        }

        // 提示模式：点中高亮的动物才退出提示并放行（对齐原版 wait 逻辑，
        // 点压暗的动物无任何反应）
        if (Animal.controlMode == ControlMode.Hint) {
            if (this._hintList.indexOf(animal) < 0) {
                return;
            }
            this.clearHint();
            Animal.controlMode = ControlMode.Play;
            if (Animal.callbackControl) {
                const cb = Animal.callbackControl;
                Animal.callbackControl = null;
                cb();
            }
        }

        if (animal.locked || animal.isFinish) {
            return;
        }

        animal.run(this);
    }

    // ------------------------------------------------------------------
    // 提示道具（对齐原版 func_highlight：能直通边缘的动物随机取 3 只，其余压暗）
    // ------------------------------------------------------------------

    public testAllCanRunningAwayAnimals(): Array<Animal> {
        return this._animalManager.testAllCanRunningAwayAnimals(this);
    }

    public hint(animals: Array<Animal>) {
        this.clearHint();

        const shuffled = [...animals].sort(() => Math.random() - 0.5).slice(0, 3);
        this._hintList = shuffled;

        // 其余动物压暗 + 忽略点击
        for (const a of this._animalManager.actives) {
            if (!isValid(a.node)) {
                continue;
            }
            if (shuffled.indexOf(a) >= 0) {
                a.node.setSiblingIndex(8888);
                a.startHint();
                this.setNodeOpacity(a.node, 255);
            } else {
                this.setNodeOpacity(a.node, 150);
                a.locked = true;
            }
        }
    }

    /**
     * 退出提示：恢复透明度与可点击状态
     */
    public clearHint() {
        if (this._hintList.length == 0 && Animal.controlMode != ControlMode.Hint) {
            return;
        }
        for (const a of this._animalManager.actives) {
            if (isValid(a.node)) {
                this.setNodeOpacity(a.node, 255);
                a.locked = this.isCagedCell(a.cell.col, a.cell.row);
                a.startIdle();
            }
        }
        this._hintList.length = 0;
    }

    /**
     * 节点透明度（3.x 需要 UIOpacity 组件）
     */
    private setNodeOpacity(node: Node, opacity: number) {
        let ui = node.getComponent(UIOpacity);
        if (!ui) {
            ui = node.addComponent(UIOpacity);
        }
        ui.opacity = opacity;
    }

    private isCagedCell(col: number, row: number): boolean {
        return this._keyCageManager ? this._keyCageManager.isCaged(col, row) : false;
    }

    /**
     * 开笼回调：解锁笼内动物
     */
    protected handleCageOpened(record: KeyCageRecord) {
        for (const animal of this._animalManager.actives) {
            if (!isValid(animal.node)) {
                continue;
            }
            if (animal.cell.col >= record.cageCols[0] && animal.cell.col <= record.cageCols[1]
                && animal.cell.row >= record.cageRows[0] && animal.cell.row <= record.cageRows[1]) {
                animal.locked = false;
                animal.startIdle();
            }
        }
    }

    // ------------------------------------------------------------------
    // 每帧距离判定（对齐原版 onUpdateCheckRun：只对奔跑中的动物检查）
    // ------------------------------------------------------------------

    /** 奔跑判定半径（对齐原版公式 fire.width/3 + animal.width/2 的动物侧） */
    private getAnimalRadius(animal: Animal): number {
        const ui = animal.node.getComponent(UITransform);
        return ui ? ui.width / 3 : GRID_CELL_SIZE / 3;
    }

    private _fireBoomNode: Node = null;

    protected update(dt: number) {
        if (this._over || !this._grid || !this._animalManager) {
            return;
        }

        for (const animal of [...this._animalManager.actives]) {
            if (!isValid(animal.node) || !animal.node.active || animal.isFinish) {
                continue;
            }
            // 只判定奔跑中的动物（对齐原版 runningList 语义）
            if (!animal.isAnimation) {
                continue;
            }

            const worldPos = animal.node.worldPosition;
            const radius = this.getAnimalRadius(animal);

            // 1. 火山喷发（对齐原版 N.fire）
            for (const volcano of this._volcanoManager.actives) {
                if (!isValid(volcano.node) || !volcano.isFiring) {
                    continue;
                }
                const dist = math.Vec3.distance(volcano.node.worldPosition, worldPos);
                if (dist < volcano.killRadius + radius) {
                    animal.startBurned();
                    this.playFireBoom(volcano.node.worldPosition);
                    animal.node.parent?.parent?.emit(GameEventType.GAME_FAILED, animal.node);
                    this.markOver();
                    return;
                }
            }

            // 2. 捕食者（对齐原版 N.wanderKill）
            for (const predator of this._predatorManager.actives) {
                if (!isValid(predator.node)) {
                    continue;
                }
                const dist = math.Vec3.distance(predator.node.worldPosition, worldPos);
                if (dist < predator.killRadius + radius) {
                    animal.node.parent?.parent?.emit(GameEventType.GAME_FAILED, animal.node);
                    this.markOver();
                    return;
                }
            }

            // 3. 钥匙收集（对齐原版 keyLayer 距离收集）
            if (this._keyCageManager) {
                this._keyCageManager.tryCollectKey(worldPos, radius);
            }
        }
    }

    /**
     * 火焰爆炸特效（对齐原版 fireBoom）
     */
    protected async playFireBoom(worldPos: math.Vec3) {
        if (!this._fireBoomNode) {
            const [prefab, err] = await resLoader.asyncLoad<sp.SkeletonData>(BUNDLE_NAME, 'spines/baozha2', sp.SkeletonData);
            if (err || !prefab) {
                error('load baozha spine failed:', err);
                return;
            }
            const node = new Node('fireBoom');
            const skel = node.addComponent(sp.Skeleton);
            skel.skeletonData = prefab;
            skel.premultipliedAlpha = false;
            skel.setAnimation(0, 'animation', false);
            node.active = false;
            this.node.addChild(node);
            this._fireBoomNode = node;
        }

        const local = this.node.getComponent(UITransform).convertToNodeSpaceAR(worldPos);
        this._fireBoomNode.setPosition(local.x, local.y);
        this._fireBoomNode.active = true;
        const skel = this._fireBoomNode.getComponent(sp.Skeleton);
        skel.setAnimation(0, 'animation', false);
    }

    // ------------------------------------------------------------------
    // 编辑器辅助
    // ------------------------------------------------------------------

    /**
     * 绘制格子（按网格配置绘制，编辑器用）
     */
    public drawGrid() {
        const ctx = this.gridLine;
        if (!ctx || !this._grid) {
            return;
        }
        ctx.clear();

        const grid = this._grid;
        ctx.lineWidth = 2;
        ctx.strokeColor = math.color().fromHEX('#66CCFF99');

        // 横线
        for (let r = 0; r <= grid.rows; r++) {
            const y = grid.originY + grid.cellSize / 2 - r * grid.cellSize;
            const x0 = grid.originX - grid.cellSize / 2;
            ctx.moveTo(x0, y);
            ctx.lineTo(x0 + grid.cols * grid.cellSize, y);
        }

        // 竖线
        for (let c = 0; c <= grid.cols; c++) {
            const x = grid.originX - grid.cellSize / 2 + c * grid.cellSize;
            const y0 = grid.originY + grid.cellSize / 2;
            ctx.moveTo(x, y0);
            ctx.lineTo(x, y0 - grid.rows * grid.cellSize);
        }

        ctx.stroke();
    }

    /**
     * 放置火山（编辑器用）
     */
    public async addVolcanoAt(col: number, row: number) {
        await this._volcanoManager.addVolcano(this.node, col, row, this.cellToLocal.bind(this), true, true);
    }

    /**
     * 放置捕食者（编辑器用，无巡逻路径）
     */
    public async addPredatorAt(animalType: string, col: number, row: number) {
        await this._predatorManager.addPredator(this.node, animalType, col, row, this.cellToLocal.bind(this), [], 400, true, true);
    }

    /**
     * 收集编辑器数据（保存关卡用）
     */
    public collectEditorData(): Array<Array<any>> {
        const data: Array<Array<any>> = [];

        for (const animal of this._animalManager.actives) {
            if (!isValid(animal.node)) {
                continue;
            }
            data.push([animal.animalType, animal.cell.col, animal.cell.row, animal.node.angle]);
        }

        for (const volcano of this._volcanoManager.actives) {
            if (!isValid(volcano.node)) {
                continue;
            }
            const cell = this.worldToCellLocal(volcano.node.position);
            data.push(['volcano', cell.col, cell.row]);
        }

        for (const predator of this._predatorManager.actives) {
            if (!isValid(predator.node)) {
                continue;
            }
            const cell = this.worldToCellLocal(predator.node.position);
            data.push(['predator', cell.col, cell.row, 400, []]);
        }

        return data;
    }

    /**
     * 局部坐标 -> 最近合法格
     */
    public worldToCellLocal(local: math.Vec3): Cell {
        return this._grid.localToCellClamped(local.x, local.y);
    }

    /**
     * 该格上的动物（编辑器替换布子用）
     */
    public getAnimalAt(col: number, row: number): Animal {
        return this._cellOwner.get(`${col}_${row}`) || null;
    }

    /**
     * 世界坐标 -> 最近合法格（编辑器布子用）
     */
    public worldToCell(world: math.Vec3): Cell {
        const ui = this.node.getComponent(UITransform);
        const local = ui.convertToNodeSpaceAR(world);
        return this._grid.localToCellClamped(local.x, local.y);
    }
}

