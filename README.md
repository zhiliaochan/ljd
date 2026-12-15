# 小小逻辑岛

给 4–7 岁孩子的思维小练习网站。五种能力、十二个小游戏，纯静态页面，不用装任何东西。

---

## 目录结构

```
小小逻辑岛/
├─ index.html            入口：导航、页脚，只负责引 css 和「游戏清单」
├─ README.md
├─ assets/
│  ├─ css/
│  │  ├─ site.css        全站样式：导航、首页、卡片、分类、指南、底部、结果弹层
│  │  └─ games.css       游戏页外壳 + 每个游戏自己的样式
│  └─ audio/             语音反馈（mp3，可整段替换）
│     ├─ right.mp3       「做对了」
│     ├─ wrong.mp3       「有点问题，再想想」
│     ├─ win.mp3         「宝贝真棒，全对了」
│     └─ try.mp3         「不错哦，再来一次」
└─ js/
   ├─ core.js            工具函数、成绩存档(localStorage)、音效合成、游戏注册表
   ├─ data.js            五大能力的分类定义（改这里 = 改首页分类和配色）
   ├─ shell.js           游戏页外壳：标题、进度、按钮、结果弹层
   ├─ views.js           首页 / 游戏库 / 分类页 / 家长指南 / 关于 + hash 路由
   ├─ boot.js            启动：照清单加载游戏 → 建元数据 → 挂路由 → 渲染
   └─ games/             游戏按五大能力分文件夹，一个游戏一个文件
      ├─ observe/  观察力   _list.js + diff.js 找不同 / same.js 找相同 / shadows.js 对号入座
      ├─ hearing/  听力     _list.js + instrument.js 找乐器 / rhythm.js 打拍子
      ├─ judge/    判断力   _list.js + sort.js 分类 / compare.js 比大小
      ├─ react/    反应速度 _list.js + catch.js 接果果 / mole.js 打地鼠
      └─ logic/    逻辑分析 _list.js + pattern.js 找规律 / order.js 排排座 / riddle.js 猜一猜
```

每个文件夹里的 `_list.js` 是该能力的**游戏清单**：只写文件名，路径由文件夹决定。
`js/boot.js` 启动时按清单把这些文件依次插进页面，全部到位后才渲染。

所以 **`index.html` 里只有 5 行游戏相关的引用，以后加到几百个游戏也不用动它**。

没有构建步骤、没有 npm、没有框架。普通 `<script>`（不是 module），**双击 index.html 就能玩**，也可以直接扔到任何静态服务器上。

---

## 本地怎么打开

1. 解压，得到 `小小逻辑岛` 文件夹（别只拖 index.html 出来，css 和 js 在旁边）。
2. 双击 `index.html`。
3. 要放到网上：把整个文件夹上传到任意静态托管，入口 `index.html`。

---

## 新增一个游戏（3 步，不用碰 index.html）

**第 1 步：选对文件夹**

玩法属于哪种能力，就放进哪个文件夹：`observe` 观察力 / `hearing` 听力 / `judge` 判断力 / `react` 反应速度 / `logic` 逻辑分析。

**第 2 步：复制一个现成文件改内容**

比如把 `js/games/logic/riddle.js` 复制成 `js/games/logic/myGame.js`，改里面的定义：

```js
/* 我的新游戏 */
(function (LJ) {
  'use strict';
  var el = LJ.el;

  LJ.register({
    id: 'myGame',            // 全局唯一，决定网址 #/game/myGame
    cat: 'logic',            // 必须和所在文件夹一致
    name: '我的新游戏',
    icon: '🎈',
    desc: '一句话说清怎么玩。',
    how: '给孩子的玩法说明，显示在游戏页里。',
    tag: '3 分钟',
    time: '3 分钟',
    bestMode: 'max',         // 越大越好用 max；越小越好（如用时）用 min
    bestUnit: '分'
  }, function (root) {
    var s = LJ.shell(root);  // 游戏页外壳：标题、返回、进度、底部说明
    // ……在这里写你的玩法……
  });
})(window.LJ);
```

**第 3 步：把文件名加进这个文件夹的 `_list.js`**

```js
LJ.gameFiles('logic', [
  'pattern.js',
  'order.js',
  'riddle.js',
  'myGame.js'      // 新加的
]);
```

刷新页面，首页、游戏库、分类页会自动出现它。`id` 重复会直接报错提醒，不会悄悄覆盖。

