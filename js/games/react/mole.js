/* 打地鼠
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'mole', cat:'react', name:'打地鼠', icon:'🐹', desc:'地鼠冒头就点它，越快越好', tag:'反应', time:'30 秒', bestMode:'max', bestUnit:' 只',
      how:'地鼠从洞里冒出来，点它一下就缩回去。30 秒里看看能打中几只。'},
    function (root) {
      var s = startGame(root, 'mole');
      var hudScore = addChip(s.hud, '打中', '0');
      var hudTime = addChip(s.hud, '剩余', '0:30');

      var grid = el('div', 'mole-grid');
      var holes = [];
      for (var i = 0; i < 9; i++){
        var b = el('button', 'mole-hole');
        b.type = 'button';
        var m = el('span', 'mole', '🐹');
        b.appendChild(m);
        (function(node){
          var h = {node:node, active:false, timer:0};
          node.addEventListener('click', function(){ whack(h); });
          holes.push(h);
        })(b);
        grid.appendChild(b);
      }
      s.stage.appendChild(grid);
      s.stage.appendChild(el('div', 'stars-line', '地鼠冒头就点一下，30 秒看能打中几只'));

      var score = 0, elapsed = 0, running = true;
      var spawnTimer = 0, tickTimer = 0, clockTimer = 0;

      function whack(h){
        if (!h.active) return;
        h.active = false;
        clearTimeout(h.timer);
        h.node.classList.remove('up');
        h.node.classList.add('hit');
        setTimeout(function(){ h.node.classList.remove('hit'); }, 180);
        score++;
        hudScore.set(score);
        LJ.fx.right();
      }

      function hide(h){
        h.active = false;
        h.node.classList.remove('up');
      }

      function spawn(){
        if (!running) return;
        var free = holes.filter(function(h){ return !h.active; });
        if (free.length){
          var h = pick(free);
          h.active = true;
          h.node.classList.add('up');
          var stay = Math.max(520, 950 - elapsed * 12);
          h.timer = setTimeout(function(){ hide(h); }, stay);
        }
        spawnTimer = setTimeout(spawn, Math.max(340, 800 - elapsed * 9));
      }

      clockTimer = setInterval(function(){
        if (!running) return;
        elapsed += 0.25;
        hudTime.set(fmtClock(Math.max(0, 30 - elapsed)));
        if (elapsed >= 30){ end(); }
      }, 250);

      spawn();

      function end(){
        if (!running) return;
        running = false;
        clearTimeout(spawnTimer);
        clearInterval(clockTimer);
        holes.forEach(function(h){ clearTimeout(h.timer); h.node.classList.remove('up'); });
        var stars = score >= 16 ? 3 : (score >= 9 ? 2 : 1);
        recordBest('mole', score);
        showResult({
          stars: stars,
          title: '打中 ' + score + ' 只地鼠',
          sub: score >= 16 ? '眼睛和手跟得很快。' : '别急，盯着一个洞等它冒头更容易打中。',
          stats: [
            {k:'打中', v: score + ' 只'},
            {k:'本机最佳', v: (getBest('mole') || 0) + ' 只'}
          ],
          cat: 'react'
        });
      }

      return function(){
        running = false;
        clearTimeout(spawnTimer);
        clearInterval(clockTimer);
        holes.forEach(function(h){ clearTimeout(h.timer); });
      };
  
    }
  );
})(window.LJ);
