import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

/**
 * 通用存档系统（对标 Unity 版 SaveSystem 契约）：
 * - 多槽位：按命名空间开槽（SaveSystem.slot('player', ...)），底层每个槽位独立 storage key
 * - 原子写 + 双份冗余：每次保存写 主键 + 备份键 两个独立 key（storage 单 key 写入本身原子），
 *   读取时主键损坏自动用备份键恢复并写回主键
 * - 版本迁移：存档带版本号落盘，读取时按注册的迁移链逐级升级到最新版
 *
 * storage 值为 JSON+encodeURIComponent 编码（IntegrationPlatform 封装），
 * 单 key 损坏表现为解析失败/结构缺失，用信封校验（v + data）识别。
 */

interface SaveEnvelope {
    /** 存档版本号 */
    v: number;
    /** 最后保存时间戳（ms） */
    t: number;
    /** 业务数据 */
    data: any;
}

export interface SaveSlotOptions {
    /** 存档最新版本号，默认 1 */
    version?: number;
    /**
     * 迁移链：key = 目标版本号，value = 把上一版本数据升级到该版本的函数。
     * 例：{2: (d) => ({...d, newField: 0})} 表示 v1 → v2。
     */
    migrations?: Record<number, (data: any) => any>;
}

export class SaveSlot {
    private readonly _mainKey: string;
    private readonly _backupKey: string;
    private readonly _version: number;
    private readonly _migrations: Record<number, (data: any) => any>;

    constructor(name: string, opts: SaveSlotOptions = {}) {
        this._mainKey = `save_slot_${name}`;
        this._backupKey = `save_slot_${name}_bak`;
        this._version = opts.version ?? 1;
        this._migrations = opts.migrations ?? {};
    }

    /**
     * 读槽位：主键 → 备份键 → 默认值；迁移后自动写回
     */
    load(fallback: any): any {
        let env = this.readKey(this._mainKey);
        let fromBackup = false;
        if (env == null) {
            env = this.readKey(this._backupKey);
            fromBackup = env != null;
        }
        if (env == null) {
            return fallback;
        }

        const data = this.migrate(env);
        if (fromBackup || data.migrated) {
            // 备份恢复 / 版本升级后立即写回，保持双份一致
            this.save(data.data);
        }
        return data.data;
    }

    /**
     * 写槽位：主键 + 备份键双写（编码由 IntegrationPlatform 统一处理）
     */
    save(data: any) {
        const env: SaveEnvelope = {v: this._version, t: Date.now(), data};
        IntegrationPlatform.instance.setStorage(this._mainKey, env);
        IntegrationPlatform.instance.setStorage(this._backupKey, env);
    }

    /**
     * 清空槽位（主键 + 备份键）
     */
    clear() {
        IntegrationPlatform.instance.setStorage(this._mainKey, '');
        IntegrationPlatform.instance.setStorage(this._backupKey, '');
    }

    /** 读单个 key 并做信封校验；缺失/损坏返回 null */
    private readKey(key: string): SaveEnvelope | null {
        const parsed = IntegrationPlatform.instance.getStorage(key);
        if (parsed == null || typeof parsed !== 'object' || typeof parsed.v !== 'number' || !('data' in parsed)) {
            return null;
        }
        return parsed as SaveEnvelope;
    }

    /** 沿迁移链升级到最新版本；返回数据与是否发生了迁移 */
    private migrate(env: SaveEnvelope): {data: any; migrated: boolean} {
        let v = env.v;
        let data = env.data;
        let migrated = false;

        while (v < this._version) {
            const next = v + 1;
            const step = this._migrations[next];
            if (step == null) {
                // 没有注册迁移步骤：视为结构兼容，直接提升版本号
                migrated = true;
                break;
            }
            data = step(data);
            v = next;
            migrated = true;
        }

        return {data, migrated};
    }
}

/**
 * 存档系统入口。
 * 用法：
 *   const slot = SaveSystem.instance.slot('player', {version: 2, migrations: {...}});
 *   const data = slot.load({gold: 0});
 *   slot.save({...data, gold: 10});
 */
export class SaveSystem extends Singleton<SaveSystem>() {
    private _slots: Map<string, SaveSlot> = new Map();

    protected constructor() {
        super();
    }

    /**
     * 打开（或复用）一个存档槽位
     * @param name 命名空间（如 'player'、'settings'），对应 storage key 前缀
     */
    public slot(name: string, opts: SaveSlotOptions = {}): SaveSlot {
        if (!this._slots.has(name)) {
            this._slots.set(name, new SaveSlot(name, opts));
        }
        return this._slots.get(name)!;
    }
}
