/* 游戏页外壳：统一的顶部信息、HUD 数字条、结果弹层。
   所有游戏都用 LJ.startGame / LJ.addChip / LJ.showResult 这三样。 */
(function (LJ) {
  'use strict';

  var overlayEl = null;

  function closeResult() {
    if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
    overlayEl = null;
  }

  /* opts: stars, title, sub, stats[{k,v}], cat */
  function showResult(opts) {
    closeResult();
    var statsHtml = '';
    if (opts.stats && opts.stats.length) {
      statsHtml = '<div class="result-stats">' + opts.stats.map(function (s) {
        return '<div><span>' + s.k + '</span><b>' + s.v + '</b></div>';
      }).join('') + '</div>';
    }

    var ov = LJ.el('div', 'overlay');
    ov.innerHTML =
      '<div class="result">' +
        '<div class="stars">' + LJ.starHtml(opts.stars) + '</div>' +
        '<h2>' + opts.title + '</h2>' +
        '<p class="result-sub">' + (opts.sub || '') + '</p>' +
        statsHtml +
        '<div class="result-actions">' +
          '<button class="btn" type="button" data-act="again">再玩一次</button>' +
          '<a class="btn ghost" href="#/cat/' + opts.cat + '">换个游戏</a>' +
        '</div>' +
        '<a class="result-link" href="#/games">看看全部 ' + LJ.DEFS.length + ' 个游戏</a>' +
      '</div>';

    document.body.appendChild(ov);
    overlayEl = ov;

    // 结算语音：三颗星给奖励，否则一句「再来一次」
    if (opts.stars >= 3) LJ.fx.win();
    else LJ.fx.tryAgain();

    ov.querySelector('[data-act="again"]').addEventListener('click', function () {
      closeResult();
      LJ.render();
    });
    ov.addEventListener('click', function (e) {
      if (e.target === ov) closeResult();
    });
  }

  function startGame(root, id) {
    var m = LJ.META[id];
    root.innerHTML = '';
    var wrap = LJ.el('section', 'game');
    wrap.innerHTML =
      '<div class="game-bar">' +
        '<a class="back" href="#/cat/' + m.cat + '">← ' + m.catName + '</a>' +
        '<div class="game-side">' + LJ.bestChipHtml(id) + '<a class="btn ghost sm" href="#/games">全部游戏</a></div>' +
      '</div>' +
      '<div class="game-head">' +
        '<h1 class="game-title">' + m.name + '</h1>' +
        '<p class="game-how">' + m.how + '</p>' +
      '</div>' +
      '<div class="hud"></div>' +
      '<div class="stage"></div>';
    root.appendChild(wrap);

    var stage = wrap.querySelector('.stage');
    stage.style.setProperty('--c', m.color);
    stage.style.setProperty('--soft', m.soft);

    return { stage: stage, hud: wrap.querySelector('.hud'), meta: m, wrap: wrap };
  }

  function addChip(hud, label, value) {
    var chip = LJ.el('span', 'hud-chip');
    var lb = LJ.el('span', '', label);
    var vv = LJ.el('b', '', value);
    chip.appendChild(lb);
    chip.appendChild(vv);
    hud.appendChild(chip);
    return {
      set: function (v) { vv.textContent = v; },
      el: chip
    };
  }

  LJ.closeResult = closeResult;
  LJ.showResult = showResult;
  LJ.startGame = startGame;
  LJ.addChip = addChip;
})(window.LJ);
