import {instantiate, Node, Prefab, math, error, isValid, UITransform} from 'cc';
import {Animal} from "./animal";
import {AnimalData} from "./game_level";
import {Cell} from "./grid";
import {IAnimalBoard} from "./animal";

export function setSiblingIndex(animals: Array<Animal>, index: number) {
    for (let animal of animals) {
        animal.node.setSiblingIndex(index);
    }
}

/**
 * 动物管理器
 */
export default class AnimalManager {
    private _activeList: Array<Animal> = []; // 已挂接列表
    private _totalAnimalCount: number = 0;
    private _clear: boolean = false;

    private readonly _animalPrefab: Prefab = null;

    public constructor(animalPrefab: Prefab) {
        this._animalPrefab = animalPrefab;
    }

    /**
     * 动物列表
     */
    public get actives() {
        return this._activeList;
    }

    /**
     * 获取活跃动物数
     */
    public get activeCount(): number {
        return this._activeList.length;
    }

    /**
     * 选中所有动物，编辑器用。
     */
    public set selectAll(select: boolean) {
        for (const item of this._activeList) {
            if (isValid(item.node)) {
                item.setSelected(select, false);
            }
        }
    }

    /**
     * 获取生成的动物总数
     */
    public get totalCount(): number {
        return this._totalAnimalCount;
    }

    /**
     * 消除进度（已完成比例；undo 重建可能使在场上数量超过总数，截断到 [0,1]）
     */
    public get progressPercentage(): number {
        if (this.totalCount <= 0) {
            return 0;
        }
        const cleared = this.totalCount - this.activeCount;
        return Math.min(1, Math.max(0, cleared / this.totalCount));
    }

    /**
     * 获取小动物是否已经清空的状态
     */
    public get isClear(): boolean {
        return this._clear;
    }

    /**
     * 打开辅助线绘制
     */
    public set enableAuxiliaryLine(enable: boolean) {
        for (const item of this._activeList) {
            if (isValid(item)) {
                item.enableAuxiliaryLine = enable;
            }
        }
    }

    /**
     * 随机获取若干个可收走的动物（UFO 用；对齐原版 getAbsorbNodes：未完成即可收）
     */
    public randomGetAnimal(animalCount: number): Array<Animal> {
        const candidates: Array<Animal> = this._activeList.filter(
            (item: Animal) => isValid(item.node) && item.node.active && !item.isFinish);

        if (candidates.length === 0) {
            return [];
        }

        // 数量不少于候选数时全部返回（返回副本，不能把内部列表的活引用交出去）
        if (animalCount >= candidates.length) {
            return [...candidates];
        }

        const indexes: Set<number> = new Set<number>();
        do {
            indexes.add(Math.floor(Math.random() * candidates.length));
        } while (indexes.size != animalCount);

        const result: Array<Animal> = [];
        for (const idx of indexes) {
            result.push(candidates[idx]);
        }

        return result;
    }

    /**
     * 测试出所有能够逃出棋盘的动物（提示道具用，对齐原版 func_highlight 的筛选逻辑）
     */
    public testAllCanRunningAwayAnimals(board: IAnimalBoard): Array<Animal> {
        return this._activeList.filter((obj: Animal) => {
            if (!isValid(obj.node) || obj.isFinish || obj.locked || obj.isAnimation) {
                return false;
            }
            const path = board.getMovePath(obj);
            if (path.length == 0) {
                return board.isOnEdge(obj.cell.col, obj.cell.row);
            }
            const end = path[path.length - 1];
            return board.isOnEdge(end.col, end.row);
        });
    }

    public hint(animals: Array<Animal>) {
        for (let animal of animals) {
            animal.startHint();
        }
        setSiblingIndex(animals, 8888);
    }

    public setSiblingIndex(index: number = 0) {
        setSiblingIndex(this._activeList, index);
    }

    public setIdle() {
        for (let animal of this._activeList) {
            if (isValid(animal) && isValid(animal.node)) {
                animal.startIdle();
            }
        }
    }

    /**
     * 加载关卡
     */
    public async loadLevelData(parent: Node, animalData: AnimalData, board: IAnimalBoard) {
        await this.addAnimal(parent, animalData[0], {col: animalData[1], row: animalData[2]}, animalData[3], board);
    }

    /**
     * 激活所有的动物
     */
    public activeAll() {
        for (const item of this._activeList) {
            item.node.active = true;
            item.activeAnimal = true;
            item.startIdle();
        }

        this._totalAnimalCount = this._activeList.length;
        this._clear = false;

        Animal.resetStatic();
    }

    /**
     * 小动物是否存在
     */
    public hasAnimal(obj: Node): boolean {
        if (!isValid(obj)) {
            return false;
        }
        const animal = obj.getComponent(Animal);
        if (animal == null) {
            return false;
        }
        return this._activeList.indexOf(animal) >= 0;
    }

    /**
     * 移除一只动物（含占用清理）
     */
    public removeAnimal(obj: Node, board: IAnimalBoard) {
        if (!isValid(obj)) {
            return;
        }

        const animal = obj.getComponent(Animal)
        const index: number = this._activeList.indexOf(animal);
        if (index < 0) {
            error('remove animal failed:', this.activeCount, obj, index);
            return;
        }
        this._activeList.splice(index, 1);

        // 清除占用（被 UFO/飞走收走的动物）
        if (board) {
            board.clearCell(animal.cell.col, animal.cell.row, animal);
        }

        Animal.unlockMove();

        this.destroyAnimal(obj);
    }

    /**
     * 移除掉所有的动物
     */
    public removeAll() {
        for (const obj of this._activeList) {
            this.destroyAnimal(obj.node);
        }
        this._activeList = [];
        this._clear = true;
    }

    /**
     * 添加小动物（网格坐标）
     * @param parent 所在父节点
     * @param animalType 动物类型（spine 资源名）
     * @param cell 格子
     * @param angle 朝向角度（0 = 头朝上）
     * @param board 棋盘
     * @param scale 缩放（0 = 按骨架自适应格子）
     */
    public async addAnimal(parent: Node, animalType: string, cell: Cell, angle: number, board: IAnimalBoard, scale: number = 0): Promise<Node> {
        const newNode: Node = await this.createAnimal(animalType);
        if (newNode == null || !isValid(newNode)) {
            error('create null animal')
            return null;
        }

        const animal = newNode.getComponent(Animal)
        if (animal === null) {
            error('Animal class is null')
            return null;
        }

        parent.addChild(newNode);

        const local = board.cellToLocal(cell.col, cell.row);
        newNode.setPosition(local.x, local.y);

        animal.setup(cell, angle, scale, board.cellSize);
        animal.isFinish = false;
        animal.locked = false;

        this._activeList.push(animal);

        // 占用格子
        board.occupyCell(cell.col, cell.row, animal);

        newNode.on('selected', (node: Node) => {
            for (const animal of this._activeList) {
                if (isValid(animal.node)) {
                    animal.selected = false;
                }
            }
        }, this);

        return newNode;
    }

    /**
     * 创建动物
     */
    protected async createAnimal(animalType: string): Promise<Node> {
        if (animalType == null || animalType == '') {
            animalType = 'zhu';
        }

        const newNode = instantiate(this._animalPrefab);

        const animal = newNode.getComponent(Animal)
        await animal.loadSpine(animalType)

        return newNode;
    }

    /**
     * 销毁动物
     */
    protected destroyAnimal(obj: Node): void {
        if (isValid(obj)) {
            obj.destroy()
        }
    }
}
