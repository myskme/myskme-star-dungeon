# 微信小程序 / 小游戏接入指南 · 星徒地牢（凤凰涅槃 · 弹射重制版）

本作已完成跨端铺垫，支持**一套核心代码同时运行于网页课堂版、PWA 离线版与微信端**。

## 一、已就绪的跨端能力

1. **双口径词表（`LEX_TABLE`）**
   - `?lex=classroom`（默认）：「课堂模式 / 提前结算 / 课堂小队」教学用语。
   - `?lex=store`（微信 Mini Program WebView 内自动启用，也可在「远征存档」中手动切换）：切换为「围桌共斗 / 提前收官 / 围桌战队」通用玩家用语。
   - 世界观 IP、存档键与云榜键完全一致。

2. **平台适配层（`SD_PLATFORM`）**
   - `?wx=1` 或检测到 `window.__wxjs_environment === 'miniprogram'` 时自动添加 `body.wx-capsule`，为微信右上角胶囊按钮预留顶部安全区。
   - 结算时自动调用 `wx.miniProgram.postMessage({ data })` 回传无隐私战果（积分、胜负、关卡、周目、破防数、羁绊数、出战星徒 ID、`challenge` 战书口令与队名/化名）。
   - `wechat-miniprogram/pages/index/index.js` 的 `onShareAppMessage()` 会自动将 `res.challenge` 拼入分享路径 `/pages/index/index?challenge=...`，好友点开即直达同图地牢种子。

3. **无隐私战书口令（`SD2-...`）与 5:4 微信分享卡**
   - 结算页一键导出 **5:4 微信分享卡（`1000×800`）**，可直接用作 `onShareAppMessage` 的 `imageUrl`。
   - 点击「复制战书 / 分享」自动复制 `SD2-...` 战书口令（仅含种子、星徒 ID、契约、分数）。

4. **全触控任意位置拖拽弹射与移动端一屏适配**
   - 竞技场使用 `pointerdown / pointermove / pointerup` + `setPointerCapture` 与 `touch-action: none`，配合手机竖屏一屏战斗布局（`390×844` 零滚动拖拽），适配手机微信 WebView、iPad 与希沃智慧大屏。

## 二、快速上架路线 A：微信小程序 `<web-view>` 壳工程

仓库附带 `wechat-miniprogram/` 目录：
1. 在微信公众平台配置业务域名 `dungeon.myskme.com` 与 request 合法域名 `https://play.myskme.com`。
2. 在微信开发者工具中导入 `wechat-miniprogram/`，替换 `project.config.json` 的 `appid`。
3. 默认启动 URL 为 `https://dungeon.myskme.com/?lex=store&wx=1`。

> 若走纯游戏类目审核，微信小程序 `<web-view>` 不适合作为纯游戏载体；计划上线**微信小游戏**请按路线 B 封装。

## 三、微信小游戏路线 B：Canvas 物理层抽离

1. 核心弹射层（`HEROES`、`ENEMIES`、`DUO_BONDS`、`STAGES`、`computeLaunchVector`、`predictTrajectory`、`stepPhysics`、`renderArena`）完全无 DOM 强依赖，可直接抽离为独立 ES 模块。
2. 存档通过 `safeRead` / `safeWrite` / `safeRemove` 集中封装，可一键注入 `wx.getStorageSync` / `wx.setStorageSync`。
3. 全套 WebP 美术总计仅 ~1.5 MB（`assets/q-20261228/`、`assets/characters-20261228/`、`assets/realms-20261228/`、`assets/relics-20261228/`），远低于微信小游戏 4 MB 首包限制。

## 四、Wave 6 新增：零服务器联机房（`SD3-` / `SD3R-`）与一键体检脚本

1. **深链参数透传**：`wechat-miniprogram/pages/index/index.js` 现支持 `challenge`、`room`、`report`、`mode` 四项分享参数直达对应场景，并在 `web-view` 加载失败时展示深空金纹重试面板。
2. **智能分享优先级**：`onWebMessage` 区分房间邀请（`type: 'room'`）与结算战果，转发好友时自动优先携带最新的 `SD3-` 联机房链接或 `SD2-` 同图战书链接。
3. **上线前一键体检**：在仓库根目录运行：
   ```bash
   node scripts/build-wx-package.mjs
   ```
   自动校验内联脚本语法、零禁符、零缺失 DOM ID、`GAME_URL` / `CLOUD_API`、`POSTER_QR` 坐标、`sw.js` 缓存与 `./v2` 排除规则、微信壳工程全部 `.json` / `.js` 及首包体积（需 `< 4.00 MB`）。
