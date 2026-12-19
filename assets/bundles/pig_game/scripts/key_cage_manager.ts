import {Prefab, Node, math, isValid, instantiate, tween, UITransform} from "cc";

import {Cage} from "./cage";
import {Key} from "./key";
import {Locker} from "./locker";
import {KeyCageData} from "./game_level";

/**
 * 锁笼对管理器（对齐原版 lockLayer/keyLayer 语义）：
 * - 钥匙散布在棋盘上，奔跑中的动物靠近即收集（棋盘每帧距离检测）；
 * - 笼子矩形内的动物开局被锁住（不可点击）；
 * - 钥匙收集后飞向锁，锁播放开锁动画，笼子消失、笼内动物解锁。
 */
export default class CageKeyManager {
    private _keyList: Array<Key> = [];          // 钥匙
    private _cageList: Array<Cage> = [];        // 笼子
    private _lockerList: Array<Locker> = [];    // 锁
    private _records: Array<KeyCageRecord> = [];

    private readonly _keyPrefab: Prefab = null;
    private readonly _cagePrefab: Prefab = null;
    private readonly _lockerPrefab: Prefab = null;

    public constructor(keyPrefab: Prefab, cagePrefab: Prefab, lockerPrefab: Prefab) {
        this._keyPrefab = keyPrefab;
        this._cagePrefab = cagePrefab;
        this._lockerPrefab = lockerPrefab;
    }

    /**
     * 锁笼记录（棋盘距离检测用）
     */
    public get records() {
        return this._records;
    }

    /**
     * 加载关卡
     * 数据: [类型, 锁编号(1-4), 钥匙列, 钥匙行, 笼列, 笼行, 笼宽(格), 笼高(格)]
     */
    public async loadLevelData(parent: Node, data: KeyCageData, cellToLocal: (col: number, row: number) => math.Vec2, cellSize: number) {
        const lockerIndex = data[1];
        const keyCol = data[2], keyRow = data[3];
        const cageCol = data[4], cageRow = data[5], cageW = data[6], cageH = data[7];

        const record: KeyCageRecord = {
            lockerIndex,
            cageCols: [cageCol, cageCol + cageW - 1],
            cageRows: [cageRow, cageRow + cageH - 1],
            collected: false,
        };
        this._records.push(record);

        // 钥匙
        if (isValid(this._keyPrefab)) {
            const keyNode = instantiate(this._keyPrefab);
            const key = keyNode.getComponent(Key);
            if (key) {
                key.keyIndex = lockerIndex;
                parent.addChild(keyNode);
                const local = cellToLocal(keyCol, keyRow);
                keyNode.setPosition(local.x, local.y);
                keyNode.active = false;
                this._keyList.push(key);
                record.keyNode = keyNode;
            }
        }

        // 锁
        if (isValid(this._lockerPrefab)) {
            const lockerNode = instantiate(this._lockerPrefab);
            const locker = lockerNode.getComponent(Locker);
            if (locker) {
                locker.lockerIndex = lockerIndex;
                locker.setLocker(lockerIndex);
                parent.addChild(lockerNode);
                const local = cellToLocal((record.cageCols[0] + record.cageCols[1]) / 2, (record.cageRows[0] + record.cageRows[1]) / 2);
                lockerNode.setPosition(local.x, local.y + 40);
                lockerNode.active = false;
                this._lockerList.push(locker);
                record.lockerNode = lockerNode;
            }
        }

        // 笼子（按格子数拉伸显示）
        if (isValid(this._cagePrefab)) {
            const cageNode = instantiate(this._cagePrefab);
            const cage = cageNode.getComponent(Cage);
            parent.addChild(cageNode);
            cageNode.active = false;
            const width = (record.cageCols[1] - record.cageCols[0] + 1) * cellSize;
            const height = (record.cageRows[1] - record.cageRows[0] + 1) * cellSize;
            const base = cageNode.getComponent(UITransform);
            cageNode.setScale(width / base.width, height / base.height, 1);
            const local = cellToLocal((record.cageCols[0] + record.cageCols[1]) / 2, (record.cageRows[0] + record.cageRows[1]) / 2);
            cageNode.setPosition(local.x, local.y);
            this._cageList.push(cage);
            record.cageNode = cageNode;
        }
    }

