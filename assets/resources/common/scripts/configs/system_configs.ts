import {game} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

interface SystemOption {
    enableMusic: boolean;       // 背景音乐开关
    enableEffect: boolean;      // 游戏音效开关
    enableVibrate: boolean;     // 震动开关
    targetFrameRate: number;    // 目标帧率（60 / 30）
}

const DEFAULTS: SystemOption = {
    enableMusic: true,
    enableEffect: true,
    enableVibrate: true,
    targetFrameRate: 60,
};

export default class SystemSetting extends Singleton<SystemSetting>() {
    private _options: SystemOption = {...DEFAULTS};

    protected constructor() {
        super();
    }

    public get options() {
        return this._options;
    }

    public setAudio(enableMusic: boolean, enableEffect: boolean) {
        this._options.enableMusic = enableMusic;
        this._options.enableEffect = enableEffect;
        this.saveConfig();
    }

    public enableMusic(enable: boolean) {
        this._options.enableMusic = enable;
        this.saveConfig();
    }

    public enableEffect(enable: boolean) {
        this._options.enableEffect = enable;
        this.saveConfig();
    }

    public enableVibrate(enable: boolean) {
        this._options.enableVibrate = enable;
        this.saveConfig();
    }

    /** 设置目标帧率并立即应用 */
    public setTargetFrameRate(fps: number) {
        this._options.targetFrameRate = fps;
        this.applyGraphics();
        this.saveConfig();
    }

    /** 把图形相关设置应用到引擎（启动时调用一次） */
    public applyGraphics() {
        game.frameRate = this._options.targetFrameRate;
    }

    // 加载配置：整体读取 + 逐字段合并默认值（老档缺新字段不丢失默认行为）
    public loadConfig(): boolean {
        const data = IntegrationPlatform.instance.getStorage('system_setting');
        if (data == null || typeof data !== 'object') {
            return false;
        }

        this._options = {...DEFAULTS, ...data};
        this.applyGraphics();
        return true;
    }

    // 保存配置
    public saveConfig() {
        IntegrationPlatform.instance.setStorage('system_setting', this._options);
    }
}
