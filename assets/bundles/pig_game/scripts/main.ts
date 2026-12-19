import {
    _decorator,
    error,
    instantiate,
    isValid,
    log,
    macro,
    math,
    Prefab,
    tween,
    Widget,
    Tween,
    Node,
    UITransform,
    sp,
    view,
} from 'cc';

import {PropId} from "db://assets/resources/common/scripts/configs/prop_list";

import Toast from "db://assets/resources/common/scripts/widgets/toast";

import {PropFlyer} from "db://assets/resources/common/scripts/props/prop_flyer";
import {PropButton} from "db://assets/resources/common/scripts/props/prop_button";

import {BaseGame} from "db://assets/resources/common/scripts/games/base_game";
import {CountDown} from "db://assets/resources/common/scripts/widgets/countdown";
import {LevelInfo} from "db://assets/resources/common/scripts/widgets/level_info";
import {TickCross} from "db://assets/resources/common/scripts/widgets/tick_cross";
import {PropPanel} from "db://assets/resources/common/scripts/props/prop_panel";

import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";
import {resLoader} from "db://assets/resources/libs/utils/res/res_loader";
import {Modal} from "db://assets/resources/libs/utils/modal";

import {UFO} from "./ufo";
import {GiftBox} from "./gift_box";
import {BUNDLE_NAME, GAME_NAME} from "./consts";
import {AnimalBoard} from "./animal_board";
import {SublevelData} from "./game_level";
import {Animal, ControlMode} from "./animal";
import {GameAudio} from "./game_audios";
const {ccclass, property} = _decorator;

@ccclass('pig_game')
export class PigGame extends BaseGame {
    @property(AnimalBoard)
    private board: AnimalBoard = null;

    /**
     * 物理已退役：判定全部网格化/距离化，物理系统不再参与玩法（对齐原版架构）。
     */
    protected physicsEnable: boolean = false;

    protected async onLoad() {
        this.autoWireSceneReferences();

        await super.onLoad();

        // 关闭多点触控
        macro.ENABLE_MULTI_TOUCH = false;

        // TODO 先简单的显示道具的提示信息
        this.scheduleOnce(() => {
            this.showPropTips();
        }, 5);
    }

    /**
     * 编辑器引用兜底接线。
     * game.scene 里这 5 个属性的引用目标都是预制实例内部组件，场景文件无法直接序列化该引用（重构后一直为 null），
     * 这里在进入游戏前按实例根节点名查找，等价于编辑器里手动拖引用。
     */
    protected autoWireSceneReferences() {
        if (!this.board) {
            this.board = this.node.getChildByName('board')?.getComponentInChildren(AnimalBoard) ?? null;
        }
        if (!this.countDown) {
            this.countDown = this.node.getChildByName('countdown')?.getComponentInChildren(CountDown) ?? null;
        }
        if (!this.levelInfo) {
            this.levelInfo = this.node.getChildByName('level_info')?.getComponentInChildren(LevelInfo) ?? null;
        }
        if (!this.propPanel) {
            this.propPanel = this.node.getChildByName('prop_panel')?.getComponentInChildren(PropPanel) ?? null;
        }
        if (!this.tickCross) {
            this.tickCross = this.node.getChildByName('tick_cross')?.getComponentInChildren(TickCross) ?? null;
        }
    }

    // 注册游戏事件
    protected registerEvent() {
        super.registerEvent()
    }

    /**
     * 获取关卡名
     */
    protected get gameName(): string {
        return GAME_NAME;
    }

    /**
     * 获取资源包名
     */
    protected get bundleName(): string {
        return BUNDLE_NAME;
    }

    /**
     * 游戏完成进度
     */
    public get progressPercentage(): number {
        return this.board.progressPercentage;
    }

    /**
     * 检测游戏是否已经结束
     */
    public checkGameOver(): boolean {
        return this.board.checkGameOver();
    }

    // 更新游戏棋盘
    protected async updateGameBoard() {
        const gameBoard = await this.loadSublevelData() as SublevelData;
        await this.board.loadLevel(gameBoard.board, gameBoard.grid);
    }

