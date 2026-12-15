/* 找相同
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'same', cat:'observe', name:'找相同', icon:'🪞', desc:'十二张卡片里，找出完全一样的两张', tag:'观察力', time:'1–2 分钟', bestMode:'min', bestUnit:'秒',
      how:'卡片上的图案和底色都算数。点第一张，再点第二张；完全一样就是找到了。'},
    function (root) {
      var s = startGame(root, 'same');
      var POOL = ['🐱','🐶','🦊','🐼','🐰','🐸','🐵','🦁','🐯','🐷','🐨','🐮'];
      var TINTS = ['#E8F1FF','#FFEDE4','#E6F9EF','#EFEAFF','#FFE9F0','#FFF3D6','#E7F7FB'];

      var emos = shuffle(POOL).slice(0, 12);
      var a = 0;
      var b = 1 + Math.floor(Math.random() * 11);
      var tA = pick(TINTS);
      var cards = emos.map(function(e){
        return {emoji:e, tint:pick(TINTS)};
      });
      cards[b].emoji = cards[a].emoji;
      cards[a].tint = tA;
      cards[b].tint = tA;

      var errors = 0, first = -1;
      var t0 = Date.now();
      var hudErr = addChip(s.hud, '选错', '0');
      var hudTime = addChip(s.hud, '用时', '0:00');

      var grid = el('div', 'same-grid');
      var nodes = [];
      cards.forEach(function(c, i){
        var btn = el('button', 'same-card');
        btn.type = 'button';
        btn.style.background = c.tint;
        btn.appendChild(el('span', '', c.emoji));
        btn.addEventListener('click', function(){ tap(i, btn); });
        grid.appendChild(btn);
        nodes.push(btn);
      });
      s.stage.appendChild(grid);
      s.stage.appendChild(el('p', 'stage-note', '图案和底色都相同，才算「完全一样」。'));

      function tap(i, node){
        if (node.classList.contains('ok')) return;
        if (first === -1){
          first = i;
          node.classList.add('sel');
          return;
        }
        if (first === i){
          node.classList.remove('sel');
          first = -1;
          return;
        }
        var same = cards[first].emoji === cards[i].emoji && cards[first].tint === cards[i].tint;
        var prev = nodes[first];
        if (same){
          nodes[first].classList.remove('sel');
          nodes[first].classList.add('ok');
          node.classList.add('ok');
          LJ.fx.right();
          setTimeout(finish, 420);
        } else {
          errors++;
          hudErr.set(errors);
          LJ.fx.wrong();
          prev.classList.remove('sel');
          flash([prev, node], 'wrong');
          first = -1;
        }
      }

      var timer = setInterval(function(){
        hudTime.set(fmtClock((Date.now() - t0) / 1000));
      }, 500);

      function finish(){
        clearInterval(timer);
        var secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        var stars = errors === 0 ? 3 : (errors <= 2 ? 2 : 1);
        recordBest('same', secs);
        showResult({
          stars: stars,
          title: '找到啦，是一对',
          sub: errors === 0 ? '一次就选中，观察得很稳。' : ('选错 ' + errors + ' 次，下次先看图案再看底色。'),
          stats: [
            {k:'用时', v: fmtClock(secs)},
            {k:'选错', v: errors + ' 次'},
            {k:'本机最佳', v: getBest('same') ? fmtClock(getBest('same')) : '—'}
          ],
          cat: 'observe'
        });
      }

      return function(){ clearInterval(timer); };
  
    }
  );
})(window.LJ);
