/* ===== 成长记录 growth.js =====
   挂在测卷页面最后，静默记录孩子在站里做过什么。
   不改任何答题逻辑：只观察「全对啦」那张卡有没有出现。

   存哪：浏览器本机（localStorage，key = lj_growth）
   换手机 / 清缓存会丢，所以 growth.html 里做了导出和导入。

   记录内容：
   - 第一次来、来过多少天
   - 每个测卷：打开过（seen）、全对过（done）、全对次数
   ========================================= */

(function () {
  var KEY = 'lj_growth';
  var G = null;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function load() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) {
        var o = JSON.parse(s);
        if (o && typeof o === 'object') G = o;
      }
    } catch (e) {}
    if (!G) G = {};
    if (!G.v) G.v = 1;
    if (typeof G.kid !== 'string') G.kid = '';
    if (!G.first) G.first = Date.now();
    if (!Array.isArray(G.days)) G.days = [];
    if (!G.seen || typeof G.seen !== 'object') G.seen = {};
    if (!G.done || typeof G.done !== 'object') G.done = {};
    return G;
  }

  function save() {
    try {
      G.last = Date.now();
      localStorage.setItem(KEY, JSON.stringify(G));
    } catch (e) {}
  }

  /* 从 <script data-g="test/yq/shuliang/shuliang"> 读当前位置 */
  function here() {
    try {
      var s = document.currentScript;
      if (s && s.dataset && s.dataset.g) return String(s.dataset.g);
    } catch (e) {}
    return '';
  }

  /* 卷名：title 形如「几个 · 测 · 佳栋成长乐园」 */
  function pageName() {
    var t = (document.title || '').split('·')[0].trim();
    return t || location.pathname.split('/').pop().replace(/\.html$/, '');
  }

  function markSeen(key, name) {
    if (!key) return;
    var today = dayStr();
    if (G.days.indexOf(today) < 0) G.days.push(today);
    if (!G.seen[key]) G.seen[key] = { t: Date.now(), title: name };
    save();
  }

  function markDone(key, name) {
    if (!key) return;
    var rec = G.done[key];
    if (!rec) {
      G.done[key] = { t: Date.now(), n: 1, title: name };
    } else {
      rec.n = (rec.n || 1) + 1;
      if (!rec.title && name) rec.title = name;
    }
    save();
  }

  /* 站根路径：从 growth.js 自己的地址推，如 ../../../growth.js → ../../..（绝对化由浏览器处理） */
  var ROOT = '';
  try {
    if (document.currentScript && document.currentScript.src) {
      ROOT = document.currentScript.src.replace(/growth\.js(\?.*)?$/, '');
    }
  } catch (e) {}

  function injectStyle() {
    if (document.getElementById('lj-note-css')) return;
    var st = document.createElement('style');
    st.id = 'lj-note-css';
    st.textContent =
      '.win .lj-note{margin-top:7px;font-size:12.5px;line-height:1.6;font-weight:700;color:#5f7d6c}' +
      '.win .lj-note a{color:#1f7a56;text-decoration:none;font-weight:800;' +
      'border-bottom:1px dashed rgba(34,181,115,.55);padding-bottom:1px}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* 在「全对啦」卡里补一句：这次记下了，你已经会几个 */
  function injectNote(el) {
    if (!el || el.querySelector('.lj-note')) return;
    var n = Object.keys(G.done || {}).length;
    injectStyle();
    var d = document.createElement('div');
    d.className = 'lj-note';
    d.innerHTML = '\ud83c\udf31 ' +
      (n <= 1 ? '\u8bb0\u4e0b\u4e86\uff0c\u8fd9\u662f\u7b2c 1 \u4e2a'
              : '\u8bb0\u4e0b\u4e86\uff0c\u4f60\u5df2\u7ecf\u4f1a ' + n + ' \u4e2a\u4e86') +
      (ROOT ? ' <a href="' + ROOT + 'growth.html">\u770b\u770b \u2192</a>' : '');
    var btn = el.querySelector('button');
    if (btn && btn.parentNode === el) el.insertBefore(d, btn);
    else el.appendChild(d);
  }

  /* 观察「全对啦」出现 */
  function watchWin(key, name) {
    var fired = false;
    function check() {
      var el = document.querySelector('.win');
      if (!el) return;
      if (!fired) {
        fired = true;
        markDone(key, name);
      }
      injectNote(el);
    }
    try {
      var mo = new MutationObserver(check);
      mo.observe(document.body, { childList: true, subtree: true });
      setTimeout(check, 800);
    } catch (e) {
      document.addEventListener('DOMContentLoaded', function () {
        setTimeout(check, 2500);
      });
    }
  }

  /* 暴露给页面用（以后要主动记录时） */
  window.LJ_G = {
    key: KEY,
    read: function () { return load(); },
    done: markDone,
    seen: markSeen
  };

  try {
    load();
    var key = here();
    var name = pageName();
    markSeen(key, name);
    watchWin(key, name);
  } catch (e) {}
})();
