/**
 * 棋子数据（网格坐标，对齐原版编辑器导出格式 name_x_y_angle 的网格化版本）
 *
 * 动物: [类型, 列, 行, 朝向角度]
 * 角度 0 = 头朝上，45 度步进（对齐原版 getDirectionByAngle 语义）。
 */
export type AnimalData = [string, number, number, number];

/**
 * 火山: [类型, 列, 行]
 */
export type VolcanoData = [string, number, number];

/**
 * 捕食者: [类型, 列, 行, 巡逻速度(像素/秒), 巡逻路径(格坐标扁平行)]*
 * 巡逻路径为 [列1,行1, 列2,行2, ...]；为空时原地待机。
 */
export type PredatorData = [string, number, number, number, number[]];

/**
 * 锁笼: [类型, 锁编号(1-4), 钥匙列, 钥匙行, 笼列, 笼行, 笼宽(格), 笼高(格)]
 * 笼矩形内的动物开局被锁住（不可点击），收集对应编号钥匙后解锁。
 */
export type KeyCageData = [string, number, number, number, number, number, number, number];

/**
 * 棋盘数据
 */
export type GameBoard = Array<AnimalData | VolcanoData | PredatorData | KeyCageData>;

/**
 * 网格配置（缺省时使用 consts 默认值）
 */
export interface GridConfig {
    cols: number;
    rows: number;
    cellSize: number;
}

/**
 * 子关卡数据
 */
export interface SublevelData {
    id: number;             // 子关卡ID
    name?: string;          // 子关卡名
    version?: number;       // 版本号
    grid?: GridConfig;      // 网格配置
    board: GameBoard;       // 棋盘数据
}
