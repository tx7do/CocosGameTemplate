import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

interface SystemOption {
    enableMusic: boolean;   // 背景音乐开关
    enableEffect: boolean;   // 游戏音效开关
}

export default class SystemSetting extends Singleton<SystemSetting>() {
    private _options: SystemOption = {enableEffect: true, enableMusic: true}

    protected constructor() {
        super();
        // this.loadConfig();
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

    // 加载配置
    public loadConfig(): boolean {
        const data = IntegrationPlatform.instance.getStorage('system_setting');
        if (data == null) {
            return false;
        }

        this._options = data;

        return true;
    }

    // 保存配置
    public saveConfig() {
        IntegrationPlatform.instance.setStorage('system_setting', this._options);
    }
}
