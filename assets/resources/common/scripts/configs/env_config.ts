/**
 * 运行环境配置
 *
 * 当前环境在发版前改 CURRENT_ENV；CDN 地址与构建面板的「服务器地址」保持一致
 * （远程 bundle 与版本清单都从 CDN 拉取）。
 * dev 环境不配 CDN：bundle 全走本地（主包 / 本地 bundle），方便日常开发。
 */
export type RuntimeEnv = 'dev' | 'test' | 'prod';

export const CURRENT_ENV: RuntimeEnv = 'dev';

export interface IEnvConfig {
    /** 资源 CDN 根地址（远程 bundle 与版本清单的拉取基址），空 = 全本地 */
    cdn: string;
}

export const ENV_MAP: Record<RuntimeEnv, IEnvConfig> = {
    dev: {cdn: ''},
    test: {cdn: 'https://test-cdn.example.com'},
    prod: {cdn: 'https://cdn.example.com'},
};

export const ENV_CONFIG: IEnvConfig = ENV_MAP[CURRENT_ENV];
