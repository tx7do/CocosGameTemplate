import {assetManager} from "cc";

/**
 * 缓存清理（设置面板「清理缓存」用）：
 * 清除已加载/已缓存的**游戏 bundle**（远程 bundle 下载与本地缓存引用），
 * 保留引擎内置与主资源包。清掉后下次进入游戏会重新拉取最新版本。
 */
const PRESERVE = ['main', 'internal', 'resources', 'start-scene'];

export class CacheUtils {
    /** 清除游戏 bundle 缓存；返回被清理的 bundle 名列表 */
    public static clearGameBundles(): string[] {
        const cleared: string[] = [];
        const bundles = (assetManager as any).bundles as Map<string, any>;
        if (!bundles || typeof bundles.entries !== 'function') {
            return cleared;
        }
        for (const [name, bundle] of Array.from(bundles.entries())) {
            if (PRESERVE.includes(name)) {
                continue;
            }
            (assetManager as any).removeBundle(bundle);
            cleared.push(name);
        }
        return cleared;
    }
}
