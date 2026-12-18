/* ============================================================
 * 佳栋成长乐园 · 勋章同步 + 最简注册（前端）
 * ------------------------------------------------------------
 * 上线时只改下面两行：API 地址、ON 开关
 * ============================================================ */
window.LJ_REPORT = (function () {
  'use strict';

  /* ======== 上线时改这两处 ======== */
  var API = 'https://daguai.net/ljd/report.php';   // ① 换成真实地址
  var ON = false;                                   // ② 服务器通了改成 true
  /* ============================== */

  var K_CODE = 'lj_report_code';
  var K_NAME = 'lj_report_name';
  var K_LAST = 'lj_report_last';
  var QUIET = 5 * 60 * 1000;     // 5 分钟内同一份数据不重发

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
      return v;
    } catch (e) { return null; }
  }

  function getCode() {
    return (ls(K_CODE) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function setCode(c) {
    var clean = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (clean.length < 4) return '';
    ls(K_CODE, clean);
    return clean;
  }

  function clearCode() {
    try { localStorage.removeItem(K_CODE); localStorage.removeItem(K_NAME); } catch (e) {}
  }

  function getName() { return ls(K_NAME) || ''; }

  function sig(d) {
    return [d.code, d.played, d.times, d.cats, (d.detail || []).length].join('|');
  }

  function post(act, obj, opt) {
    if (!ON || !API) return Promise.resolve({ ok: false, off: 1 });
    var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + 'act=' + act;
    var body = JSON.stringify(obj || {});

    if (window.fetch) {
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body,
        keepalive: !!(opt && opt.keepalive),
        mode: 'cors',
        credentials: 'omit'
      }).then(function (r) {
        return r.json().catch(function () { return {}; });
      }).catch(function () { return { ok: false, net: 1 }; });
    }

    return new Promise(function (resolve) {
      try {
        var x = new XMLHttpRequest();
        x.open('POST', url, true);
        x.setRequestHeader('Content-Type', 'application/json');
        x.timeout = 10000;
        x.onload = function () {
          var r = {};
          try { r = JSON.parse(x.responseText); } catch (e) {}
          resolve(r);
        };
        x.onerror = x.ontimeout = function () { resolve({ ok: false, net: 1 }); };
        x.send(body);
      } catch (e) { resolve({ ok: false, net: 1 }); }
    });
  }

  function send(data, opt) {
    if (!ON || !API) return Promise.resolve({ ok: false, off: 1 });
    if (!data || !data.code) return Promise.resolve({ ok: false, nocode: 1 });
    var code = String(data.code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) return Promise.resolve({ ok: false, badcode: 1 });

    var payload = {
      code: code,
      name: String(data.name || '').slice(0, 20),
      age: String(data.age || '').slice(0, 10),
      detail: Array.isArray(data.detail) ? data.detail : []
    };

    var force = !!(opt && opt.force);
    if (!force) {
      var last = ls(K_LAST) || '';
      var at = parseInt(last.split('@')[1] || '0', 10);
      if (last.indexOf(sig(payload) + '@') === 0 && Date.now() - at < QUIET) {
        return Promise.resolve({ ok: true, skip: 'quiet' });
      }
    }
    ls(K_LAST, sig(payload) + '@' + Date.now());

    return post('push', payload, { keepalive: true });
  }

  return {
    api: API,
    enabled: ON,
    getCode: getCode,
    setCode: setCode,
    clearCode: clearCode,
    getName: getName,
    setName: function (n) { ls(K_NAME, String(n || '').slice(0, 20)); },
    send: send,
    reg: function (name, pass, from) {
      return post('reg', { name: name, pass: pass, from: from || '' });
    },
    login: function (name, pass) {
      return post('login', { name: name, pass: pass });
    },
    changePass: function (name, oldPass, newPass) {
      return post('chpass', { name: name, old: oldPass, pass: newPass });
    }
  };
})();
