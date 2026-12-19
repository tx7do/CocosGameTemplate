import {JsonAsset} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";
import {eventBus} from "db://assets/resources/libs/utils/event_bus";

/**
 * 多语言：语言表放 resources/common/data/i18n/<lang>.json（扁平 key-value），
 * 缺 key 时回落默认语言，再缺回落 key 本身。
 * 切换语言持久化，并广播 'lang:changed'（界面监听后刷新文案）。
 */
export type Language = string;

const LANG_KEY = 'app_language';
const DEFAULT_LANG: Language = 'zh';

export class Localization extends Singleton<Localization>() {
    private _tables: Record<Language, Record<string, string>> = {};
    private _lang: Language = DEFAULT_LANG;
    private _inited = false;

    protected constructor() {
        super();
    }

    /**
     * 初始化：加载语言表（默认 zh + en）。在 lobby start 里 await 一次。
     */
    public async init(langs: Language[] = [DEFAULT_LANG, 'en']) {
        for (const lang of langs) {
            const [table, err] = await resLoader.asyncLoad<JsonAsset>('resources', `common/data/i18n/${lang}`, JsonAsset);
            if (err || !table) {
                console.warn(`[i18n] 语言表缺失: ${lang}`);
                continue;
            }
            this._tables[lang] = (table.json || table) as Record<string, string>;
        }
        this._lang = IntegrationPlatform.instance.getStorage(LANG_KEY) || DEFAULT_LANG;
        if (!this._tables[this._lang]) {
            this._lang = DEFAULT_LANG;
        }
        this._inited = true;
    }

    /** 翻译：{k} 占位符用 params 替换；未命中回落默认语言，再回落 key */
    public t(key: string, params?: Record<string, string | number>): string {
        let text = (this._inited && this._tables[this._lang]?.[key])
            ?? this._tables[DEFAULT_LANG]?.[key]
            ?? key;
        if (params) {
            for (const [k, v] of Object.entries(params)) {
                text = text.split(`{${k}}`).join(String(v));
            }
        }
        return text;
    }

    public get language(): Language {
        return this._lang;
    }

    /** 切换语言（持久化 + 广播 lang:changed） */
    public setLanguage(lang: Language) {
        if (!this._tables[lang] || lang === this._lang) {
            return;
        }
        this._lang = lang;
        IntegrationPlatform.instance.setStorage(LANG_KEY, lang);
        eventBus.emit('lang:changed', lang);
    }
}

export const localization = Localization.instance;
