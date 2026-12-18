/* ===== 权限控制（免费体验 / 解锁码 / 预留注册接口）=====
   引入一行 <script src="../lock.js"></script> 即生效，页面不用改。

   ── 三级权限 ──────────────────────────────
   trial  免费体验：每个能力前 2 个游戏 + 学的「数字与数量」
   full   已解锁：全站开放（现在靠解锁码）
   plus   高级服务：额外开放带 data-lj-plus="1" 的内容（现在还没用到）

   ── 预留的注册/登录接口 ────────────────────
   现在不需要注册。以后要接后端时，只需要在 lock.js 之前加一个 auth.js，
   在里面实现 window.LJ_AUTH，lock.js 会自动优先采信它，页面一行都不用改：

     window.LJ_AUTH = {
       level: function () {           // 同步返回当前级别，没登录返回 'trial'
         return localStorage.getItem('token') ? 'full' : 'trial';
       },
       login: function (done) {       // 打开你自己的登录界面，成功回调 {ok:true}
         // 例：跳转或弹窗，拿到 token 后 done({ ok: true, level: 'full' })
       },
       logout: function () {}         // 退出登录
     };

   若 LJ_AUTH 存在且实现了 login，页面里带 data-lj-login 的按钮会走注册/登录；
   没有 LJ_AUTH 时，同样的按钮退化成现在的「输入解锁码」，不报错。

   ── 改免费范围 ────────────────────────────
   只改下面 FREE_GAMES / FREE_STUDY。

  ── 现在是什么状态 ────────────────────────
   GATE_ON = false → 全站免费开放，不上锁、不挡点击、不显示"输入解锁码"入口。
   明年要启用：把 GATE_ON 改成 true，一行搞定，页面不用改。 */
