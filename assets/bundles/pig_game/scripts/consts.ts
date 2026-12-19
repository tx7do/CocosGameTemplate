/**
 * 资源包名
 */
export const BUNDLE_NAME: string = 'pig_game';

/**
 * 游戏名
 */
export const GAME_NAME: string = BUNDLE_NAME;

/**
 * 角色名
 */
export enum NodeName {
    Wall = 'wall',          // 围栏（网格化后仅作视觉兜底，不再参与判定）
    Animal = 'animal',      // 动物
    Volcano = 'volcano',    // 火山
    Fire = 'fire',          // 火山喷发的火焰
    Predator = 'predator',  // 捕食者
    Key = 'key',            // 钥匙
}

/**
 * 网格默认配置（与棋盘 750x955 匹配：7x9 格，格心距 100，四周等边距）
 */
export const GRID_COLS = 7;
export const GRID_ROWS = 9;
export const GRID_CELL_SIZE = 100;

/**
 * 格 (0,0) 的中心在棋盘节点局部坐标系中的位置（棋盘节点中心为原点）
 */
export const GRID_ORIGIN_X = -((GRID_COLS - 1) / 2) * GRID_CELL_SIZE;   // -300
export const GRID_ORIGIN_Y = ((GRID_ROWS - 1) / 2) * GRID_CELL_SIZE;    // +400

/**
 * 动物奔跑速度（像素/秒），对齐原版 animalMix
 */
export const RUN_SPEED = 1200;

/**
 * 动物体型系数：渲染高度 = 格子边长 x 该系数。
 * 旧版素材观感约 1.4~1.5 倍格高（原版棋盘上猪占头+身两格），故默认 1.45。
 */
export const ANIMAL_SIZE_FACTOR = 1.45;

/**
 * 冲出棋盘的距离（像素），对齐原版 goOut
 */
export const RUN_OUT_DISTANCE = 500;
