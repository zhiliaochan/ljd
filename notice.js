/* ===== 首页公告栏数据 =====
   发通知、提醒升级，只改这个文件，不用动 index.html。

   ── 一、日常通知（网页和 APP 都会显示）────────────────
   id：唯一编号
   type：update（蓝） / info（黄） / warn（红）
   title / body：标题和正文。body 可以是字符串，也可以是数组（显示成列表）
   action / href：可选按钮
   until：可选，过期日期 YYYY-MM-DD，过了自动不显示
   only：可选，'app' 只在 APP 里显示，'web' 只在网页显示
   ──────────────────────────────────────────────── */

window.LJ_NOTICE = [
  {
    id: '2026-12-18-tip',
    type: 'info',
    title: '小提示',
    body: '每天玩 5–10 分钟就够，别一次玩太久。玩完记得问问孩子「刚才是怎么找到的」。',
    until: '2027-06-30'
  }
];

/* ===== 二、APP 版本检测（只对 APP 用户生效）=====
   网页版随时更新，不需要提醒；装了 APP 的用户才会看到「有新版本」。

   工作方式：
   1. 页面向下面的 versionUrl 要一份最新版本号（线上 version.json）
   2. 从 APP 身份里读出用户当前装的版本（见 index.html 里的 appVersion）
   3. 两者不一致，就在公告栏最上面插一条「发现新版本」

   versionUrl 换成你实际放 version.json 的地址。
   如果请求失败（离线、地址没部署），就用下面 fallback 里的数据兜底。 */

window.LJ_APP = {
  versionUrl: 'https://daguai.net/ljd/version.json',

  /* 首次安装上报：APP 第一次打开时报一次，用来统计真实装机量。
     填一个你服务器上的地址即可——不需要后端程序，Nginx 访问日志就是数据库。
     统计方法见交付说明里的命令。留空则不上报。 */
  pingUrl: 'https://daguai.net/ljd/i',
  fallback: {
    latest: '1.3',
    url: 'https://daguai.net/ljd/ljd.apk',
    size: '4.2 MB',
    notes: [
      '新增「学」板块，知识点可以听朗读',
      '51 个游戏标上了适合的年龄',
      '首页加了公告栏'
    ]
  }
};
