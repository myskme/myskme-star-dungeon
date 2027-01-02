const BASE_URL = 'https://dungeon.myskme.com/?lex=store&wx=1';

function buildEntryUrl(options) {
  let url = BASE_URL;
  if (!options) return url;
  if (options.mode) url += '&mode=' + encodeURIComponent(options.mode);
  if (options.challenge) url += '&challenge=' + encodeURIComponent(options.challenge);
  if (options.room) url += '&room=' + encodeURIComponent(options.room);
  if (options.report) url += '&report=' + encodeURIComponent(options.report);
  if (options.puzzle) url += '&puzzle=' + encodeURIComponent(options.puzzle);
  return url;
}

Page({
  data: {
    entryUrl: BASE_URL,
    loadError: false
  },
  onLoad(options) {
    this._launchOptions = options || {};
    this.setData({
      entryUrl: buildEntryUrl(this._launchOptions),
      loadError: false
    });
  },
  onWebLoad() {
    if (this.data.loadError) this.setData({ loadError: false });
  },
  onWebError() {
    this.setData({ loadError: true });
  },
  onRetry() {
    const base = buildEntryUrl(this._launchOptions);
    this.setData({
      loadError: false,
      entryUrl: base + '&_t=' + Date.now()
    });
  },
  onWebMessage(e) {
    const list = (e && e.detail && e.detail.data) || [];
    const gd = getApp().globalData;
    const now = Date.now();
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'room' && item.rawCode) {
        gd.lastRoom = Object.assign({ _ts: now + i }, item);
      } else if (item.type === 'puzzle' && item.rawCode) {
        gd.lastPuzzle = Object.assign({ _ts: now + i }, item);
      } else {
        gd.lastResult = Object.assign({ _ts: now + i }, item);
      }
    }
  },
  onShareAppMessage() {
    const gd = getApp().globalData;
    const pz = gd.lastPuzzle;
    const room = gd.lastRoom;
    const res = gd.lastResult;
    if (pz && pz.rawCode && (!room || (pz._ts || 0) >= (room._ts || 0)) && (!res || (pz._ts || 0) >= (res._ts || 0))) {
      return {
        title: `来破我的星轨残局「${pz.title || '一击破阵'}」！`,
        path: '/pages/index/index?puzzle=' + encodeURIComponent(pz.rawCode)
      };
    }
    if (room && room.rawCode && (!res || (room._ts || 0) >= (res._ts || 0))) {
      return {
        title: `来战！星徒地牢同图联机房 #${room.roomCode || ''}（${room.name || '围桌共斗'}）`,
        path: '/pages/index/index?room=' + encodeURIComponent(room.rawCode)
      };
    }
    const title = res
      ? (res.won
        ? `我在星徒地牢通关，积分 ${res.score}！`
        : `我在星徒地牢抵达第 ${res.fl || res.stage || 1} ${res.mode === 'endless' || res.mode === 'seasonal' ? '层' : '关'}，来战吗？`)
      : '星徒地牢 · 凤凰涅槃（拖拽弹射与围桌共斗）';
    const path = (res && res.challenge)
      ? '/pages/index/index?challenge=' + encodeURIComponent(res.challenge)
      : '/pages/index/index';
    return { title, path };
  },
  onShareTimeline() {
    const gd = getApp().globalData;
    const room = gd.lastRoom;
    return {
      title: room && room.roomCode
        ? `星徒地牢同图联机房 #${room.roomCode} · 凤凰涅槃`
        : '星徒地牢 · 凤凰涅槃'
    };
  }
});
