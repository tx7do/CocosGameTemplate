import {_decorator, Component, Label} from 'cc';

import {GameSceneManager} from "db://assets/resources/libs/utils/scene_manager";
import {Modal} from "db://assets/resources/libs/utils/modal";
import {GameAudioManager} from "db://assets/resources/libs/utils/audio_manager";

import SystemSetting from "db://assets/resources/common/scripts/configs/system_configs";
import {UserDataManager} from "db://assets/resources/common/scripts/configs/user_data";
import {AudioName} from "db://assets/resources/common/scripts/configs/audio_list";
import {GameScene, SceneName} from "db://assets/resources/common/scripts/configs/scene_list";

import GameStarter from "db://assets/resources/common/scripts/games/game_starter";
import {IntegrationPlatform} from "db://assets/resources/libs/platform/integration";

import {GameScoreInfo} from "db://assets/home/scripts/game_score_info";
import {DebugPanel} from "db://assets/home/scripts/debug_panel";

const {ccclass, property} = _decorator;

@ccclass('main')
export class MainScene extends Component {
    @property(GameScoreInfo)
    labelMyScore: GameScoreInfo = null;

    @property(Label)
    labelVersion: Label = null;

    @property(DebugPanel)
    debugPanel: DebugPanel = null;

    private _dailyAttendance: Modal = new Modal();
    private _gameSetting: Modal = new Modal();
    private _gameList: Modal = new Modal();
    private _rankingList: Modal = new Modal();
    private _favorite: Modal = new Modal();
    private _goStage: Modal = new Modal();

    async start() {
        GameSceneManager.instance.init('main');

        this.registerEvent();

        // 加载数据
        SystemSetting.instance.loadConfig();
        UserDataManager.instance.loadUserData();

        // 播放BGM
        await this.playMusic();

        // 舞台（原版：紫舞台+猪头居中偏上 y=126）
        await this.showGoStage();

        // 是否打开游戏列表
        if (GameSceneManager.instance.getSceneData !== undefined && GameSceneManager.instance.getSceneData!.needShowGameList!) {
            await this.showGameList();
        }

        // 更新积分数据
        this.labelMyScore.updateMyScore();
        // 更新版本号
        this.labelVersion.string = IntegrationPlatform.instance.getVersion();

        // 调试面板（主界面保持隐藏，需要调试时手动开启）
        this.debugPanel.node.active = false;

        // 是否今日首次登陆
        const isTodayFirstLogin = UserDataManager.instance.isTodayFirstLogin;
        // console.log('是否今日首次登陆', isTodayFirstLogin, UserDataManager.instance.attendanceCount);
        UserDataManager.instance.refreshLastLoginTime();
        if (isTodayFirstLogin) {
            // 更新游戏计数
            UserDataManager.instance.updatePlayInfo();

            // 打开签到界面
            if (UserDataManager.instance.attendanceCount > 0) {
                await this.showDailyAttendance();
            }
        }
    }

    protected onDestroy() {
        // console.log('Home.onDestroy')
        GameAudioManager.instance.stop();
    }

    // 注册游戏事件
    private registerEvent() {
        this.node.on('game-setting-changed', async function (enableMusic: boolean, _: boolean) {
            if (enableMusic) {
                await this.playMusic()
            } else {
                GameAudioManager.instance.stop();
            }
        }.bind(this), this)

        this.node.on('hide-daily-attendance', function () {
            this._dailyAttendance.hide();
        }.bind(this), this)

        this.node.on('hide-game-list', function () {
            this._gameList.hide();
        }.bind(this), this)

        this.node.on('hide-ranking-list', function () {
            this._rankingList.hide();
        }.bind(this), this)
    }

    /**
     * 播放背景音乐
     */
    async playMusic() {
        await GameAudioManager.instance.playMusic(AudioName.HomeBGM);
    }

    // 显示系统设置
    async showGameSetting() {
        await this._gameSetting.show(this.node, "prefabs/setting", 'home');
    }

    // 显示舞台（紫舞台+猪头+光效）
    async showGoStage() {
        const ok = await this._goStage.show(this.node, "common/prefabs/games/go_stage", 'resources', false);
        if (ok && this._goStage.node) {
            this._goStage.node.setPosition(0, 126);
        }
    }

    // 显示签到窗口
    async showDailyAttendance() {
        await this._dailyAttendance.show(this.node, "prefabs/daily_attendance/daily_attendance", 'home', true, function () {
            // console.log('showDailyAttendance.onDestroy')
            this.labelMyScore.updateMyScore();
        }.bind(this))
    }

    // 显示窗口
    async showGameList() {
        await this._gameList.show(this.node, "prefabs/game_list/game_list_modal", 'home');
    }

    // 显示窗口
    async showRankingList() {
        await this._rankingList.show(this.node, "prefabs/ranking_list/ranking_modal", 'home', false);
    }

    // 显示添加桌面
    async showFavorite() {
        await this._favorite.show(this.node, "prefabs/favorite", 'home');
    }

    private async startGame() {
        await GameStarter.startGameWithLoading(GameScene.SampleGame, this.node);
    }

    // 点击按钮 - 开始游戏
    async handleStartGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.startGame();
    }

    // 点击按钮 - 系统设置
    async handleGameSetting() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showGameSetting();
    }

    // 点击按钮 - 地理位置
    async handleLocation() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
    }

    // 点击按钮 - 皮肤商店
    async handleEnterSkinStore() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        GameSceneManager.instance.startScene(SceneName.SkinStore, 'home');
    }

    // 点击按钮 - 签到
    async handleQianDao() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showDailyAttendance();
    }

    // 点击按钮 - 排行榜
    async handlePaiHangBang() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showRankingList()
    }

    // 点击按钮 - 更多玩法
    async handleMoreGame() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showGameList()
    }

    // 点击按钮 - 分享好友
    async handleShare() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
    }

    // 点击按钮 - 添加桌面
    async handleFavorite() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await this.showFavorite()
    }

    // 点击按钮 - 启动示例游戏（保留原方法名，场景事件按名绑定）
    async handleQingKongFeiJiChang() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await GameStarter.startGameWithLoading(GameScene.SampleGame, this.node);
    }

    // 点击按钮 - 玩个锤子
    async handleWanGeChuizi() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
    }

    // 点击按钮 - 启动示例游戏（保留原方法名，场景事件按名绑定）
    async handleHuaDongXiaoChu() {
        await GameAudioManager.instance.playAudio(AudioName.UiClick);
        await GameStarter.startGameWithLoading(GameScene.SampleGame, this.node);
    }
}