    /**
     * 激活所有（关卡加载完成后统一显示）
     */
    public activeAll() {
        for (const record of this._records) {
            if (record.keyNode) {
                record.keyNode.active = true;
            }
            if (record.lockerNode) {
                record.lockerNode.active = true;
            }
            if (record.cageNode) {
                record.cageNode.active = true;
            }
        }
    }

    /**
     * 格子是否被某个笼子覆盖
     */
    public isCaged(col: number, row: number): boolean {
        for (const record of this._records) {
            if (col >= record.cageCols[0] && col <= record.cageCols[1]
                && row >= record.cageRows[0] && row <= record.cageRows[1]) {
                return true;
            }
        }
        return false;
    }

    /**
     * 尝试收集钥匙（棋盘距离检测命中时调用），返回是否命中
     */
    public tryCollectKey(worldPos: math.Vec3, radius: number): boolean {
        for (const record of this._records) {
            if (record.collected || !record.keyNode || !isValid(record.keyNode) || !record.keyNode.active) {
                continue;
            }
            const keyWorld = record.keyNode.worldPosition;
            if (math.Vec3.distance(keyWorld, worldPos) <= radius + 20) {
                this.collect(record);
                return true;
            }
        }
        return false;
    }

    /**
     * 收集：钥匙飞向锁，开锁，笼子消失
     */
    private collect(record: KeyCageRecord) {
        record.collected = true;

        if (record.lockerNode && isValid(record.lockerNode)) {
            const locker = record.lockerNode.getComponent(Locker);
            tween(record.keyNode)
                .to(0.3, {position: record.lockerNode.position})
                .call(function () {
                    if (isValid(record.keyNode)) {
                        record.keyNode.active = false;
                    }
                    if (locker) {
                        locker.unlock();
                    }
                })
                .delay(0.5)
                .call(function () {
                    this.openCage(record);
                }.bind(this))
                .start();
        } else {
            if (isValid(record.keyNode)) {
                record.keyNode.active = false;
            }
            this.openCage(record);
        }
    }

    /**
     * 开笼：笼子淡出，由棋盘解锁笼内动物
     */
    private openCage(record: KeyCageRecord) {
        if (record.cageNode && isValid(record.cageNode)) {
            tween(record.cageNode)
                .to(0.2, {scale: new math.Vec3(1.05, 1.05, 1)})
                .to(0.3, {scale: new math.Vec3(0.9, 0.9, 1)})
                .call(function () {
                    if (isValid(record.cageNode)) {
                        record.cageNode.active = false;
                    }
                    if (record.lockerNode && isValid(record.lockerNode)) {
                        record.lockerNode.active = false;
                    }
                })
                .start();
        } else if (record.lockerNode && isValid(record.lockerNode)) {
            record.lockerNode.active = false;
        }

        if (this.onCageOpened) {
            this.onCageOpened(record);
        }
    }

    /**
     * 开笼回调（棋盘设置，用于解锁笼内动物）
     */
    public onCageOpened: (record: KeyCageRecord) => void = null;

    /**
     * 移除掉所有
     */
    public removeAll() {
        for (const obj of [...this._keyList, ...this._cageList, ...this._lockerList]) {
            if (isValid(obj)) {
                obj.node.destroy();
            }
        }
        this._keyList = [];
        this._cageList = [];
        this._lockerList = [];
        this._records = [];
    }
}

/**
 * 锁笼记录
 */
export interface KeyCageRecord {
    lockerIndex: number;
    cageCols: [number, number];
    cageRows: [number, number];
    collected: boolean;
    keyNode?: Node;
    lockerNode?: Node;
    cageNode?: Node;
}
