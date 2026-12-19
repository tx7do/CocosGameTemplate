/**
 * 事件类型
 */
export enum EventType {
    EnterStage = 'enter_stage', // 进入关卡， 进入关卡时。
    OverStage = 'over_stage',   // 闯关失败， 闯关失败时弹窗。
    ExitStage = 'exit_stage',   // 退出关卡，展示闯关成功时/暂停时返回首页。
    ShowAd = 'show_ad',         // 显示激励广告
}


/**
 * 广告出现时机
 */
export enum AdOpportunity {
    Invalid = '',

    Undo = '撤回',
    Hint = '提示',
    AddTimes = '加时',
    Flip = '翻转',
    FlyAway = '飞走',
    Ufo = 'UFO',
    DoubleReward = '双倍领取',
    Resurgence = '复活',
    UnlockSideGame = '解锁支线',
    SkipStage = '跳过关卡',
}

/**
 * 广告类型
 */
export enum AdType {
    RewardedVideoAd = '激励视频',   // 激励视频广告
    InterstitialAd = '插屏',      // 插屏广告
    GridAd = '格子',              // 格子广告
    CustomAd = '原生模板',          // 原生模板广告
    BannerAd = '横幅',            // banner 广告
}

/**
 * 上报事件的基类
 */
export interface IReportEvent {

}


/**
 * 进入关卡事件
 */
export interface EnterStageEvent extends IReportEvent {
    stage: string;          // 大关-小关，比如：主线01-1
    new_user: string;       // 新老用户，比如：新用户/老用户
    stage_times: number;    // 今天第几次闯关
}

/**
 * 闯关失败事件
 */
export interface OverStageEvent extends IReportEvent {
    stage: string;          // 大关-小关，比如：主线01-1
    over_times: number;     // 本局第几次失败
    stage_progress: number; // (已经消除动物数/总动物数)*1000
    new_user: string;       // 新老用户，比如：新用户/老用户
    stage_times: number;    // 今天第几次闯关
}

/**
 * 退出关卡事件
 */
export interface ExitStageEvent extends IReportEvent {
    stage: string;              // 大关-小关，比如：主线01-1
    new_user: string;           // 新老用户, 新用户/老用户

    stage_progress: number;     // (已经消除动物数/总动物数)*1000
    easy_bricks: number;        // 初始相邻牌数
    pass_stage: boolean;        // 有无通关
    duration: number;           // 进入关卡到退出关卡的秒数

    stage_times: number;        // 今天第几次闯关
    over_times: number;         // 本局第几次失败
    ad_times: number;           // 在本关卡观看的总的广告次数

    shuffle_times: number;      // 重新洗牌次数
    respawn_times: number;      // 重新生成次数
    resurrect_times: number;    // 复活次数

    prompt_times: number;       // 提示道具使用次数
    back_times: number;         // 撤回道具使用次数
    extra_time_times: number;   // 加时道具使用次数
    turn_times: number;         // 翻转道具使用次数
    fly_away_times: number;     // 飞走道具使用次数
    ufo_times: number;          // UFO 道具使用次数
}

/**
 * 显示激励广告事件
 */
export interface ShowAdEvent extends IReportEvent {
    stage: string;              // 大关-小关，比如：主线01-1
    new_user: string;           // 新老用户, 新用户/老用户
    ad_type: string;            // 广告类型
    opportunity: AdOpportunity; // 广告出现时机
}
