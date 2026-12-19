import {_decorator, Component, error, Label, Node, Sprite, SpriteFrame} from 'cc';

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {
    PropConfig,
    PropGetWay,
    PropId,
    PropIdToCnName,
    PropIdToName,
    PropName
} from "db://assets/resources/common/scripts/configs/prop_list";

const {ccclass, property} = _decorator;

// 加号：分享到群
// 摄像机：观看视频广告
// 免费： 每天免费赠送。

@ccclass('prop_button')
export class PropButton extends Component {
    @property({
        tooltip: '名字',
        type: Label,
    })
    labelName: Label = null;

    @property({
        tooltip: '图标',
        type: Sprite,
    })
    imageIcon: Sprite = null;

    @property({
        tooltip: '免费标志',
        type: Node,
    })
    flagFree: Node = null;

    @property({
        tooltip: '观看视频广告标志',
        type: Node,
    })
    flagCamera: Node = null;

    @property({
        tooltip: '分享到群组标志',
        type: Node,
    })
    flagShare: Node = null;

    private _useCount: number = 0; // 使用次数

    private _haveBUFF: boolean = false; // 是否有BUFF
    private _buffTime: number = 0;      // BUFF时间

    private _propName: PropName = PropName.Invalid;  // 道具名
    private _propId: PropId = PropId.Invalid;    // 道具ID
    private _propGetWay: PropGetWay = PropGetWay.UseScore;  // 道具获取方式

    public get propName(): PropName {
        return this._propName;
    }

    public get propId(): PropId {
        return this._propId;
    }

    public get propGetWay(): PropGetWay {
        return this._propGetWay;
    }

    public enableBUFF(enable: boolean, time: number) {
        this._haveBUFF = enable;
        this._buffTime = time;
    }

    /**
     * 设置道具类型
     * @param cfg 配置
     */
    public async setProp(cfg: PropConfig) {
        this._propId = cfg.propId;
        this._propName = PropIdToName(cfg.propId);

        this.labelName.string = PropIdToCnName(cfg.propId);

        if (cfg.propId != PropId.Invalid) {
            this.node.active = true;
            await this.loadIconImage();

            this.updatePropCount(cfg.getWay, cfg.count);
        } else {
            this.node.active = false;
        }
    }

    /**
     * 更新道具参数
     * @param getWay 获得方式
     * @param count 可使用的次数
     */
    protected updatePropCount(getWay: PropGetWay, count: number) {
        this._useCount = count;
        this._propGetWay = getWay;

        if (this.flagFree) {
            this.flagFree.active = false;
        }
        if (this.flagCamera) {
            this.flagCamera.active = false;
        }
        if (this.flagShare) {
            this.flagShare.active = false;
        }

        switch (getWay) {
            case PropGetWay.Free:
                if (this.flagFree) {
                    this.flagFree.active = true;
                }
                break
            case PropGetWay.ShareGroup:
                if (this.flagShare) {
                    this.flagShare.active = true;
                }
                break
            case PropGetWay.WatchVideo:
                if (this.flagCamera) {
                    this.flagCamera.active = true;
                }
                break
        }
    }

    /**
     * 加载图标的图片
     * @protected
     */
    protected async loadIconImage(bundleName: string = 'resources') {
        let [spriteFrame, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "common/textures/props/prop_" + this._propId.toString() + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load prop icon sprite frame failed, err:' + err);
            return false;
        }

        this.imageIcon.spriteFrame = spriteFrame;

        return true;
    }

    protected start() {
        this.updatePropCount(PropGetWay.WatchVideo, 1);
    }

    /**
     * 更新标签
     * @protected
     */
    public updateFlag() {
        switch (this._propGetWay) {
            case PropGetWay.ShareGroup:
                if (this._useCount <= 0) {
                    if (this.flagShare) {
                        this.flagShare.active = false;
                    }
                    if (this.flagCamera) {
                        this.flagCamera.active = true;
                    }
                    this._propGetWay = PropGetWay.WatchVideo;
                }
                break
            case PropGetWay.WatchVideo:
                break
            case PropGetWay.UseScore:
                break
            case PropGetWay.Free:
                if (this._useCount <= 0) {
                    if (this.flagFree) {
                        this.flagFree.active = false;
                    }
                    if (this.flagCamera) {
                        this.flagCamera.active = true;
                    }
                    this._propGetWay = PropGetWay.WatchVideo;
                }
                break
        }
    }

    /**
     * 更新使用的次数
     * @protected
     */
    public updateUseCount() {
        if (this._useCount > 0) {
            --this._useCount;
        }
    }

    /**
     * 启动BUFF定时器
     * @protected
     */
    protected startBUFFTimer(countTime: number) {
        this._buffTime = countTime;
        this.schedule(this.handleSchedule, 1, countTime - 1, 1);
    }

    protected stopBUFFTimer() {
        this.unschedule(this.handleSchedule);
    }

    protected handleSchedule() {
        if (this._buffTime > 0) {
            --this._buffTime;
        } else {
            this.stopBUFFTimer();
        }
    }

    /**
     * 按钮回调方法 - 点击按钮
     * @protected
     */
    protected async handleUseProp() {
        // console.log('PropButton.handleUseProp')
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        this.node.parent.emit('use-prop', this);
    }
}
