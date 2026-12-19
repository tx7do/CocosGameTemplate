import {_decorator, director, error, Label, log, math, Node, sp, Sprite, SpriteFrame, UITransform} from 'cc';

import {VirtualGridListBaseItem} from "db://assets/resources/libs/virtual_grid_list/virtual_grid_list_base_item";
import Toast from "db://assets/resources/common/scripts/widgets/toast";

import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {GetWay, SkinItem} from "db://assets/resources/common/scripts/configs/skin_list";
import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";

const {ccclass, property} = _decorator;

@ccclass('skin_item')
export class skin_item extends VirtualGridListBaseItem {
    @property({
        type: Node,
        tooltip: '蓝色背景'
    })
    protected background_1: Node = null;

    @property({
        type: Node,
        tooltip: '橙色背景'
    })
    protected background_2: Node = null;

    @property({
        type: Node,
        tooltip: '头像动画'
    })
    protected head: Node = null;

    @property({
        type: Node,
        tooltip: '已使用标识'
    })
    protected usedFlag: Node = null;

    @property({
        type: Node,
        tooltip: '使用按钮'
    })
    protected useButton: Node = null;

    @property({
        type: Node,
        tooltip: '购买按钮'
    })
    protected buyButton: Node = null;

    @property({
        type: Label,
        tooltip: '按钮文本'
    })
    protected labelButton: Label = null;

    @property({
        type: Label,
        tooltip: '皮肤名文本'
    })
    protected labelName: Label = null;

    private _skinId: number = null;
    private _getWay: GetWay = GetWay.DAILY_ATTENDANCE;
    private _price: number = 0;

    public get getWay() {
        return this._getWay;
    }

    public get price() {
        return this._price;
    }

    public get skinId() {
        return this._skinId;
    }

    start() {

    }

    onDestroy() {
        super.onDestroy();
        // this.node.targetOff();
    }

    async setData(id: number, name: string, head: string, getWay: GetWay, price?: number) {
        this._skinId = id;
        this._getWay = getWay;
        this._price = price || 0;

        this.labelName.string = name;

        this.usedFlag.active = this.background_1.active = (getWay === GetWay.PRESENT);
        this.buyButton.active = this.background_2.active = (getWay !== GetWay.PRESENT);

        if (UserDataManager.instance.hasSkin(id)) {
            this.usedFlag.active = false;
            this.buyButton.active = false;
            this.useButton.active = true;
        } else {
            this.usedFlag.active = false;
            this.buyButton.active = true;
            this.useButton.active = false;
        }

        if (UserDataManager.instance.currentSkinId == id) {
            this.usedFlag.active = true;
            this.useButton.active = false;
        }

        switch (getWay) {
            case GetWay.PRESENT:
                this.buyButton.active = false;
                if (UserDataManager.instance.currentSkinId !== id) {
                    this.usedFlag.active = false;
                    this.useButton.active = true;
                } else {
                    this.usedFlag.active = true;
                }
                break
            case GetWay.SCORE:
                this.labelButton.string = this._price.toString();
                break
            case GetWay.DAILY_ATTENDANCE:
                this.labelButton.string = '每日签到'
                break
            case GetWay.DAILY_CHALLENGE:
                this.labelButton.string = '每日挑战'
                break
            case GetWay.HALLOWEEN_CHALLENGE:
                this.labelButton.string = '万圣节挑战'
                break
        }

        await this.loadSpine(head);
    }

    // 加载猪头动画
    private async loadSpine(head: string, bundleName: string = 'resources') {
        let newSkeleton = this.head.getComponent(sp.Skeleton);

        let [skeletonData, err] = await resLoader.asyncLoad<sp.SkeletonData>(bundleName, "common/spine/heads/" + head, sp.SkeletonData);
        if (err) {
            error('load spine head failed, err:' + err);
            return false;
        }

        if (newSkeleton == null) {
            newSkeleton = this.head.addComponent(sp.Skeleton);
            newSkeleton.skeletonData = skeletonData;
            newSkeleton.premultipliedAlpha = false;
            newSkeleton.animation = 'animation'
            newSkeleton.node.getComponent(UITransform).width = 135;
            newSkeleton.node.getComponent(UITransform).height = 135;
            newSkeleton.node.getComponent(UITransform).anchorPoint = math.v2(0.5, 0)
            newSkeleton.node.scale = math.v3(0.40, 0.40, 1);
        } else {
            newSkeleton.skeletonData = skeletonData;
        }

        return true;
    }

    // 加载猪头图片
    private async loadSprite(head: string, bundleName: string = 'resources') {
        const oldSprite = this.head.getComponent(Sprite)
        if (oldSprite) {
            oldSprite.destroy()
        }

        let [asset, err] = await resLoader.asyncLoad<SpriteFrame>(bundleName, "textures/heads/" + head + '/spriteFrame', SpriteFrame);
        if (err) {
            error('load sprite head failed, err:' + err);
            return false;
        }

        let newSprite = this.head.addComponent(Sprite);
        newSprite.spriteFrame = asset;
        newSprite.node.getComponent(UITransform).width = 135;
        newSprite.node.getComponent(UITransform).height = 135;

        return true;
    }

    /**
     * 点击触发选择事件
     */
    async onSelect() {
        log('select _' + this.getItemIndex);
        this.updateSelectionStatus();
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
    }

    onUnselect() {
        log('unselect _' + this.getItemIndex);
        this.updateSelectionStatus();
    }

    async dataChanged() {
        super.dataChanged();

        const data = this.data as SkinItem;
        await this.setData(data.id, data.name, data.head, data.getWay, data.price);

        this.updateSelectionStatus();
    }

    updateSelectionStatus() {
    }

    /**
     * 点击按钮回调 - 使用道具
     */
    async handleUse() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);

        if (!UserDataManager.instance.hasSkin(this.skinId) && this.getWay != GetWay.PRESENT) {
            await Toast.show('您还未购买该款皮肤哦。');
            return;
        }

        if (UserDataManager.instance.currentSkinId == this.skinId) {
            await Toast.show('您早已经穿戴上了该款皮肤哦。');
            return;
        }

        UserDataManager.instance.useSkin(this.skinId);

        this.refreshAllItem();

        await Toast.show('穿戴皮肤成功！');
    }

    /**
     * 点击按钮回调 - 购买道具
     */
    async handleBuy() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);

        switch (this.getWay) {
            case GetWay.SCORE:
                if (UserDataManager.instance.gold < this.price) {
                    await Toast.show('积分不够，不足以购买皮肤哦。');
                    return;
                }

                if (UserDataManager.instance.hasSkin(this.skinId)) {
                    await Toast.show('您已经购买过该款皮肤哦。');
                    return;
                }

                UserDataManager.instance.addSkin(this.skinId);
                UserDataManager.instance.increaseGold = -Math.abs(this.price);
                break
        }

        this.refreshAllItem();

        await Toast.show('购买皮肤成功！');

        const scene = director.getScene().getChildByName("Canvas");
        scene.emit('skin-buy-success');
    }
}
