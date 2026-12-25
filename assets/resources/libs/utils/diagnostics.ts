import {assetManager, director, game, Label, Node, sys, UITransform, view} from "cc";

import {Singleton} from "db://assets/resources/libs/utils/singleton";
import {getEnv, getEnvConfig} from "db://assets/resources/common/scripts/configs/env_config";

export interface DiagnosticItem {
    name: string;
    ok: boolean;
    detail: string;
}

/**
 * 运行时诊断（P3）：启动或排查问题时调用 Diagnostics.instance.run()，
 * 返回逐项体检结果并输出到控制台。
 * 检查项：环境配置 / storage 读写 / 引擎状态 / 已加载 bundle / 远端清单可达性（配了 CDN 才查）。
 */
export class Diagnostics extends Singleton<Diagnostics>() {
    protected constructor() {
        super();
    }

    public async run(): Promise<DiagnosticItem[]> {
        const items: DiagnosticItem[] = [];

        // 1. 引擎基本状态
        items.push({
            name: '引擎',
            ok: Number(game.frameRate) > 0,
            detail: `frameRate=${game.frameRate}, language=${sys.language}`,
        });

        // 2. 环境
        const env = getEnv();
        const conf = getEnvConfig();
        items.push({
            name: '环境',
            ok: true,
            detail: env === 'dev' ? `dev（全本地，无 CDN）` : `${env}, cdn=${conf.cdn}`,
        });

        // 3. storage 读写往返
        const storageItem = await this.checkStorage();
        items.push(storageItem);

        // 4. 当前场景
        const scene = director.getScene();
        items.push({
            name: '当前场景',
            ok: scene != null,
            detail: scene ? scene.name : '无',
        });

        // 5. 已加载 bundle
        const loaded: string[] = [];
        const bundles = (assetManager as any).bundles;
        if (bundles && typeof bundles.forEach === 'function') {
            bundles.forEach((_b: any, name: string) => loaded.push(name));
        } else if (bundles) {
            loaded.push(...Object.keys(bundles));
        }
        items.push({
            name: '已加载 bundle',
            ok: loaded.length > 0,
            detail: loaded.join(', ') || '无',
        });

        // 6. 远端清单可达性（配了 CDN 才查）
        if (conf.cdn) {
            items.push(await this.checkRemoteManifest(conf.cdn));
        }

        const failed = items.filter((i) => !i.ok);
        console.log(`[诊断] ${items.length - failed.length}/${items.length} 项通过`);
        for (const i of items) {
            console.log(`  ${i.ok ? '✓' : '×'} ${i.name}: ${i.detail}`);
        }
        return items;
    }

    /**
     * 诊断面板：跑完体检把结果渲染到 parent 上（点面板任意处关闭）。
     * 适合真机排查时挂到当前场景的 Canvas 上调一下。
     */
    public showPanel(parent: Node) {
        this.run().then((items) => {
            if (!parent || !parent.isValid) {
                return;
            }
            const panel = new Node('diagnostics_panel');
            const panelUi = panel.addComponent(UITransform);
            const size = view.getVisibleSize();
            panelUi.setContentSize(size.width, size.height);
            parent.addChild(panel);

            const passed = items.filter((i) => i.ok).length;
            const title = new Node('title');
            const titleLabel = title.addComponent(Label);
            titleLabel.string = `诊断 ${passed}/${items.length} 通过（点按关闭）`;
            titleLabel.fontSize = 30;
            titleLabel.lineHeight = 38;
            title.setPosition(0, 420, 0);
            panel.addChild(title);

            let y = 320;
            for (const item of items) {
                const node = new Node('item');
                const label = node.addComponent(Label);
                label.string = `${item.ok ? '✓' : '×'} ${item.name}: ${item.detail}`.slice(0, 60);
                label.fontSize = 22;
                label.lineHeight = 28;
                node.setPosition(0, y, 0);
                panel.addChild(node);
                y -= 56;
            }

            panel.on(Node.EventType.TOUCH_END, () => {
                if (panel.isValid) {
                    panel.destroy();
                }
            }, this);
        });
    }

    private async checkStorage(): Promise<DiagnosticItem> {
        try {
            const key = '__diagnostics_probe__';
            sys.localStorage.setItem(key, 'ok');
            const ok = sys.localStorage.getItem(key) === 'ok';
            sys.localStorage.removeItem(key);
            return {name: 'storage 读写', ok, detail: ok ? '正常' : '写入后读不到'};
        } catch (e: any) {
            return {name: 'storage 读写', ok: false, detail: e?.message || String(e)};
        }
    }

    private checkRemoteManifest(cdn: string): Promise<DiagnosticItem> {
        return new Promise((resolve) => {
            const timer = setTimeout(() => resolve({name: '远端清单', ok: false, detail: `超时（${cdn}/manifest.json）`}), 5000);
            assetManager.loadRemote<any>(`${cdn}/manifest.json`, (err, content) => {
                clearTimeout(timer);
                if (err || !content) {
                    resolve({name: '远端清单', ok: false, detail: `不可达（${cdn}/manifest.json）`});
                } else {
                    resolve({name: '远端清单', ok: true, detail: `${Object.keys(content.bundles || {}).length} 个 bundle`});
                }
            });
        });
    }
}
