/* 找不同
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'diff', cat:'observe', name:'找不同', icon:'🔍', desc:'两幅图藏着 5 处不同，全部找出来', tag:'观察力', time:'2–3 分钟', bestMode:'min', bestUnit:'秒',
      how:'左右两张图有 5 处不一样。找到一处就点一下，两张图会一起标绿；点错了会轻轻摇一摇。'},
    function (root) {
      var s = startGame(root, 'diff');
      var POOL = ['🍎','🍌','🍇','🍓','🍑','🍐','🥕','🌽','🐱','🐶','🐰','🐼','🦊','🐸','🐷','🐵','🌼','🌷','🌻','🍀','⭐','🎈','🚗','🚲','⚽','🎁','🍄','🧩'];
      var base = shuffle(POOL).slice(0, 16);
      var idxs = shuffle(base.map(function(_, i){ return i; })).slice(0, 5);
      var isDiff = {};
      idxs.forEach(function(i){ isDiff[i] = true; });
      var other = base.slice();
      idxs.forEach(function(i){
        var r, guard = 0;
        do { r = pick(POOL); guard++; } while (guard < 60 && (r === base[i] || other.indexOf(r) > -1));
        other[i] = r;
      });

      var found = 0, errors = 0;
      var done = {};
      var t0 = Date.now();

      var hudFound = addChip(s.hud, '已找到', '0 / 5');
      var hudTime = addChip(s.hud, '用时', '0:00');
      var hudErr = addChip(s.hud, '看错', '0');

      var board = el('div', 'diff-board');
      var cellsA = [], cellsB = [];

      function makePanel(arr, store, label){
        var p = el('div', 'diff-panel');
        p.appendChild(el('div', 'diff-panel-label', label));
        var g = el('div', 'diff-grid');
        arr.forEach(function(emo, i){
          var b = el('button', 'diff-cell', emo);
          b.type = 'button';
          b.addEventListener('click', function(){ hit(i); });
          g.appendChild(b);
          store.push(b);
        });
        p.appendChild(g);
        return p;
      }

      board.appendChild(makePanel(base, cellsA, '左图'));
      board.appendChild(makePanel(other, cellsB, '右图'));
      s.stage.appendChild(board);
      s.stage.appendChild(el('p', 'stage-note', '提示：先看整体，再一格一格比对。'));

      function hit(i){
        if (done[i]) return;
        if (!isDiff[i]){
          errors++;
          hudErr.set(errors);
          LJ.fx.wrong();
          flash([cellsA[i], cellsB[i]], 'wrong');
          return;
        }
        done[i] = true;
        found++;
        cellsA[i].classList.add('ok');
        cellsB[i].classList.add('ok');
        hudFound.set(found + ' / 5');
        LJ.fx.right();
        if (found === 5){ setTimeout(finish, 380); }
      }

      var timer = setInterval(function(){
        hudTime.set(fmtClock((Date.now() - t0) / 1000));
      }, 500);

      function finish(){
        clearInterval(timer);
        var secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        var stars = errors === 0 ? 3 : (errors <= 2 ? 2 : 1);
        var isBest = recordBest('diff', secs);
        showResult({
          stars: stars,
          title: '五处都找到啦',
          sub: errors === 0 ? '一处都没点错，眼睛真尖。' : ('看错 ' + errors + ' 次，再玩一次试试更快。'),
          stats: [
            {k:'用时', v: fmtClock(secs)},
            {k:'看错', v: errors + ' 次'},
            {k:'本机最佳', v: isBest ? '刚刷新' : (getBest('diff') ? fmtClock(getBest('diff')) : '—')}
          ],
          cat: 'observe'
        });
      }

      return function(){ clearInterval(timer); };
  
    }
  );
})(window.LJ);
