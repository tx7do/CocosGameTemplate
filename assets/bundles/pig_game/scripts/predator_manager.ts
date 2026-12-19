import {instantiate, Node, Prefab, math, error, isValid} from 'cc';
import {Predator} from "./predator";
import {PredatorData} from "./game_level";

export function setSiblingIndex(predators: Array<Predator>, index: number) {
    for (let predator of predators) {
        predator.node.setSiblingIndex(index);
    }
}

/**
 * 捕食者管理器
 */
export default class PredatorManager {
    private _activeList: Array<Predator> = []; // 已挂接列表
    private readonly _predatorPrefab: Prefab = null;

    public constructor(predatorPrefab: Prefab) {
        this._predatorPrefab = predatorPrefab;
    }

    /**
     * 捕食者列表
     */
    public get actives() {
        return this._activeList;
    }

    /**
     * 获取活跃捕食者数
     */
    public get activeCount(): number {
        return this._activeList.length;
    }

    /**
     * 移除掉所有的捕食者
     */
    public removeAll() {
        for (const obj of this._activeList) {
            this.destroyPredator(obj.node);
        }
        this._activeList = [];
    }

    /**
     * 激活所有的捕食者
     */
    public activeAll() {
        for (const item of this._activeList) {
            item.node.active = true;
            item.activePredator = true;
            item.startPatrol();
        }
    }

    /**
     * 加载关卡（网格坐标）
     * 数据: [类型, 列, 行, 速度, [列1,行1, 列2,行2, ...]]
     */
    public async loadLevelData(parent: Node, predatorData: PredatorData, cellToLocal: (col: number, row: number) => math.Vec2) {
        const type = predatorData[0] || 'niu';
        const col = predatorData[1];
        const row = predatorData[2];
        const speed = predatorData.length > 3 ? predatorData[3] : 400;
        const path: math.Vec2[] = [];
        const flat = predatorData.length > 4 ? predatorData[4] : [];
        for (let i = 0; i + 1 < flat.length; i += 2) {
            path.push(cellToLocal(flat[i], flat[i + 1]));
        }

        await this.addPredator(parent, type, col, row, cellToLocal, path, speed, false, false);
    }

    /**
     * 添加捕食者
     */
    public async addPredator(parent: Node, animalType: string, col: number, row: number,
                             cellToLocal: (col: number, row: number) => math.Vec2,
                             path: math.Vec2[] = [], speed: number = 400,
                             active?: boolean, animate?: boolean): Promise<Node> {
        const newNode: Node = await this.createPredator(animalType);
        if (newNode == null || !isValid(newNode)) {
            error('create null predator')
            return null;
        }

        const predator = newNode.getComponent(Predator)
        if (predator === null) {
            error('predator class is null')
            return null;
        }

        this._activeList.push(predator);

        parent.addChild(newNode);

        const local = cellToLocal(col, row);
        newNode.setPosition(local.x, local.y);

        newNode.on('selected', (node: Node) => {
            for (const predator of this._activeList) {
                if (isValid(predator.node)) {
                    predator.selected = false;
                }
            }
        }, this);

        if (active != null) {
            predator.activePredator = active;
        }
        // 存下巡逻配置，激活阶段（activeAll）统一 startPatrol() 起步
        predator.setupPatrol(path, speed);
        if (animate != null) {
            predator.startPatrol();
        }

        return newNode;
    }

    /**
     * 创建捕食者
     */
    protected async createPredator(animalType: string): Promise<Node> {
        const newNode = instantiate(this._predatorPrefab);
        const predator = newNode.getComponent(Predator);
        if (predator && animalType) {
            await predator.loadSpine(animalType);
        }
        return newNode;
    }

    /**
     * 销毁捕食者
     */
    protected destroyPredator(obj: Node): void {
        if (isValid(obj)) {
            obj.destroy()
        }
    }
}
