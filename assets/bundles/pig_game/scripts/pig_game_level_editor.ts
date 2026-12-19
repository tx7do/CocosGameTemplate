import {
    _decorator,
    Component,
    Node,
    math,
    EditBox,
    EventTouch,
    UITransform,
    isValid,
    PhysicsSystem2D,
    EPhysics2DDrawFlags,
    CCInteger,
    Toggle,
    director,
    Director,
    profiler,
} from 'cc';

import {loadSublevelData} from "db://assets/resources/common/scripts/configs/game_level_list";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

import {Animal, ControlMode} from "./animal";
import {SublevelData} from "./game_level";
import {AnimalBoard} from "./animal_board";
import {BUNDLE_NAME, GAME_NAME, GRID_COLS, GRID_ROWS, GRID_CELL_SIZE} from "./consts";

const {ccclass, property} = _decorator;

@ccclass('pig_game_level_editor')
export class PigGameLevelEditor extends Component {
    @property({
        tooltip: '物理系统开关',
    })
    protected physicsEnable: boolean = true;  // 物理系统开关

    @property({
        tooltip: '物理系统调试开关',
    })
    protected physicsDebug: boolean = false;  // 物理系统调试开关

    @property(CCInteger)
    gridSize: number = GRID_CELL_SIZE;

    @property({
        tooltip: '实体（动物: zhu/niu/yang/xiong/gou/hu/huli/tu/xiang/heizhu/ji1/ji2/ya1/ya2，或 volcano/predator）',
        type: EditBox,
    })
    editAnimal: EditBox = null;

    @property({
        tooltip: '朝向（角度，0=上，45 步进）',
        type: EditBox,
    })
    editDir: EditBox = null;

    @property({
        tooltip: '缩放（0=按骨架自适应格子）',
        type: EditBox,
    })
    editScale: EditBox = null;

    @property({
        tooltip: '关卡',
        type: EditBox,
    })
    editLevel: EditBox = null;

    @property({
        tooltip: '格子大小',
        type: EditBox,
    })
    editGrid: EditBox = null;

    @property({
        tooltip: '绘制格子开关',
        type: Toggle,
    })
    toggleGrid: Toggle = null;

    @property(AnimalBoard)
    animalBoard: AnimalBoard = null;


    /**
     * 获取关卡名
     */
    protected get gameName(): string {
        return GAME_NAME;
    }

    /**
     * 获取资源包名
     */
    protected get bundleName(): string {
        return BUNDLE_NAME;
    }

    protected async start() {
        profiler.hideStats();

        this.initPhysicsSystem2D();

        Animal.controlMode = ControlMode.Editor;

        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd.bind(this), this);

        this.animalBoard.enableBackground = true;
        this.animalBoard.enableGridLine = this.toggleGrid.isChecked;
        this.drawGrid();

