/**
 * 游戏事件类型
 */
export enum GameEventType {
    GOTO_HOME = 'goto-home',                        // 回首页
    RETURN_GAME = 'return-game',                    // 返回游戏界面
    SHOW_GAME_LIST = 'show-game-list',              // 显示游戏列表

    NEXT_LEVEL = 'next-level',                      // 进入下一个关卡
    SKIP_LEVEL = 'skip-level',                      // 跳过当前关卡
    RETRY_LEVEL = 'retry-level',                    // 重试当前关卡

    DOUBLE_REWARD = 'double-reward',                // 双倍奖励
    SHARE_GROUP = 'share-group',                    // 分享到群
    RESURRECT = 'resurrect',                        // 复活
    SHOW_LEVEL_FAILED = 'show-level-failed',        // 游戏失败重试

    GAME_TIMEOUT = 'game-timeout',                  // 游戏超时
    GAME_FAILED = 'game-failed',                    // 游戏失败，非超时。
    BOARD_CLEAR = 'board-clear',                    // 棋盘上的棋子都被清除掉
    OBJECT_RUN_OUTSIDE = 'object-run-outside',      // 棋盘上的棋子出屏幕
}
