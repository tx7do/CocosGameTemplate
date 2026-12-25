/**
 * 微信开放数据域入口：主域 postMessage → 拉好友云存储 → 绘制 sharedCanvas。
 * 本目录随构建面板「开放数据域代码目录」配置进入微信包（纯 JS 子域，非 Creator 工程）。
 * 主域封装见 assets/resources/libs/utils/open_data_context.ts。
 */
const rank = require('./rank.js');

const sharedCanvas = wx.getSharedCanvas();
const ctx = sharedCanvas.getContext('2d');

wx.onMessage((msg) => {
    if (!msg || msg.action !== 'ranking') {
        return;
    }
    const loadAndDraw = () => {
        wx.getFriendCloudStorage({
            keyList: [msg.scoreKey],
            success: (res) => rank.draw(ctx, sharedCanvas, res.data, msg.scoreKey),
            fail: (err) => {
                console.error('[open-data] getFriendCloudStorage failed:', err);
            },
        });
    };
    if (typeof msg.score === 'number' && msg.scoreKey && typeof wx.setUserCloudStorage === 'function') {
        wx.setUserCloudStorage({
            KVDataList: [{key: msg.scoreKey, value: String(msg.score)}],
            success: loadAndDraw,
            fail: (err) => {
                console.error('[open-data] setUserCloudStorage failed:', err);
                loadAndDraw();
            },
        });
    } else {
        loadAndDraw();
    }
});