---

## 两种加载方式（可混用）

**清单模式（默认，已在用）**：`_list.js` 决定加载哪些文件，`index.html` 永远只有 5 行。适合游戏多、按文件夹维护。

**硬编码模式**：不想要动态插入脚本，就在 `index.html` 里直接写 `<script src="js/games/logic/myGame.js"></script>`（必须排在 `boot.js` 之前）。缺点是几百个游戏时这里会很长。

两种方式注册的游戏最后都由 `boot.js` 统一汇总，可以混着用。

---

## 语音反馈

孩子每做一步，会听到一句人声提示：

| 时机 | 语音 | 文件 | 代码 |
| --- | --- | --- | --- |
| 答对一步 | 做对了 | `assets/audio/right.mp3` | `LJ.fx.right()` |
| 答错一步 | 有点问题，再想想 | `assets/audio/wrong.mp3` | `LJ.fx.wrong()` |
| 整局三颗星 | 宝贝真棒，全对了 | `assets/audio/win.mp3` | `LJ.fx.win()` |
| 整局没满星 | 不错哦，再来一次 | `assets/audio/try.mp3` | `LJ.fx.tryAgain()` |

- 结算语音由 `js/shell.js` 的 `showResult` 统一触发，游戏里不用管。
- 连续答对时不会一句话反复刷：`right` 至少间隔 2.6 秒、`wrong` 至少 3.8 秒（`js/core.js` 的 `VOICE_GAP`）。
- 同一时刻只响一句，新反馈会打断旧的；手机浏览器的自动播放限制也不受影响，因为都是点出来的。
- 音频文件缺失或加载失败会**自动退化为系统语音合成**（`speechSynthesis`，中文），不会报错。
- 导航右上角有「语音」开关，状态记在本机（`localStorage` 的 `lj_sound`），只关人声提示，不影响听力游戏本身的琴声鼓声。
- 想换声音：把四个 mp3 换成自己的录音（同名覆盖即可），或改 `js/core.js` 里 `VOICE` 表指向别的文件、改文案则同时改 `text` 字段（那是兜底朗读用的）。

**给新游戏加语音**：在判定成功的地方写 `LJ.fx.right();`，失败的地方写 `LJ.fx.wrong();`，结算交给 `showResult` 自动处理。

---

## 想改点什么

| 想改的东西 | 改哪里 |
| --- | --- |
| 五大能力的名字、配色、顺序 | `js/data.js` |
| 首页文案、推荐哪 4 个游戏 | `js/views.js` 里的 `viewHome` |
| 全站字体、按钮、卡片风格 | `assets/css/site.css` 顶部的 `:root` 变量 |
| 某个游戏的长相 | `assets/css/games.css` 里对应的 `.xxx` 块 |
| 某个游戏的题目数据 | 那个游戏自己的 `js/games/<能力>/xxx.js` 顶部数组 |
| 新增一个能力分类 | `js/data.js` 加一项 + 新建 `js/games/<新id>/` 和 `_list.js` + `index.html` 加一行 + `views.js` 的 `CAT_EMOJI` 加图标 |

成绩存在浏览器本地（key 前缀 `lj_best_`），换电脑或清缓存就没了，属正常。

---

## 发布上线

**GitHub Pages（推荐，免费、有独立网址）**：详细步骤见 [`部署到GitHub.md`](部署到GitHub.md)。

要点只有三条：
1. 仓库根目录直接放 `index.html`、`assets/`、`js/`，不要再套一层文件夹；
2. 根目录必须有空的 `.nojekyll`（已带），否则 `_list.js` 会被 Jekyll 过滤，游戏全消失；
3. Settings → Pages → Source 选 `main` + `/(root)`。

**其他静态托管**（Cloudflare Pages / Vercel / 自己的服务器）同理，整个文件夹上传即可，入口 `index.html`。

**飞书 apps（内测分享用）**：

```bash
cd 小小逻辑岛
lark-cli apps +deploy --file-path ./index.html
```

注意：`_list.js` 里登记的游戏是运行时插进来的，这条链路不一定扫得到；要发这种内测链接时，最稳的是把游戏 `<script>` 按能力分组硬编码进 `index.html`（`boot.js` 之前），本地开发继续用清单。

---

佳栋工作室 · 幼小衔接思维能力练习