    protected async prepareUseProp(propId: PropId): Promise<boolean> {
        switch (propId) {
            case PropId.Undo:
                if (!this.board.canUndo) {
                    // 如果不存在可回退的步骤，则提示。
                    log("没有可回退的小动物");
                    await Toast.show('没有可回退的小动物');
                    return false;
                }
                break
        }

        return true;
    }

    protected async doUseProp(propButton: PropButton): Promise<boolean> {
        switch (propButton.propId) {
            case PropId.Undo:
                return await this.doPropUndo();

            case PropId.Flip:
                return this.doPropFlip();

            case PropId.Hint:
                const animals = this.board.testAllCanRunningAwayAnimals();
                if (animals.length === 0) {
                    // 没有可消除的动物
                    await Toast.show('没有可消除的小动物，请使用翻转道具。');
                    return false;
                }
                return await this.doPropHint(animals);

            case PropId.AddTimes:
                return await this.doPropAddTimes();

            case PropId.Ufo:
                return this.doPropUFO(propButton);

            case PropId.FlyAway:
                return this.doPropFlyAway();
        }
    }

    /**
     * 道具 - 加时
     */
    protected async doPropAddTimes(): Promise<boolean> {
        const modal = new Modal()
        await modal.show(this.node, "common/prefabs/props/prop_flyer", 'resources', false);
        modal.node.getComponent(Widget).target = this.node;

        modal.node.getComponent(PropFlyer).fly(this.countDown.node.position, function () {
            this.addCountDownTime(60);
            modal.hide()
        }.bind(this));

        return true;
    }

    /**
     * 道具 - 提示（对齐原版 func_highlight：能直通边缘的动物随机高亮 3 只，其余压暗）
     */
    protected async doPropHint(animals: Animal[]): Promise<boolean> {
        const modal = new Modal()
        await modal.show(this.board.node, "common/prefabs/props/prop_select_mask", 'resources', false);
        modal.node.getComponent(Widget).target = this.node;

        this.board.hint(animals);

        Animal.controlMode = ControlMode.Hint;
        Animal.callbackControl = function () {
            modal.hide()
            // 不能压回 0：动物必须留在 wall/background 之上，否则会被背景盖住（编辑器里背景是开着的）
            this.board.animalManager.setIdle();
        }.bind(this);

        return true;
    }

    /**
     * 道具 - 撤销（对齐原版 func_withdraw：恢复最后一次移动，动物已消失则重建）
     */
    protected async doPropUndo(): Promise<boolean> {
        if (!this.board.canUndo) {
            return false;
        }

        const ok = await this.board.undoLastMove();
        if (ok) {
            Animal.unlockMove();
        }
        return ok;
    }

    /**
     * 道具 - 翻转
     */
    protected async doPropFlip(): Promise<boolean> {
        const modal = new Modal()
        await modal.show(this.board.node, "prefabs/select_animal", BUNDLE_NAME, false);
        modal.node.getComponent(Widget).target = this.node;

        this.board.animalManager.setSiblingIndex(9999);

        Animal.controlMode = ControlMode.Flip;
        Animal.callbackControl = function () {
            modal.hide();
            // 不能压回 0：动物必须留在 wall/background 之上
            this.board.animalManager.setIdle();
            this.resumeCountDown();
        }.bind(this);

        return true;
    }

    /**
     * 显示礼物盒按钮
     */
    protected showGiftBox() {
        // 当本局使用第二次翻转道具的时候，显示礼物盒按钮。
        // 1. 从屏幕中央闪亮登场
        // 2. 飞到屏幕左上角
    }

