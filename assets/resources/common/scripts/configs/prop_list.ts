/**
 * 道具按钮个数
 */
export const PropButtonCount = 4;

/**
 * 道具类型名
 */
export enum PropName {
    Invalid = '',

    Hint = 'hint',              // 提示
    Undo = 'undo',              // 撤销
    Flip = 'flip',              // 翻转
    FlyAway = 'fly_away',       // 飞走
    AddTimes = 'add_time',      // 加时
    Ufo = 'ufo',                // UFO
    Resurrect = 'resurrect',    // 复活
}

/**
 * 道具中文名
 */
export enum PropCnName {
    Invalid = '',

    Hint = '提 示',           // 提示
    Undo = '撤 销',           // 撤销
    Flip = '翻 转',           // 翻转
    FlyAway = '飞 走',        // 飞走
    AddTimes = '加 时',       // 加时
    Ufo = 'UFO',             // UFO
    Resurrect = '复 活',      // 复活
}

/**
 * 道具ID
 */
export enum PropId {
    Invalid = -1,

    Undo = 1,           // 撤销
    Flip = 2,           // 翻转
    Hint = 3,           // 提示
    AddTimes = 4,       // 加时
    Ufo = 5,            // UFO
    FlyAway = 6,        // 飞走
    Resurrect = 7,      // 复活
}

/**
 * 转换
 */
export function PropIdToName(propId: PropId): PropName {
    switch (propId) {
        case PropId.Undo:
            return PropName.Undo;
        case PropId.Flip:
            return PropName.Flip;
        case PropId.Hint:
            return PropName.Hint;
        case PropId.AddTimes:
            return PropName.AddTimes;
        case PropId.Ufo:
            return PropName.Ufo;
        case PropId.FlyAway:
            return PropName.FlyAway;
        case PropId.Resurrect:
            return PropName.Resurrect;
        default:
            return PropName.Invalid;
    }
}

export function PropIdToCnName(propId: PropId): PropCnName {
    switch (propId) {
        case PropId.Undo:
            return PropCnName.Undo;
        case PropId.Flip:
            return PropCnName.Flip;
        case PropId.Hint:
            return PropCnName.Hint;
        case PropId.AddTimes:
            return PropCnName.AddTimes;
        case PropId.Ufo:
            return PropCnName.Ufo;
        case PropId.FlyAway:
            return PropCnName.FlyAway;
        case PropId.Resurrect:
            return PropCnName.Resurrect;
        default:
            return PropCnName.Invalid;
    }
}

/**
 * 道具获取方法
 */
export enum PropGetWay {
    ShareGroup, // 分享到群组
    WatchVideo, // 观看视频广告
    UseScore,   // 使用积分购买
    Free,       // 免费使用
}

/**
 * 道具配置
 */
export interface PropConfig {
    propId: PropId      // 道具ID
    getWay: PropGetWay  // 道具使用方式
    count: number       // 道具使用次数
}

export type PropConfigArray = Array<PropConfig>;
