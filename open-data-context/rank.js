/**
 * 好友排行榜数据/绘制逻辑（子域，纯函数便于测试）。
 */

/** 按分数降序排序好友数据（wx.getFriendCloudStorage 的 res.data） */
function sortFriends(friends, scoreKey) {
    return (friends || []).slice().sort((a, b) => {
        const av = scoreOf(a, scoreKey);
        const bv = scoreOf(b, scoreKey);
        return bv - av;
    });
}

function scoreOf(user, scoreKey) {
    const list = (user && (user.KVDataList || user.kvdata)) || [];
    const kv = list.find((item) => item.key === scoreKey);
    return kv ? Number(kv.value) || 0 : 0;
}

/** 在 sharedCanvas 上绘制排行榜（简单行式榜单，行高 60px） */
function draw(ctx, canvas, friends, scoreKey) {
    const sorted = sortFriends(friends, scoreKey);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('好友排行榜', 20, 40);

    const rowH = 60;
    sorted.slice(0, Math.floor((canvas.height - 80) / rowH)).forEach((user, i) => {
        const y = 90 + i * rowH;
        ctx.fillStyle = '#ffffff';
        ctx.font = '22px sans-serif';
        ctx.fillText(`${i + 1}. ${user.nickname || '玩家'}`, 20, y);
        ctx.fillText(String(scoreOf(user, scoreKey)), canvas.width - 120, y);
    });
}

module.exports = {sortFriends, scoreOf, draw};