        // 定时保存
        this.schedule(function () {
            this.handleSave();
        }.bind(this), 5);
    }

    // 初始化物理系统
    protected initPhysicsSystem2D() {
        PhysicsSystem2D.instance.enable = this.physicsEnable;
        if (!PhysicsSystem2D.instance.enable) {
            return;
        }

        this.enablePhysicsDebug();
    }

    /**
     * 开关物理调试
     */
    protected enablePhysicsDebug() {
        if (this.physicsDebug) {
            PhysicsSystem2D.instance.debugDrawFlags =
                EPhysics2DDrawFlags.Aabb |
                EPhysics2DDrawFlags.Pair |
                EPhysics2DDrawFlags.CenterOfMass |
                EPhysics2DDrawFlags.Joint |
                EPhysics2DDrawFlags.Shape;
        } else {
            PhysicsSystem2D.instance.debugDrawFlags = EPhysics2DDrawFlags.None;
        }
    }

    protected setGridSize(size: number) {
        this.gridSize = size;
        this.editGrid.string = this.gridSize.toString();
    }

    protected setScale(scale: number) {
        this.editScale.string = scale.toString();
    }

    /**
     * 绘制格子（按棋盘网格配置）
     */
    protected drawGrid() {
        this.animalBoard.drawGrid();
    }

    /**
     * 放置实体（网格吸附：点击落在哪个格子，实体就放到哪个格心）
     */
    async putEntity(x: number, y: number) {
        const name = this.editAnimal.string || 'zhu';
        const angle = (Number)(this.editDir.string) || 0;
        const scale = (Number)(this.editScale.string) || 0;

        const transform = this.node.getComponent(UITransform);
        const world = math.v3(x, y, 0);
        const cell = this.animalBoard.worldToCell(world);

        // 一格一个实体：已有则先移除
        const existing = this.animalBoard.getAnimalAt(cell.col, cell.row);
        if (isValid(existing?.node)) {
            this.animalBoard.removeAnimal(existing.node);
        }

        switch (name) {
            case 'volcano':
                await this.animalBoard.addVolcanoAt(cell.col, cell.row);
                break;
            case 'predator':
                await this.animalBoard.addPredatorAt('niu', cell.col, cell.row);
                break;
            default:
                await this.animalBoard.addAnimal(name, cell.col, cell.row, angle, scale);
                break;
        }

        const node = this.animalBoard.getAnimalAt(cell.col, cell.row)?.node;
        if (node && name != 'volcano' && name != 'predator') {
            const animal = node.getComponent(Animal);
            this.animalBoard.animalManager.selectAll = false;
            animal.selected = true;
        }
    }

    /**
     * 清空所有实体
     */
    public removeAllAnimal() {
        this.animalBoard.removeAll();
    }

    // 加载关卡
    public async loadLevel(sublevelID: number) {
        const gameBoard = await loadSublevelData(this.gameName, sublevelID) as SublevelData;
        await this.animalBoard.loadLevel(gameBoard.board, gameBoard.grid);
        this.drawGrid();
    }

    async onTouchEnd(event: EventTouch) {
        await this.putEntity(event.getUILocation().x, event.getUILocation().y);
    }

    protected handleEditEnterGrid(editBox: EditBox, _: any) {
        this.gridSize = (Number)(editBox.string);
        this.drawGrid();
    }

    /**
     * 场景遗留绑定（缩放框回车）：网格化后棋子缩放由骨架高度自适应，此回调仅保留防报错。
     */
    protected handleEditEnterScale(_: EditBox, __: any) {
    }

    /**
     * 场景遗留绑定（碰撞检测开关）：物理已退役，此回调仅保留防报错。
     */
    protected handleCheckCollisionDetect(_: Toggle, __: any) {
    }

    protected handleCheckAuxiliaryLine(toggle: Toggle) {
        this.animalBoard.animalManager.enableAuxiliaryLine = toggle.isChecked;
    }

    protected handleCheckPhysicsDebug(toggle: Toggle) {
        this.physicsDebug = toggle.isChecked;

        director.once(Director.EVENT_BEFORE_PHYSICS, function () {
            this.enablePhysicsDebug();
        }.bind(this));
    }

    protected handleCheckDrawGrid(toggle: Toggle) {
        this.animalBoard.enableGridLine = toggle.isChecked;
        this.drawGrid();
    }

    protected handleCheckSelectAll(toggle: Toggle) {
        this.animalBoard.animalManager.selectAll = toggle.isChecked;
    }

    /**
     * 加载子关卡数据
     */
    protected async handleLoad() {
        const levelId = (Number)(this.editLevel.string) || 1000;
        await this.loadLevel(levelId);
    }

    /**
     * 保存棋盘数据（网格坐标，对齐 game_level.ts 数据格式）
     */
    protected handleSave() {
        const data = this.animalBoard.collectEditorData();
        IntegrationPlatform.instance.setStorage('pig_game_levels_' + this.editLevel.string, data);
    }

    /**
     * 清空棋盘
     */
    protected handleClear() {
        this.removeAllAnimal();
    }
}
