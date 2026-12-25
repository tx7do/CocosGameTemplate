/**
 * GoWind UBA 埋点配置。
 * 模板默认关闭（enabled=false 且字段留空）；填写 endpoint / appId / appSecret 并设 enabled=true 后自动启用。
 */
export interface IUbaAnalyticsConfig {
    enabled: boolean;
    endpoint: string;
    appId: string;
    appSecret: string;
    path?: string;
    batchSize?: number;
    flushInterval?: number;
    maxRetries?: number;
    timeout?: number;
    retryBaseDelay?: number;
    debug?: boolean;
}

export const UBA_CONFIG: IUbaAnalyticsConfig = {
    enabled: false,
    endpoint: '',
    appId: '',
    appSecret: '',
    path: '/uba/v1/report',
    batchSize: 20,
    flushInterval: 5000,
    maxRetries: 3,
    timeout: 8000,
    retryBaseDelay: 1000,
    debug: false,
};
