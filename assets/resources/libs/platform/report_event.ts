/**
 * 事件类型（模板版：仅保留通用骨架，业务事件按需自行扩展）
 */
export enum EventType {
    ShowAd = 'show_ad',         // 显示激励广告
}

/**
 * 上报事件的基类
 */
export interface IReportEvent {

}
