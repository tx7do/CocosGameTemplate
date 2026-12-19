import {math} from 'cc';

/**
 * 网格方向（对齐原版 animalMix 的 b 枚举）
 */
export enum Dir {
    Up = 0,
    Down = 1,
    Left = 2,
    Right = 3,
    LeftUp = 4,
    LeftDown = 5,
    RightDown = 6,
    RightUp = 7,
}

/**
 * 格子坐标：x = 列（0..cols-1），y = 行（0..rows-1），(0,0) 在左上角
 */
export type Cell = {col: number, row: number};

/**
 * 占用值
 */
export enum CellState {
    Empty = 0,
    Animal = 1,
}

/**
 * 角度 -> 方向。
 *
 * 重要：原版 zhu 系列骨骼在 Cocos 中渲染时 angle=0 视觉朝下（spine 与 Cocos 的
 * y 轴翻转方向所致，已实测确认——旧版物理代码 angle=0 向屏幕下方跑恰好头朝前）。
 * 因此这里的映射相对"头朝上"的直觉整体取对角，保证移动方向 = 视觉朝向。
 */
export function getDirectionByAngle(angle: number): Dir {
    const a = ((Math.round(angle / 45) * 45) % 360 + 360) % 360;
    switch (a) {
        case 0: return Dir.Down;
        case 45: return Dir.RightDown;
        case 90: return Dir.Right;
        case 135: return Dir.RightUp;
        case 180: return Dir.Up;
        case 225: return Dir.LeftUp;
        case 270: return Dir.Left;
        case 315: return Dir.LeftDown;
    }
    return Dir.Down;
}

/**
 * 方向 -> 格子增量（对齐原版 getMapOffset：x=列增量，y=行增量）
 */
export function getMapOffset(dir: Dir): math.Vec2 {
    switch (dir) {
        case Dir.Up: return math.v2(0, -1);
        case Dir.Down: return math.v2(0, 1);
        case Dir.Left: return math.v2(-1, 0);
        case Dir.Right: return math.v2(1, 0);
        case Dir.LeftUp: return math.v2(-1, -1);
        case Dir.LeftDown: return math.v2(-1, 1);
        case Dir.RightDown: return math.v2(1, 1);
        case Dir.RightUp: return math.v2(1, -1);
    }
    return math.v2();
}

/**
 * 方向 -> 局部坐标增量（对齐原版 getGameOffset，y 向上为正）
 */
export function getGameOffset(dir: Dir): math.Vec2 {
    switch (dir) {
        case Dir.Up: return math.v2(0, 1);
        case Dir.Down: return math.v2(0, -1);
        case Dir.Left: return math.v2(-1, 0);
        case Dir.Right: return math.v2(1, 0);
        case Dir.LeftUp: return math.v2(-1, 1);
        case Dir.LeftDown: return math.v2(-1, -1);
        case Dir.RightDown: return math.v2(1, -1);
        case Dir.RightUp: return math.v2(1, 1);
    }
    return math.v2();
}

/**
 * 跑猪棋盘网格。
 *
 * 对齐原版 Level-22095_animalMix 的数据结构：
 * - mapData 占用表（0 空 / 1 动物占用）
 * - 点击瞬间一次性算好整条路径（getMovePath），移动只是沿格心的补间动画
 * - 全部玩法判定均为离散计算，不依赖物理引擎
 */
export class Grid {
    public cols: number;
    public rows: number;
    public cellSize: number;
    public originX: number;
    public originY: number;

    /** 占用表 [row][col] */
    private mapData: number[][] = [];

    constructor(cols: number, rows: number, cellSize: number, originX: number, originY: number) {
        this.cols = cols;
        this.rows = rows;
        this.cellSize = cellSize;
        this.originX = originX;
        this.originY = originY;
        this.mapData = this.make2DArray(rows, cols, CellState.Empty);
    }

    /**
     * 重置占用（加载新关卡时）
     */
    public reset() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                this.mapData[r][c] = CellState.Empty;
            }
        }
    }

    public make2DArray(rows: number, cols: number, value: number): number[][] {
        const arr: number[][] = [];
        for (let r = 0; r < rows; r++) {
            arr[r] = new Array<number>(cols).fill(value);
        }
        return arr;
    }

    /**
     * 格子是否在棋盘内（对齐原版 isInRange）
     */
    public inRange(col: number, row: number): boolean {
        return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
    }

    /**
     * 是否边缘格（对齐原版 isOnTheEdge：出界逃跑的终点判定）
     */
    public onTheEdge(col: number, row: number): boolean {
        return col == 0 || col == this.cols - 1 || row == 0 || row == this.rows - 1;
    }

    /**
     * 格心 -> 棋盘节点局部坐标
     */
    public cellToLocal(col: number, row: number): math.Vec2 {
        return math.v2(this.originX + col * this.cellSize, this.originY - row * this.cellSize);
    }

    /**
     * 局部坐标 -> 最近格子（不保证在棋盘内）
     */
    public localToCell(x: number, y: number): Cell {
        return {
            col: Math.round((x - this.originX) / this.cellSize),
            row: Math.round((this.originY - y) / this.cellSize),
        };
    }

    /**
     * 局部坐标 -> 最近合法格（越界时收敛到棋盘内）
     */
    public localToCellClamped(x: number, y: number): Cell {
        const cell = this.localToCell(x, y);
        cell.col = Math.min(this.cols - 1, Math.max(0, cell.col));
        cell.row = Math.min(this.rows - 1, Math.max(0, cell.row));
        return cell;
    }

    public getCellState(col: number, row: number): number {
        if (!this.inRange(col, row)) {
            return CellState.Empty;
        }
        return this.mapData[row][col];
    }

    public setCellState(col: number, row: number, state: CellState) {
        if (!this.inRange(col, row)) {
            return;
        }
        this.mapData[row][col] = state;
    }

    /**
     * 从 head 格沿方向计算整条移动路径（对齐原版 getMovePath）。
     *
     * 逐格探测：越界即停；占用即停。返回路径不含起点。
     */
    public getMovePath(headCol: number, headRow: number, dir: Dir): Array<Cell> {
        const offset = getMapOffset(dir);
        let col = headCol + offset.x;
        let row = headRow + offset.y;
        const path: Array<Cell> = [];
        while (this.inRange(col, row)) {
            if (this.getCellState(col, row) != CellState.Empty) {
                break;
            }
            path.push({col, row});
            col += offset.x;
            row += offset.y;
        }
        return path;
    }

    /**
     * 头格沿方向前进一格（撞晕判定用，对齐原版 checkFaceItem 的取格方式）
     */
    public nextCell(headCol: number, headRow: number, dir: Dir): Cell {
        const offset = getMapOffset(dir);
        return {col: headCol + offset.x, row: headRow + offset.y};
    }
}