(function () {
  'use strict';

  /* ══════════════════════════════════════════════════════════
     总开关：现在全部免费开放，解锁码明年再用。
     明年要开始收费/限免时，把下面这一行改成 true 即可，
     其余代码、页面、名单都不用动。
     ══════════════════════════════════════════════════════════ */
  var GATE_ON = false;

  /* ---------- 免费名单 ---------- */
  // 玩：每个能力免费开放前 2 个
  var FREE_GAMES = [
    'same', 'diff',                                  // 观察力
    'memory', 'pair',                                // 记忆力
    'schulte', 'gonogo',                             // 注意力
    'instrument', 'rhythm',                          // 听力
    'sort', 'compare',                               // 判断力
    'catch', 'mole',                                 // 反应速度
    'pattern', 'order'                               // 逻辑分析
  ];
  // 学：免费的页面（文件名，不带 .html）
  var FREE_STUDY = ['study', 'number'];   // 学的免费主题（以后新增主题加到这里才免费）

  /* ---------- 权限级别 ---------- */
  var LEVELS = ['trial', 'full', 'plus'];
  var KEY_LEVEL = 'lj_level';
  var KEY_CODE = 'lj_unlock_code';

  /* ---------- 解锁码算法 ---------- */
  var SALT = 'jiadong-2026-xiaoxiao';
  var B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function fnv(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function checkOf(body) {
    var v = fnv(body + SALT) % 1024;
    return B32[Math.floor(v / 32)] + B32[v % 32];
  }

  /* 接受 LJD-XXXXXXXX-YY / ljdxxxxxxxxyy / LJDXXXXXXXXYY */
  function normalize(code) {
    return String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^LJD/, '');
  }

  function isValid(code) {
    var c = normalize(code);
    if (c.length !== 10) return false;
    var body = c.slice(0, 8), tail = c.slice(8);
    for (var i = 0; i < body.length; i++) if (B32.indexOf(body[i]) < 0) return false;
    return checkOf(body) === tail;
  }

  function hasCode() {
    try {
      var c = localStorage.getItem(KEY_CODE);
      return !!c && isValid(c);
    } catch (e) { return false; }
  }

  function saveCode(code) {
    try { localStorage.setItem(KEY_CODE, normalize(code)); } catch (e) {}
  }

  /* ---------- 当前级别 ---------- */
  /* 优先级：外部 LJ_AUTH（以后的后端） > 本地存的级别 > 本地解锁码 > trial */
  function level() {
    if (!GATE_ON) return 'full';          // 闸门没开：所有人都是全站开放
    try {
      if (window.LJ_AUTH && typeof window.LJ_AUTH.level === 'function') {
        var lv = window.LJ_AUTH.level();
        if (lv && LEVELS.indexOf(lv) >= 0) return lv;
      }
    } catch (e) {}
    try {
      var saved = localStorage.getItem(KEY_LEVEL);
      if (saved && LEVELS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    if (hasCode()) return 'full';
    return 'trial';
  }

  function isOpen() { return level() !== 'trial'; }

  var listeners = [];

  function emit() {
    var lv = level();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](lv); } catch (e) {}
    }
  }

  /* ---------- 判定：这张卡要不要锁 ---------- */
  function pageName(href) {
    return String(href || '').split('?')[0].split('#')[0]
      .replace(/.*\//, '').replace(/\.html?$/, '');
  }

  function needsLock(a) {
    if (!GATE_ON) return false;           // 闸门没开：不上锁
    if (!a || a.dataset.ljFree === '1') return false;

    var lv = level();

    // 高级内容：只有 plus 能看（现在还没放这类卡片，结构先留着）
    if (a.dataset.ljPlus === '1') return lv !== 'plus';

    if (lv !== 'trial') return false;

    var id = a.dataset.id;                       // play 里的游戏卡
    if (id) return FREE_GAMES.indexOf(id) < 0;

    var href = a.getAttribute('href') || '';
    if (/games\//.test(href) || /\.html?$/.test(href)) {
      var name = pageName(href);
      // 只锁「内容页」：游戏页和学的主题页；目录页、关于页不锁
      if (/\/games\//.test(href)) return true;
      if (/^(study|number|shape|sort|time|word|money|graphic|compare|pinyin|life)$/.test(name) && FREE_STUDY.indexOf(name) < 0) return true;
    }
    return false;
  }

  function applyLocks() {
    // 先清掉旧锁（级别可能降过）
    var old = document.querySelectorAll('.lj-locked');
    for (var k = 0; k < old.length; k++) {
      old[k].classList.remove('lj-locked', 'lj-plus-on');
      old[k].removeAttribute('data-lj-locked');
    }

    if (!isOpen()) {
      var links = document.querySelectorAll('a[href]');
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        if (a.dataset.ljLocked === '1') continue;
        if (!needsLock(a)) continue;
        a.dataset.ljLocked = '1';
        a.classList.add('lj-locked');
        if (a.dataset.ljPlus === '1') a.classList.add('lj-plus-on');
        a.setAttribute('aria-label', (a.getAttribute('aria-label') || '') + ' 未解锁');
      }
    } else {
      // 已开放，但还要挡高级内容
      var all = document.querySelectorAll('a[data-lj-plus="1"]');
      for (var m = 0; m < all.length; m++) {
        if (needsLock(all[m])) {
          all[m].dataset.ljLocked = '1';
          all[m].classList.add('lj-locked', 'lj-plus-on');
        }
      }
    }

    syncTriggers();
  }

  function syncTriggers() {
    if (!GATE_ON) return;
    var lv = level();
    var trg = document.querySelectorAll('[data-lj-unlock]');
    for (var i = 0; i < trg.length; i++) {
      if (lv === 'trial') {
        trg[i].textContent = trg[i].dataset.ljText || trg[i].textContent;
      } else {
        trg[i].textContent = '已解锁全部';
      }
    }
    var root = document.documentElement;
    root.classList.toggle('lj-unlocked', lv !== 'trial');
    root.classList.toggle('lj-plus', lv === 'plus');
  }

  /* ---------- 样式（自动注入，页面不用管）---------- */
  var CSS = ''
  + '.lj-locked{position:relative;opacity:.74;filter:saturate(.55)}'
  + '.lj-locked::after{content:"🔒";position:absolute;top:6px;right:6px;width:24px;height:24px;'
  + 'display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;'
  + 'background:rgba(255,255,255,.94);border-radius:50%;box-shadow:0 2px 8px rgba(21,32,55,.16);z-index:3}'
  + '.lj-locked.lj-plus-on::after{content:"💎"}'
  + '.lj-locked .card-go,.lj-locked .cat-arrow{display:none}'
  + '.lj-sheet{position:fixed;inset:0;z-index:99999;display:none}'
  + '.lj-sheet.on{display:block}'
  + '.lj-sheet-bg{position:absolute;inset:0;background:rgba(18,24,38,.44);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}'
  + '.lj-sheet-card{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:100%;max-width:440px;'
  + 'background:#fff;border-radius:24px 24px 0 0;padding:24px 22px calc(22px + env(safe-area-inset-bottom));'
  + 'box-shadow:0 -12px 44px rgba(10,18,35,.24);animation:ljUp .3s cubic-bezier(.2,.9,.3,1);'
  + 'font-family:"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;box-sizing:border-box}'
  + '@keyframes ljUp{from{transform:translate(-50%,100%)}to{transform:translate(-50%,0)}}'
  + '.lj-sheet-x{position:absolute;top:12px;right:14px;width:30px;height:30px;border:0;border-radius:50%;'
  + 'background:transparent;color:#9aa6ba;font-size:20px;line-height:1;cursor:pointer}'
  + '.lj-sheet-ico{width:46px;height:46px;border-radius:16px;display:flex;align-items:center;justify-content:center;'
  + 'font-size:22px;background:#EEF4FF;margin-bottom:12px}'
  + '.lj-sheet-card h3{margin:0 0 8px;font-size:18px;font-weight:800;color:#152037;letter-spacing:-.01em}'
  + '.lj-sheet-card p{margin:0 0 16px;font-size:13px;line-height:1.75;color:#5A6B85}'
  + '.lj-sheet-in{width:100%;box-sizing:border-box;padding:13px 14px;border-radius:14px;'
  + 'border:1px solid rgba(21,32,55,.14);background:#F7F9FD;font-size:15px;font-weight:700;'
  + 'letter-spacing:.08em;text-transform:uppercase;color:#152037;outline:none;font-family:inherit}'
  + '.lj-sheet-in:focus{border-color:#2D7FF9;background:#fff;box-shadow:0 0 0 3px rgba(45,127,249,.12)}'
  + '.lj-sheet-msg{min-height:18px;margin:8px 0 0;font-size:12px;font-weight:700}'
  + '.lj-sheet-msg.bad{color:#e0483f}'
  + '.lj-sheet-msg.ok{color:#0B8A55}'
  + '.lj-sheet-go{width:100%;margin-top:10px;padding:14px;border:0;border-radius:15px;'
  + 'background:linear-gradient(135deg,#2D7FF9,#6D6BFF);color:#fff;font-size:15px;font-weight:800;'
  + 'font-family:inherit;cursor:pointer;box-shadow:0 14px 26px -16px rgba(45,127,249,.9)}'
  + '.lj-sheet-go:active{transform:scale(.99)}'
  + '.lj-sheet-help{display:block;margin-top:14px;text-align:center;font-size:12.5px;color:#8A97AC;'
  + 'text-decoration:none}'
  + '.lj-unlock-note{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;'
  + 'background:rgba(255,255,255,.7);border:1px solid rgba(180,150,120,.3);font-size:12px;'
  + 'color:#8a6a45;text-decoration:none;cursor:pointer;font-family:inherit}';

  function injectCss() {
    if (document.getElementById('lj-lock-css')) return;
    var st = document.createElement('style');
    st.id = 'lj-lock-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 解锁窗口 ---------- */
  var sheet = null;

  function build() {
    if (sheet) return sheet;
    var d = document.createElement('div');
    d.className = 'lj-sheet';
    d.innerHTML =
      '<div class="lj-sheet-bg"></div>' +
      '<div class="lj-sheet-card" role="dialog" aria-modal="true">' +
        '<button class="lj-sheet-x" type="button" aria-label="关闭">\u00d7</button>' +
        '<div class="lj-sheet-ico">🔒</div>' +
        '<h3>这部分要解锁</h3>' +
        '<p>免费版每个能力可以先玩 2 个，学的「数字与数量」全开放。报名之后我们会给你一个解锁码，输进去就全部打开，以后不用再输。</p>' +
        '<input class="lj-sheet-in" type="text" inputmode="text" autocomplete="off" ' +
          'placeholder="输入解锁码，如 LJD-ABCD2345-K7">' +
        '<div class="lj-sheet-msg"></div>' +
        '<button class="lj-sheet-go" type="button">解锁</button>' +
        '<a class="lj-sheet-help" href="./about.html">还没有码？联系我们</a>' +
      '</div>';
    document.body.appendChild(d);

    var input = d.querySelector('.lj-sheet-in');
    var msg = d.querySelector('.lj-sheet-msg');

    d.querySelector('.lj-sheet-bg').addEventListener('click', close);
    d.querySelector('.lj-sheet-x').addEventListener('click', close);

    function submit() {
      var v = input.value.trim();
      if (!v) { msg.textContent = '先把码填进来'; msg.className = 'lj-sheet-msg bad'; return; }
      if (!isValid(v)) {
        msg.textContent = '这个码不对，检查一下大小写和连字符';
        msg.className = 'lj-sheet-msg bad';
        return;
      }
      saveCode(v);
      msg.textContent = '解锁成功，全部开放了';
      msg.className = 'lj-sheet-msg ok';
      setTimeout(function () {
        close();
        applyLocks();
        emit();
      }, 700);
    }

    d.querySelector('.lj-sheet-go').addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });

    sheet = d;
    return d;
  }

  function open() {
    // 以后接了 LJ_AUTH.login，就走注册/登录；否则还是输码
    try {
      if (window.LJ_AUTH && typeof window.LJ_AUTH.login === 'function') {
        window.LJ_AUTH.login(function (res) {
          if (res && res.ok) { applyLocks(); emit(); }
        });
        return;
      }
    } catch (e) {}

    var d = build();
    d.classList.add('on');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { d.querySelector('.lj-sheet-in').focus(); }, 120);
  }

  function close() {
    if (!sheet) return;
    sheet.classList.remove('on');
    document.body.style.overflow = '';
  }

  /* ---------- 设置级别（给以后的登录、会员、测试用）---------- */
  function setLevel(lv) {
    if (LEVELS.indexOf(lv) < 0) return false;
    try {
      if (lv === 'trial') {
        // 真正的降级：连解锁码一起清掉，否则 level() 还会判成 full
        localStorage.removeItem(KEY_LEVEL);
        localStorage.removeItem(KEY_CODE);
      } else localStorage.setItem(KEY_LEVEL, lv);
    } catch (e) {}
    applyLocks();
    emit();
    return true;
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  /* ---------- 拦截点击 ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.lj-locked') : null;
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  }, true);

  /* ---------- 启动 ---------- */
  function boot() {
    injectCss();

    // 闸门没开：把"输入解锁码"这类入口整个藏起来，家长不会看到
    if (!GATE_ON) {
      var hid = document.querySelectorAll('[data-lj-unlock],[data-lj-login]');
      for (var h = 0; h < hid.length; h++) {
        hid[h].style.display = 'none';
        hid[h].setAttribute('aria-hidden', 'true');
      }
    }

    // 记下按钮原本的文案，降级时能还原
    var pre = document.querySelectorAll('[data-lj-unlock]');
    for (var p = 0; p < pre.length; p++) {
      if (!pre[p].dataset.ljText) pre[p].dataset.ljText = pre[p].textContent.trim();
    }

    applyLocks();

    // 带 data-lj-unlock 或 data-lj-login 的按钮，点了都开
    var triggers = document.querySelectorAll('[data-lj-unlock],[data-lj-login]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        e.preventDefault();
        open();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.LJ_LOCK = {
    /* 现状 */
    level: level,
    unlocked: isOpen,
    open: open,
    close: close,
    isValid: isValid,
    refresh: applyLocks,

    /* 预留：以后接后端注册/会员时用这些 */
    setLevel: setLevel,          // LJ_LOCK.setLevel('full' | 'plus' | 'trial')
    onChange: onChange,          // LJ_LOCK.onChange(function(level){...})
    levels: LEVELS.slice(),

    /* 只改名单，不用动逻辑 */
    freeGames: FREE_GAMES,
    freeStudy: FREE_STUDY
  };
})();
