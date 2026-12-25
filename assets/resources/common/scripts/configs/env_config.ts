import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

/**
 * 运行环境配置
 *
 * 生效环境 = 本机覆盖（storage，见 setRuntimeEnv）> CURRENT_ENV（仓库默认）。
 * dev 环境不配 CDN：bundle 全走本地，方便日常开发；test/prod 必须配 CDN。
 * 切换环境后需要重启（或重载脚本）才生效。
 */
export type RuntimeEnv = 'dev' | 'test' | 'prod';

export const CURRENT_ENV: RuntimeEnv = 'dev';

const ENV_KEY = 'runtime_env';

export interface IEnvConfig {
    /** 资源 CDN 根地址（远程 bundle 与版本清单的拉取基址），空 = 全本地 */
    cdn: string;
}

export const ENV_MAP: Record<RuntimeEnv, IEnvConfig> = {
    dev: {cdn: ''},
    test: {cdn: 'https://test-cdn.example.com'},
    prod: {cdn: 'https://cdn.example.com'},
};

/**
 * 当前生效环境：本机覆盖优先（调试时切环境用），否则仓库默认。
 */
export function getEnv(): RuntimeEnv {
    try {
        const saved = IntegrationPlatform.instance.getStorage(ENV_KEY);
        if (saved && ENV_MAP[saved as RuntimeEnv]) {
            return saved as RuntimeEnv;
        }
    } catch (e) {
        // storage 不可用时回落仓库默认
    }
    return CURRENT_ENV;
}

/**
 * 切换环境（写入本机覆盖，重启/重载脚本后生效）。
 * setRuntimeEnv(CURRENT_ENV) 即清除覆盖、回到仓库默认。
 */
export function setRuntimeEnv(env: RuntimeEnv) {
    if (env === CURRENT_ENV) {
        IntegrationPlatform.instance.setStorage(ENV_KEY, null);
        return;
    }
    IntegrationPlatform.instance.setStorage(ENV_KEY, env);
}

/** 当前生效环境的配置 */
export function getEnvConfig(): IEnvConfig {
    return ENV_MAP[getEnv()];
}

/** 兼容旧引用（编译期常量，等同 ENV_MAP[CURRENT_ENV]） */
export const ENV_CONFIG: IEnvConfig = ENV_MAP[CURRENT_ENV];
