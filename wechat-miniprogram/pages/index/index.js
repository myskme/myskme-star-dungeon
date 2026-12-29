Page({
  data: {
    entryUrl: 'https://dungeon.myskme.com/?lex=store&wx=1'
  },
  onLoad(options) {
    if (options && options.challenge) {
      this.setData({
        entryUrl: 'https://dungeon.myskme.com/?lex=store&wx=1&challenge=' + encodeURIComponent(options.challenge)
      });
    }
  },
  onWebMessage(e) {
    const list = (e && e.detail && e.detail.data) || [];
    if (list.length) {
      const latest = list[list.length - 1];
      getApp().globalData.lastResult = latest;
    }
  },
  onShareAppMessage() {
    const res = getApp().globalData.lastResult;
    const title = res
      ? (res.won ? `我在星徒地牢九层通关，积分 ${res.score}！` : `我在星徒地牢到达第 ${res.fl} 层，来战吗？`)
      : '星徒地牢 · 拖拽弹射与围桌共斗';
    const path = (res && res.challenge)
      ? '/pages/index/index?challenge=' + encodeURIComponent(res.challenge)
      : '/pages/index/index';
    return {
      title,
      path
    };
  },
  onShareTimeline() {
    return {
      title: '星徒地牢 · 凤凰涅槃'
    };
  }
});
