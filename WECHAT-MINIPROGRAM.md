# 微信小程序 / 小游戏接入指南 · 星徒地牢（凤凰涅槃）

本作已完成跨端铺垫，支持**一套核心代码同时运行于网页课堂版、PWA 离线版与微信端**。

## 一、已就绪的跨端能力

1. **双口径词表（`LEX_TABLE`）**
   - `?lex=classroom`（默认）：保留「课堂模式 / 提前结算 / 课堂小队」等教学场景用语。
   - `?lex=store`（在微信 Mini Program WebView 内自动启用，也可在「远征存档」面板手动切换）：切换为「围桌共斗 / 提前收官 / 围桌战队」通用玩家用语。
   - **世界观 IP（狼先生、旧课堂、星徒、叶王、灰塔）与存档键 / 云榜键完全不变**。

2. **平台适配层（`SD_PLATFORM`）**
   - `?wx=1` 或检测到 `window.__wxjs_environment === 'miniprogram'` 时自动添加 `body.wx-capsule`，为微信右上角胶囊按钮预留安全顶部间距。
   - 结算时自动调用 `wx.miniProgram.postMessage({ data: wxShareSummary() })` 把无隐私战果（胜负、积分、层数、每日日期）回传小程序宿主用于动态分享标题。

3. **无隐私战书口令（`SD2-...`）与 5:4 微信分享卡**
   - 结算页一键导出 **5:4 微信分享卡（`1000×800`）**，可直接作为 `onShareAppMessage` 的 `imageUrl` 素材。
   - 单人结算点击「复制战书 / 分享」自动复制 `SD2-...` 战书口令（仅含日期种子、星徒 ID、契约难度、分数、化名，不含任何个人隐私信息）。

---

## 二、快速上架路线 A：微信小程序 `<web-view>` 壳工程（最快）

本仓库已附带可直接用微信开发者工具打开的脚手架目录：`wechat-miniprogram/`。

1. 在微信公众平台注册小程序并配置：
   - **业务域名**：`dungeon.myskme.com`（上传校验文件到站点根目录）
   - **request 合法域名**（如调用云榜）：`https://play.myskme.com`
2. 使用**微信开发者工具**导入 `wechat-miniprogram/`，将 `project.config.json` 中的 `appid` 替换为真实 AppID。
3. 真机预览：启动地址默认为 `https://dungeon.myskme.com/?lex=store&wx=1`，已自动开启围桌口径与胶囊安全区。
4. 分享闭环：可配合 `pages/index/index.js` 中的 `onShareAppMessage()` 与 `onLoad(options.challenge)` 实现微信好友直接点击卡片同图应战。

> **注意**：若走游戏类目审核，微信小程序 `<web-view>` 不能作为纯游戏载体过审；若计划上线微信**小游戏**，请按下方路线 B 封装。

---

## 三、微信小游戏路线 B：纯逻辑移植 / Canvas 适配

1. 将 `index.html` `<script>` 内的核心层（`SPR`, `HEROES`, `MOBS`, `FLOORS`, `DUO_BONDS`, `FATE_EVENTS`, `MYSTERY_CASES`, `RESEARCH_RELICS`, `pushEnemy`, `detonateBarrel`, `genFloor`, `computeIntents`, `enemiesAct`, `draw()`）抽离为独立 ES 模块。
2. `localStorage` 已集中通过 key 常量存取，可在小游戏入口注入 `wx.getStorageSync` / `wx.setStorageSync` 适配层。
3. `#cv` Canvas 渲染与 `#scoreCanvas` / `#wxCardCanvas` 均为纯 2D Canvas 绘制（零外部图片强依赖，立绘支持缺图回退像素精灵），可直接对接 `wx.createCanvas()` + `weapp-adapter`。
4. 微信小游戏 `openId` / 分享卡直接复用 `createWeChatShareCard()` 的 `1000×800`（5:4）版式与 `encodeChallenge()` 战书协议。
