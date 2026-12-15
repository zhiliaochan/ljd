/* 小小逻辑岛 · 核心库
   工具函数、本地成绩、声音合成、游戏注册表。
   全局命名空间：window.LJ */
window.LJ = window.LJ || {};

(function (LJ) {
  'use strict';

  /* ---------- 通用工具 ---------- */
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + pad2(sec % 60);
  }

  function flash(nodes, cls) {
    nodes.forEach(function (n) {
      if (!n) return;
      n.classList.add(cls);
      setTimeout(function () { n.classList.remove(cls); }, 420);
    });
  }

  function shakeNode(n) {
    if (!n) return;
    n.classList.add('shake');
    setTimeout(function () { n.classList.remove('shake'); }, 400);
  }

  function starHtml(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '<i>★</i>';
    return s;
  }

  /* ---------- 本机最佳成绩 ---------- */
  function getBest(id) {
    try {
      var v = localStorage.getItem('lj_best_' + id);
      return v == null ? null : parseFloat(v);
    } catch (e) { return null; }
  }

  function recordBest(id, value) {
    var m = LJ.META[id];
    if (!m) return false;
    var cur = getBest(id);
    var better = (cur == null) || (m.bestMode === 'min' ? value < cur : value > cur);
    if (better) {
      try { localStorage.setItem('lj_best_' + id, String(value)); } catch (e) {}
    }
    return better;
  }

  function bestChipHtml(id) {
    var v = getBest(id);
    if (v == null) return '';
    var m = LJ.META[id];
    var show = m.bestMode === 'min' ? fmtClock(v) : v + (m.bestUnit || '');
    return '<span class="best-chip">本机最佳 ' + show + '</span>';
  }

  /* ---------- 声音合成（Web Audio） ---------- */
  var AC = null;

  function ac() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { AC = new C(); } catch (e) { return null; }
    }
    if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
    return AC;
  }

  function instrumentNote(ins, t, f, dur) {
    var ctx = ac();
    if (!ctx) return;
    var out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(ctx.destination);

    if (ins === 'drum') {
      var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.26), ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      }
      var src = ctx.createBufferSource(); src.buffer = buf;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      var ng = ctx.createGain(); ng.gain.value = 0.5;
      src.connect(lp); lp.connect(ng); ng.connect(out);
      src.start(t);
      var thr = ctx.createOscillator();
      thr.type = 'sine';
      thr.frequency.setValueAtTime(130, t);
      thr.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      var tg = ctx.createGain();
      tg.gain.setValueAtTime(0.6, t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      thr.connect(tg); tg.connect(out);
      thr.start(t); thr.stop(t + 0.22);
      return;
    }

    var o = ctx.createOscillator();
    var g = ctx.createGain();
    var peak = 0.22;

    if (ins === 'piano') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.7);
      var o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(f * 2, t);
      var g2 = ctx.createGain();
      g2.gain.setValueAtTime(peak * 0.32, t);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.1);
      o2.connect(g2); g2.connect(out);
      o2.start(t); o2.stop(t + dur * 1.15);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur * 1.75);
    } else if (ins === 'violin') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 0.994, t);
      o.frequency.linearRampToValueAtTime(f, t + 0.09);
      var lfo = ctx.createOscillator();
      lfo.frequency.value = 5.6;
      var lg = ctx.createGain();
      lg.gain.value = f * 0.006;
      lfo.connect(lg); lg.connect(o.frequency);
      var filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 2300;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * 0.8, t + 0.12);
      g.gain.setValueAtTime(peak * 0.8, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.25);
      o.connect(filt); filt.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur * 1.3);
      lfo.start(t); lfo.stop(t + dur * 1.3);
    } else {
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.1);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur * 1.15);
    }
  }

  function playMelody(ins) {
    var ctx = ac();
    if (!ctx) return false;
    var t0 = ctx.currentTime + 0.1;
    if (ins === 'drum') {
      for (var i = 0; i < 4; i++) instrumentNote('drum', t0 + i * 0.42, 0, 0.3);
      return true;
    }
    var notes = [523.25, 659.25, 783.99, 659.25];
    notes.forEach(function (f, i) {
      instrumentNote(ins, t0 + i * 0.4, f, 0.36);
    });
    return true;
  }

  function clickSound(t, accent) {
    var ctx = ac();
    if (!ctx) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(accent ? 1760 : 1320, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.08);
  }

  /* ---------- 语音反馈 ---------- */
  // 音频在 assets/audio/，文件缺失时自动退化为系统语音合成，不会报错中断
  var VOICE = {
    right: { file: 'assets/audio/right.mp3', text: '做对了' },
    wrong: { file: 'assets/audio/wrong.mp3', text: '有点问题，再想想' },
    win:   { file: 'assets/audio/win.mp3',   text: '宝贝真棒，全对了' },
    try:   { file: 'assets/audio/try.mp3',   text: '不错哦，再来一次' }
  };
  // 同一类语音的最小间隔（毫秒）：连对很多次时不要一句话反复刷
  var VOICE_GAP = { right: 2600, wrong: 3800 };
  var voiceClips = {};
  var voiceAt = {};
  var soundOn = null;

  function soundEnabled() {
    if (soundOn === null) {
      try { soundOn = localStorage.getItem('lj_sound') !== 'off'; }
      catch (e) { soundOn = true; }
    }
    return soundOn;
  }

  function clipOf(key) {
    if (voiceClips[key]) return voiceClips[key];
    var v = VOICE[key];
    if (!v || typeof Audio === 'undefined') return null;
    var a = new Audio();
    a.preload = 'auto';
    a.src = v.file;
    a.addEventListener('error', function () { a.__failed = true; });
    voiceClips[key] = a;
    return a;
  }

  function speakFallback(key) {
    var v = VOICE[key];
    if (!v || !window.speechSynthesis) return;
    try {
      var u = new SpeechSynthesisUtterance(v.text);
      u.lang = 'zh-CN';
      u.rate = 0.92;
      u.pitch = 1.1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function silenceAll() {
    Object.keys(voiceClips).forEach(function (k) {
      var a = voiceClips[k];
      if (!a) return;
      try { a.pause(); a.currentTime = 0; } catch (e) {}
    });
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  function voice(key) {
    if (!soundEnabled()) return false;
    var gap = VOICE_GAP[key] || 0;
    var now = Date.now();
    if (gap && voiceAt[key] && now - voiceAt[key] < gap) return false;
    voiceAt[key] = now;

    var a = clipOf(key);
    if (!a || a.__failed) { speakFallback(key); return true; }

    // 一次只响一句，新反馈打断旧的
    Object.keys(voiceClips).forEach(function (k) {
      if (k === key) return;
      var o = voiceClips[k];
      if (o) { try { o.pause(); o.currentTime = 0; } catch (e) {} }
    });
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }

    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) p.catch(function () { speakFallback(key); });
    } catch (e) { speakFallback(key); }
    return true;
  }

  LJ.fx = {
    say: voice,
    right: function () { return voice('right'); },
    wrong: function () { return voice('wrong'); },
    win: function () { return voice('win'); },
    tryAgain: function () { return voice('try'); },
    enabled: soundEnabled,
    setEnabled: function (on) {
      soundOn = !!on;
      try { localStorage.setItem('lj_sound', soundOn ? 'on' : 'off'); } catch (e) {}
      if (!soundOn) silenceAll();
      return soundOn;
    },
    toggle: function () { return LJ.fx.setEnabled(!soundEnabled()); }
  };

  /* ---------- 游戏注册表 ---------- */
  // 每个游戏文件调用 LJ.register(def, mount)。
  // def 字段：id cat name icon desc how tag time bestMode bestUnit
  LJ.CATS = [];          // 由 js/data.js 填充
  LJ.DEFS = [];          // 已注册游戏的数据
  LJ.GAMES = {};         // id -> mount 函数
  LJ.META = {};          // id -> 合并了分类颜色等信息的完整元数据

  // 每个能力一个文件夹（js/games/observe、hearing…），文件夹里的 _list.js
  // 用引擎把自己这一批游戏文件名登记进来，boot 再按需要去加载。
  LJ.SOURCES = [];
  LJ.gameFiles = function (cat, files) {
    if (!cat || !files || !files.length) return;
    LJ.SOURCES.push({ cat: cat, files: files });
  };

  LJ.register = function (def, mount) {
    if (!def || !def.id || typeof mount !== 'function') {
      throw new Error('LJ.register(def, mount) 参数不完整');
    }
    if (LJ.GAMES[def.id]) {
      throw new Error('游戏 id 重复：' + def.id);
    }
    LJ.DEFS.push(def);
    LJ.GAMES[def.id] = mount;
  };

  LJ.boot = function () {
    LJ.DEFS.forEach(function (def) {
      var c = LJ.CATS.filter(function (x) { return x.id === def.cat; })[0];
      LJ.META[def.id] = {
        id: def.id, name: def.name, icon: def.icon, desc: def.desc, how: def.how,
        tag: def.tag, time: def.time,
        cat: def.cat,
        catName: c ? c.name : '',
        color: c ? c.color : '#2D7FF9',
        soft: c ? c.soft : '#E8F1FF',
        bestMode: def.bestMode, bestUnit: def.bestUnit
      };
    });
    LJ.CATS.forEach(function (c) {
      c.games = LJ.DEFS.filter(function (g) { return g.cat === c.id; });
    });
  };

  /* ---------- 导出 ---------- */
  LJ.el = el;
  LJ.shuffle = shuffle;
  LJ.pick = pick;
  LJ.pad2 = pad2;
  LJ.fmtClock = fmtClock;
  LJ.flash = flash;
  LJ.shakeNode = shakeNode;
  LJ.starHtml = starHtml;
  LJ.getBest = getBest;
  LJ.recordBest = recordBest;
  LJ.bestChipHtml = bestChipHtml;
  LJ.ac = ac;
  LJ.instrumentNote = instrumentNote;
  LJ.playMelody = playMelody;
  LJ.clickSound = clickSound;
})(window.LJ);
