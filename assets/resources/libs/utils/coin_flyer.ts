import {
    _decorator,
    Component,
    instantiate,
    math,
    Node,
    NodePool,
    Prefab,
    tween,
} from 'cc';

import Maths from "db://assets/resources/libs/utils/maths";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";

const {ccclass, property} = _decorator;

interface CoinInfo {
    node: Node;
    stPos: math.Vec3;
    mdPos: math.Vec3;
    edPos: math.Vec3;
    dis: number;
}

/**
 * 金币飞行落袋动画
 * 1. 给定一个圆心随机散布金币；
 * 2. 播放金币旋转动画，并且向目标点飞行。
 */
@ccclass('coin_flyer')
export class CoinFlyer extends Component {
    @property(Prefab)
    coinPrefab: Prefab = null;

    private _coinPool: NodePool = null;

    onLoad() {
        this._coinPool = new NodePool();
        this.increaseCoinPool();
    }

    /**
     * 向金币池增添金币
     * @param count 初始的金币数量
     */
    protected increaseCoinPool(count: number = 20) {
        for (let i = 0; i < count; i++) {
            let coin = instantiate(this.coinPrefab);
            this._coinPool.put(coin);
        }
    }

    /**
     * 自动增长金币池的金币
     * @param newCount 新的金币数量
     * @protected
     */
    protected autoIncreaseCoinPool(newCount: number) {
        const poolSize = this._coinPool.size();
        if (poolSize >= newCount) {
            return;
        }

        const increaseCount = newCount - poolSize;
        this.increaseCoinPool(increaseCount);
    }

    /**
     * 播放动画
     * @param count 金币数量
     * @param startPos 起点位置
     * @param endPos 终点位置
     * @param r 半径
     * @param callback
     */
    public async playCoinFlyAnim(count: number, startPos: math.Vec2 | math.Vec3, endPos: math.Vec2 | math.Vec3, r: number = 130, callback: Function = null) {
        // 确保当前节点池有足够的金币
        this.autoIncreaseCoinPool(count);

        await GameAudioManager.instance.playAudio(AudioName.CoinFly);

        // 生成点
        const points = Maths.getCirclePoints(r, startPos, count);

        // 生成金币
        let coinNodeList: Array<CoinInfo> = new Array(points.length);
        for (let i = 0; i < points.length; i++) {
            let coin = this._coinPool.get();
            coin.setPosition(startPos.x, startPos.y, 0);
            this.node.addChild(coin);

            const pos = points[i];

            coinNodeList[i] = {
                node: coin,
                stPos: startPos as math.Vec3,
                mdPos: math.v3(pos.x, pos.y, 0),
                edPos: endPos as math.Vec3,
                dis: pos.subtract(endPos as math.Vec3).length()
            } as CoinInfo;
        }

        // 对圆上的点进行排序
        coinNodeList = coinNodeList.sort((a: CoinInfo, b: CoinInfo) => {
            if (a.dis - b.dis > 0) return 1;
            if (a.dis - b.dis < 0) return -1;
            return 0;
        });

        let doneCount: number = coinNodeList.length;

        // 执行金币落袋的动画
        coinNodeList.forEach((item: CoinInfo, idx: number) => {
            tween(item.node)
                .to(0.3, {position: item.mdPos})
                .delay(idx * 0.01)
                .to(0.5, {position: item.edPos})
                .call(function () {
                    this._coinPool.put(item.node);

                    --doneCount;
                    if (callback && doneCount == 0) {
                        callback();
                    }
                }.bind(this))
                .start();
        });
    }
}
