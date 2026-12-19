import {instantiate, Node, Prefab, math, error, isValid} from 'cc';

import {Volcano} from "./volcano";
import {VolcanoData} from "./game_level";

/**
 * 火山管理器
 */
export default class VolcanoManager {
    private _activeList: Array<Volcano> = []; // 已挂接列表
    private readonly _volcanoPrefab: Prefab = null;

    public constructor(volcanoPrefab: Prefab) {
        this._volcanoPrefab = volcanoPrefab;
    }

    /**
     * 火山列表
     */
    public get actives() {
        return this._activeList;
    }

    /**
     * 获取活跃火山数
     */
    public get activeCount(): number {
        return this._activeList.length;
    }

    /**
     * 移除掉所有的火山
     */
    public removeAll() {
        for (const obj of this._activeList) {
            this.destroyVolcano(obj.node);
        }
        this._activeList = [];
    }

    /**
     * 激活所有的火山
     */
    public activeAll() {
        for (const item of this._activeList) {
            item.node.active = true;
            item.activeVolcano = true;
            item.startFire();
        }
    }

    /**
     * 加载关卡（网格坐标）
     */
    public async loadLevelData(parent: Node, volcanoData: VolcanoData, cellToLocal: (col: number, row: number) => math.Vec2) {
        await this.addVolcano(parent, volcanoData[1], volcanoData[2], cellToLocal, false, false);
    }

    /**
     * 添加火山
     */
    public async addVolcano(parent: Node, col: number, row: number, cellToLocal: (col: number, row: number) => math.Vec2, active?: boolean, animate?: boolean): Promise<Node> {
        const newNode: Node = await this.createVolcano();
        if (newNode == null || !isValid(newNode)) {
            error('create null volcano')
            return null;
        }

        const volcano = newNode.getComponent(Volcano)
        if (volcano === null) {
            error('Volcano class is null')
            return null;
        }

        this._activeList.push(volcano);

        parent.addChild(newNode);

        const local = cellToLocal(col, row);
        newNode.setPosition(local.x, local.y);

        newNode.on('selected', (node: Node) => {
            for (const volcano of this._activeList) {
                if (isValid(volcano.node)) {
                    volcano.selected = false;
                }
            }
        }, this);

        if (active != null) {
            volcano.activeVolcano = active;
        }
        if (animate != null) {
            volcano.startFire();
        }

        return newNode;
    }

    /**
     * 创建火山
     */
    protected async createVolcano(): Promise<Node> {
        const newNode = instantiate(this._volcanoPrefab);
        return newNode;
    }

    /**
     * 销毁火山
     */
    protected destroyVolcano(obj: Node): void {
        if (isValid(obj)) {
            obj.destroy()
        }
    }
}
