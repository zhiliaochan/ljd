/* 页面视图与路由：首页 / 游戏库 / 能力分类 / 家长指南 / 关于 */
(function (LJ) {
  'use strict';

  var app = document.getElementById('app');
  var currentCleanup = null;

  function metaOf(id) {
    return LJ.DEFS.filter(function (g) { return g.id === id; })[0];
  }

  /* ---------- 卡片 ---------- */
  function catCardHtml(c) {
    return '<a class="cat" href="#/cat/' + c.id + '" style="--c:' + c.color + ';--soft:' + c.soft + '">' +
      '<span class="cat-ico">' + c.icon + '</span>' +
      '<span class="cat-main">' +
        '<span class="cat-name"><span>' + c.name + '</span>' +
        '<span class="cat-count">' + c.games.length + ' 个游戏</span></span>' +
        '<span class="cat-games">' + c.games.map(function (g) { return g.name; }).join(' · ') + '</span>' +
      '</span>' +
      '<span class="cat-arrow">→</span>' +
    '</a>';
  }

  function gameCardHtml(g) {
    var m = LJ.META[g.id];
    return '<a class="card" href="#/game/' + m.id + '" style="--c:' + m.color + ';--soft:' + m.soft + '">' +
      '<div class="card-art"><span>' + m.icon + '</span></div>' +
      '<div class="card-body">' +
        '<h3>' + m.name + '</h3>' +
        '<p>' + m.desc + '</p>' +
        '<span class="tag">' + m.tag + ' · ' + m.time + '</span>' +
      '</div>' +
      '<span class="card-go">→</span>' +
    '</a>';
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    document.title = '小小逻辑岛 · 幼儿逻辑小游戏';
    var prefer = ['catch', 'diff', 'pattern', 'riddle'];
    var picks = prefer.filter(function (id) { return !!metaOf(id); })
      .map(function (id) { return gameCardHtml(metaOf(id)); })
      .join('');
    var total = LJ.DEFS.length;

    app.innerHTML =
      '<section class="hero">' +
        '<div class="hero-txt">' +
          '<span class="eyebrow">4 – 7 岁 · 免费小游戏</span>' +
          '<h1>先选一项<span class="hl">能力</span>，<br>再挑一个小游戏</h1>' +
          '<p class="lede">五种能力、' + total + ' 个小游戏。<b>观察、倾听、判断、反应、推理</b>，每一样都能在家练。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn" href="#/games">从游戏库开始</a>' +
            '<a class="btn ghost" href="#/guide">家长怎么陪玩</a>' +
          '</div>' +
          '<div class="hero-facts"><span><b>' + total + '</b>个游戏</span><span><b>' + LJ.CATS.length + '</b>项能力</span><span><b>5–10</b>分钟一次</span></div>' +
        '</div>' +
        '<div class="hero-art" aria-hidden="true">' +
          '<div class="art-ring"></div>' +
          '<div class="art-card a1"><span>🔍</span><span>找不同</span></div>' +
          '<div class="art-card a2"><span>🍎</span><span>接果果</span></div>' +
          '<div class="art-card a3"><span>🔢</span><span>找规律</span></div>' +
        '</div>' +
      '</section>' +

      '<section class="sec">' +
        '<div class="sec-head"><h2>五大能力</h2><span>点击进入，挑一个玩</span></div>' +
        '<div class="cats">' + LJ.CATS.map(catCardHtml).join('') + '</div>' +
      '</section>' +

      '<section class="sec">' +
        '<div class="sec-head"><h2>先试试这几个</h2><a class="sec-more" href="#/games">全部 ' + total + ' 个 →</a></div>' +
        '<div class="cards picks">' + picks + '</div>' +
      '</section>' +

      '<section class="sec">' +
        '<div class="sec-head"><h2>怎么玩</h2><span>三步就够</span></div>' +
        '<div class="steps">' +
          '<div class="step"><span class="step-n">1</span><h3>选一项能力</h3><p>观察、倾听、判断、反应、推理，今天是哪一样？孩子自己点。</p></div>' +
          '<div class="step"><span class="step-n">2</span><h3>玩 5–10 分钟</h3><p>一两个游戏就够。不追关卡，玩完就停，明天还想玩才有用。</p></div>' +
          '<div class="step"><span class="step-n">3</span><h3>聊聊怎么发现的</h3><p>问一句「你是怎么找到的？」，让孩子把思路说出来。</p></div>' +
        '</div>' +
      '</section>';
  }

  /* ---------- 游戏库 ---------- */
  function renderLibrary() {
    document.title = '游戏库 · 小小逻辑岛';
    var chips = '<button class="chip on" type="button" data-cat="all">全部 ' + LJ.DEFS.length + '</button>' +
      LJ.CATS.map(function (c) {
        return '<button class="chip" type="button" data-cat="' + c.id + '">' + c.icon + ' ' + c.name + '</button>';
      }).join('');

    app.innerHTML =
      '<section class="page-head">' +
        '<span class="eyebrow">游戏库</span>' +
        '<h1>' + LJ.DEFS.length + ' 个小游戏，按能力挑</h1>' +
        '<p class="lede">每个游戏 1–3 分钟，随时可以停。不用注册，成绩只保存在这台设备上。</p>' +
      '</section>' +
      '<div class="chips" id="filterChips">' + chips + '</div>' +
      '<div class="cards" id="libGrid"></div>';

    var grid = document.getElementById('libGrid');
    var chipBox = document.getElementById('filterChips');

    function paint(cat) {
      var list = cat === 'all' ? LJ.DEFS : LJ.DEFS.filter(function (g) { return g.cat === cat; });
      grid.innerHTML = list.map(gameCardHtml).join('');
    }
    paint('all');

    chipBox.addEventListener('click', function (e) {
      var btn = e.target.closest('.chip');
      if (!btn) return;
      Array.prototype.forEach.call(chipBox.querySelectorAll('.chip'), function (c) { c.classList.remove('on'); });
      btn.classList.add('on');
      paint(btn.getAttribute('data-cat'));
    });
  }

  /* ---------- 能力分类 ---------- */
  function renderCat(catId) {
    var c = LJ.CATS.filter(function (x) { return x.id === catId; })[0];
    if (!c) { location.hash = '#/'; return; }
    document.title = c.name + ' · 小小逻辑岛';
    app.innerHTML =
      '<a class="back" href="#/" style="margin-top:22px;display:inline-flex">← 返回五大能力</a>' +
      '<div class="cat-head" style="--c:' + c.color + ';--soft:' + c.soft + '">' +
        '<span class="cat-head-ico">' + c.icon + '</span>' +
        '<div><h1>' + c.name + '</h1><p>' + c.desc + ' · 共 ' + c.games.length + ' 个游戏</p></div>' +
      '</div>' +
      '<div class="cards">' + c.games.map(gameCardHtml).join('') + '</div>' +
      '<div class="cat-tip"><b>陪玩提示：</b>' + c.tip + '</div>';
  }

  /* ---------- 家长指南 ---------- */
  function renderGuide() {
    document.title = '家长指南 · 小小逻辑岛';
    var rows = LJ.DEFS.map(function (g) {
      var m = LJ.META[g.id];
      return '<div class="row"><b>' + m.name + '</b><i>' + m.tag + ' · ' + m.time + '</i><span>' + m.desc + '</span></div>';
    }).join('');

    app.innerHTML =
      '<section class="page-head">' +
        '<span class="eyebrow">家长指南</span>' +
        '<h1>怎么陪，比玩几关更重要</h1>' +
        '<p class="lede">这些游戏都不难。真正有用的，是玩完之后那两分钟聊天。</p>' +
      '</section>' +

      '<div class="guide-block">' +
        '<h2>一句话原则</h2>' +
        '<p>一次 5–10 分钟，一天 1–2 次。孩子想停就停，比刷通关卡重要得多。</p>' +
        '<p><b>安静的游戏放前面，跑跳类的放后面。</b>比如先玩找不同、找规律，最后再来 1 分钟接果果，孩子更容易收得住。</p>' +
      '</div>' +

      '<div class="guide-block">' +
        '<h2>' + LJ.DEFS.length + ' 个游戏速查</h2>' +
        '<div class="rows">' + rows + '</div>' +
      '</div>' +

      '<div class="guide-block">' +
        '<h2>玩完可以这样问</h2>' +
        '<div class="guide-grid">' +
          '<div class="guide-item"><b>「你是怎么发现的？」</b><span>让孩子把过程讲出来，比答对更能看出思路。</span></div>' +
          '<div class="guide-item"><b>「还有别的办法吗？」</b><span>一个问题两种解法，是很好的思维练习。</span></div>' +
          '<div class="guide-item"><b>「差一点点，再来一次？」</b><span>把失败说成差一点，孩子才愿意再试。</span></div>' +
          '<div class="guide-item"><b>「你教教我。」</b><span>让孩子当小老师讲规则，理解会更牢。</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="guide-block">' +
        '<h2>常见问题</h2>' +
        '<div class="qa"><b>孩子答错了，要不要马上纠正？</b><span>先等 5 秒，让他自己发现。真错得离谱，再一起回看题目问「我们再看一眼这里」。</span></div>' +
        '<div class="qa"><b>需要认字吗？</b><span>不需要。游戏里主要靠图形、声音和数字，文字是给家长看的。</span></div>' +
        '<div class="qa"><b>玩多久合适？</b><span>4–5 岁每次 5 分钟，6–7 岁可以到 10 分钟。一天别超过两次，中间要远眺休息。</span></div>' +
        '<div class="qa"><b>成绩会保存吗？</b><span>会，但只存在这台设备上（浏览器本地），不会上传，也没有账号。</span></div>' +
      '</div>';
  }

  /* ---------- 关于 ---------- */
  function renderAbout() {
    document.title = '关于 · 小小逻辑岛';
    app.innerHTML =
      '<section class="page-head">' +
        '<span class="eyebrow">关于</span>' +
        '<h1>给 4–7 岁孩子的思维小岛</h1>' +
        '<p class="lede">佳栋工作室做的幼小衔接练习。不是课程，是' + LJ.DEFS.length + ' 个可以随手玩几分钟的小游戏。</p>' +
      '</section>' +
      '<div class="guide-block">' +
        '<h2>为什么做这个</h2>' +
        '<p>幼小衔接真正要练的，不是提前学拼音算术，而是坐得住、看得细、听得清、说得出理由。这些能力可以在游戏里练，也可以在游戏后的一段对话里练。</p>' +
        '<p>所以这里的每个游戏都很短，也没有排行榜和连击奖励——不想让孩子为了奖励一直刷。</p>' +
      '</div>' +
      '<div class="guide-block">' +
        '<h2>内容原则</h2>' +
        '<div class="guide-grid">' +
          '<div class="guide-item"><b>免费，无广告</b><span>没有内购、没有弹窗、没有跳转。</span></div>' +
          '<div class="guide-item"><b>不用注册</b><span>打开就能玩，也不收集任何个人信息。</span></div>' +
          '<div class="guide-item"><b>成绩只在本地</b><span>最佳成绩保存在你自己的浏览器里，可以随时清空。</span></div>' +
          '<div class="guide-item"><b>一次几分钟</b><span>每个游戏 1–3 分钟，方便随时停。</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="guide-block">' +
        '<h2>更新记录</h2>' +
        '<p><b>2026.12</b>　工程化拆分：一个游戏一个文件，新增游戏只需加一个 js 文件。</p>' +
        '<p><b>2026.12</b>　上线十二个小游戏、家长指南与游戏库筛选。</p>' +
        '<p><b>2026.12</b>　发布首页：五大能力分类入口。</p>' +
      '</div>';
  }

  /* ---------- 路由 ---------- */
  function setNav(key) {
    var links = document.querySelectorAll('.nav-links a');
    Array.prototype.forEach.call(links, function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === key);
    });
  }

  function render() {
    if (currentCleanup) {
      try { currentCleanup(); } catch (e) {}
      currentCleanup = null;
    }
    LJ.closeResult();

    var raw = (location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('/').filter(function (x) { return x; });

    if (parts[0] === 'game' && parts[1] && LJ.GAMES[parts[1]]) {
      setNav('games');
      app.innerHTML = '';
      currentCleanup = LJ.GAMES[parts[1]](app);
      document.title = LJ.META[parts[1]].name + ' · 小小逻辑岛';
    } else if (parts[0] === 'cat' && parts[1]) {
      setNav('home');
      renderCat(parts[1]);
    } else if (parts[0] === 'games') {
      setNav('games');
      renderLibrary();
    } else if (parts[0] === 'guide') {
      setNav('guide');
      renderGuide();
    } else if (parts[0] === 'about') {
      setNav('about');
      renderAbout();
    } else {
      setNav('home');
      renderHome();
    }
    window.scrollTo(0, 0);
  }

  LJ.render = render;

  /* 导航上的语音开关（状态记在本机） */
  (function () {
    var btn = document.getElementById('soundBtn');
    if (!btn) return;
    function sync() {
      var on = LJ.fx.enabled();
      btn.classList.toggle('off', !on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.title = on ? '语音提示：开（点击关闭）' : '语音提示：关（点击打开）';
    }
    btn.addEventListener('click', function () {
      LJ.fx.toggle();
      sync();
    });
    sync();
  })();
  LJ.routes = { renderHome: renderHome, renderLibrary: renderLibrary, renderCat: renderCat, renderGuide: renderGuide, renderAbout: renderAbout };
})(window.LJ);
