/* 对号入座
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'shadows', cat:'observe', name:'对号入座', icon:'🎯', desc:'先点物品，再点它对应的影子', tag:'观察力', time:'2 分钟', bestMode:'min', bestUnit:'秒',
      how:'左边是物品，右边是它们的影子。先点左边一个，再点右边对应的影子，配对成功影子就会亮起来。'},
    function (root) {
      var s = startGame(root, 'shadows');
      var POOL = ['🐘','🦒','🚗','🌳','🍎','⚽','🐟','🚀','🎸','🧸','🪁','🐧','🚌','🏠','🌸','🐢'];
      var totalRounds = 3, round = 0, matched = 0, errors = 0;
      var hudRound = addChip(s.hud, '第几组', '1 / 3');
      var hudErr = addChip(s.hud, '看错', '0');

      var board = el('div', 'shadow-board');
      s.stage.appendChild(board);
      var note = el('p', 'stage-note', '先点左边的物品，再点右边对应的影子。');
      s.stage.appendChild(note);

      var selected = null;
      var leftNodes = [], rightNodes = [];
      var current = null;
      var t0 = Date.now();

      function newRound(){
        matched = 0;
        selected = null;
        var objs = shuffle(POOL).slice(0, 3);
        var shadows = shuffle(objs);
        current = objs;

        board.innerHTML = '';
        var left = el('div', 'shadow-col');
        left.appendChild(el('div', 'shadow-label', '物品'));
        var right = el('div', 'shadow-col');
        right.appendChild(el('div', 'shadow-label', '影子'));

        leftNodes = [];
        rightNodes = [];

        objs.forEach(function(emo){
          var btn = el('button', 'shadow-item');
          btn.type = 'button';
          btn.appendChild(el('span', '', emo));
          btn.addEventListener('click', function(){ pickObject(emo, btn); });
          left.appendChild(btn);
          leftNodes.push({emo:emo, node:btn});
        });

        shadows.forEach(function(emo){
          var btn = el('button', 'shadow-item slot');
          btn.type = 'button';
          btn.appendChild(el('span', '', emo));
          btn.addEventListener('click', function(){ pickShadow(emo, btn); });
          right.appendChild(btn);
          rightNodes.push({emo:emo, node:btn});
        });

        board.appendChild(left);
        board.appendChild(right);
        hudRound.set((round + 1) + ' / ' + totalRounds);
      }

      function pickObject(emo, btn){
        if (btn.classList.contains('ok')) return;
        leftNodes.forEach(function(x){ x.node.classList.remove('sel'); });
        btn.classList.add('sel');
        selected = emo;
      }

      function pickShadow(emo, btn){
        if (btn.classList.contains('ok')) return;
        if (!selected){
          shakeNode(btn);
          return;
        }
        var lNode = null;
        leftNodes.forEach(function(x){ if (x.emo === selected) lNode = x; });
        if (!lNode) return;

        if (emo === selected){
          lNode.node.classList.remove('sel');
          lNode.node.classList.add('ok');
          btn.classList.add('ok', 'revealed');
          matched++;
          LJ.fx.right();
          selected = null;
          if (matched === 3){
            setTimeout(function(){
              round++;
              if (round >= totalRounds){
                finish();
              } else {
                newRound();
              }
            }, 480);
          }
        } else {
          errors++;
          hudErr.set(errors);
          LJ.fx.wrong();
          flash([btn], 'wrong');
          shakeNode(lNode.node);
          selected = null;
        }
      }

      function finish(){
        var secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        var stars = errors === 0 ? 3 : (errors <= 2 ? 2 : 1);
        recordBest('shadows', secs);
        showResult({
          stars: stars,
          title: '三组都配对成功',
          sub: errors === 0 ? '影子只剩轮廓，你也认得出来。' : ('看错 ' + errors + ' 次，注意看边缘的形状。'),
          stats: [
            {k:'完成组数', v: totalRounds + ' 组'},
            {k:'看错', v: errors + ' 次'},
            {k:'用时', v: fmtClock(secs)}
          ],
          cat: 'observe'
        });
      }

      newRound();

      return function(){};
  
    }
  );
})(window.LJ);
