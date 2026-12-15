/* 排排座
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'order', cat:'logic', name:'排排座', icon:'🪑', desc:'按大小顺序，把队伍排整齐', tag:'逻辑', time:'2 分钟', bestMode:'min', bestUnit:'秒',
      how:'按题目要求，从小到大或从大到小依次点击。点对了会标上号码，点错了整队重来。'},
    function (root) {
      var s = startGame(root, 'order');
      var ITEMS = ['🍎','🐟','⭐','🎈','🧸','🌳','🚗','🍦'];
      var totalRounds = 5, round = 0;
      var hudRound = addChip(s.hud, '第几轮', '1 / 5');
      var hudScore = addChip(s.hud, '过关', '0');

      s.stage.innerHTML =
        '<div class="order-wrap">' +
          '<p class="order-ask" id="oAsk">从小到大点一遍</p>' +
          '<div class="order-row" id="oRow"></div>' +
          '<div class="order-line"></div>' +
        '</div>';

      var row = document.getElementById('oRow');
      var ask = document.getElementById('oAsk');
      var t0 = Date.now();

      var step = 0, order = [], asc = true, locked = false;

      function newRound(){
        step = 0;
        locked = false;
        asc = Math.random() < 0.5;
        ask.textContent = asc ? '从小到大，依次点一遍' : '从大到小，依次点一遍';
        hudRound.set((round + 1) + ' / ' + totalRounds);

        var emo = pick(ITEMS);
        var sizes = [56, 72, 88, 104];
        var arr = shuffle(sizes.map(function(sz){ return {size:sz, emoji:emo}; }));
        order = arr.slice().sort(function(a, b){ return asc ? a.size - b.size : b.size - a.size; });

        row.innerHTML = '';
        arr.forEach(function(it){
          var b = el('button', 'order-item');
          b.type = 'button';
          var em = el('span', 'em', it.emoji);
          em.style.fontSize = it.size + 'px';
          var num = el('span', 'num', '');
          b.appendChild(em);
          b.appendChild(num);
          b.addEventListener('click', function(){ tap(it, b); });
          row.appendChild(b);
        });
      }

      function tap(it, node){
        if (locked || node.classList.contains('done')) return;
        if (it !== order[step]){
          locked = true;
          shakeNode(node);
          LJ.fx.wrong();
          Array.prototype.forEach.call(row.children, function(n){
            n.querySelector('.num').textContent = '';
            n.classList.remove('done');
          });
          step = 0;
          setTimeout(function(){ locked = false; }, 420);
          return;
        }
        step++;
        node.classList.add('done');
        node.querySelector('.num').textContent = step;
        LJ.fx.right();

        if (step === order.length){
          locked = true;
          setTimeout(function(){
            round++;
            if (round >= totalRounds){ finish(); }
            else { newRound(); }
          }, 560);
        }
      }

      function finish(){
        var secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        recordBest('order', secs);
        showResult({
          stars: 3,
          title: '五轮都排整齐了',
          sub: '比较大小，先看最高的，再看下一个。',
          stats: [
            {k:'完成轮数', v: totalRounds + ' 轮'},
            {k:'用时', v: fmtClock(secs)},
            {k:'本机最佳', v: getBest('order') ? fmtClock(getBest('order')) : '—'}
          ],
          cat: 'logic'
        });
      }

      newRound();
      return function(){};
  
    }
  );
})(window.LJ);