    /**
     * 道具 - 飞走
     */
    protected async doPropFlyAway() {
        this.pauseCountDown();

        const modal = new Modal()
        await modal.show(this.board.node, "prefabs/select_animal", BUNDLE_NAME, false);
        modal.node.getComponent(Widget).target = this.node;

        this.board.animalManager.setSiblingIndex(9999);

        Animal.controlMode = ControlMode.FlyAway;
        Animal.callbackControl = function (animal: Node) {
            modal.hide();
            this.board.removeAnimal(animal);
            this.board.checkWin();
            // 不能压回 0：动物必须留在 wall/background 之上
            this.board.animalManager.setIdle();
            this.resumeCountDown();
        }.bind(this);

        return true;
    }

    /**
     * 道具 - UFO
     */
    protected async doPropUFO(propButton: PropButton) {
        // 先随机获取到3只动物
        const animals = this.board.randomGetAnimal(3);
        if (animals.length == 0) {
            return false;
        }

        const uiTransform = this.node.getComponent(UITransform);

        // 从按钮开始依次飞到动物上，然后捕捉，最后飞回到按钮上。
        const startPos = uiTransform.convertToNodeSpaceAR(propButton.node.worldPosition);

        const ufo = await this.loadUFO();

        ufo.node.position = startPos;

        let actions: Tween<Node> = tween(ufo.node);
        for (let i = 0; i < animals.length; i++) {
            const animal = animals[i];
            if (!isValid(animal)) {
                continue;
            }

            const endPos = uiTransform.convertToNodeSpaceAR(animal.node.worldPosition);
            endPos.y += 100;

            actions.to(0.3, {position: endPos})
                .call(async function () {
                    ufo.startPickup();
                    await GameAudioManager.instance.playAudio(GameAudio.UfoSuck, 1, this.bundleName);
                }.bind(this))
                .delay(0.4)
                .call(function () {
                    this.board.removeAnimal(animal.node);
                }.bind(this))
        }

        actions
            .to(0.2, {position: startPos})
            .call(function () {
                ufo.node.active = false;
                this.board.checkWin();
            }.bind(this))
            .union()
            .start();

        return true;
    }

    /**
     * 超时表现（对齐原版 fail(N.time)：先播全屏爆炸 baozha，播完再走失败流程）
     */
    protected async handleGameTimerTimeout() {
        this.board?.markOver();
        const superTimeout = () => super.handleGameTimerTimeout();

        const [skeletonData, err] = await resLoader.asyncLoad<sp.SkeletonData>(BUNDLE_NAME, 'spines/baozha2', sp.SkeletonData);
        if (err || !skeletonData) {
            await super.handleGameTimerTimeout();
            return;
        }

        const node = new Node('timeoutBoom');
        const skel = node.addComponent(sp.Skeleton);
        skel.skeletonData = skeletonData;
        skel.premultipliedAlpha = false;
        node.addComponent(UITransform);

        this.node.addChild(node);
        node.setPosition(0, 0);

        // 铺满屏幕（对齐原版 baozha 的缩放方式）
        const size = view.getVisibleSize();
        const scale = Math.max(size.width / 750, size.height / 790);
        node.setScale(scale, scale, 1);

        skel.setAnimation(0, 'animation', false);

        // 爆炸播完（约 0.9s）再走 BaseGame 失败流程
        this.scheduleOnce(function () {
            node.active = false;
            superTimeout();
        }.bind(this), 0.9);
    }

    /**
     * 加载UFO
     */
    public async loadUFO() {
        let [prefab, err] = await resLoader.asyncLoad<Prefab>(BUNDLE_NAME, "prefabs/ufo", Prefab);
        if (err) {
            error('create ufo prefab failed, err:' + err);
            return null;
        }

        const newNode = instantiate(prefab);
        this.node.addChild(newNode);
        newNode.active = true;

        return newNode.getComponent(UFO);
    }

    /**
     * 加载礼物盒
     */
    public async loadGiftBox() {
        let [prefab, err] = await resLoader.asyncLoad<Prefab>(BUNDLE_NAME, "prefabs/gift_box", Prefab);
        if (err) {
            error('create gift_box prefab failed, err:' + err);
            return null;
        }

        const newNode = instantiate(prefab);
        this.node.addChild(newNode);

        return newNode.getComponent(GiftBox);
    }
}
