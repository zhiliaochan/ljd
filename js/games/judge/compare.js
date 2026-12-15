/* 比大小
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'compare', cat:'judge', name:'比大小', icon:'📐', desc:'比一比，哪边的数量更多', tag:'判断力', time:'2 分钟', bestMode:'max', bestUnit:' 分',
      how:'两边各有一堆果子。数一数，点数量多的那一边。数的时候可以用手指着一个一个点。'},
    function (root) {
      var s = startGame(root, 'compare');
      var total = 10, idx = 0, correct = 0;
      var FRUITS = ['🍎','🍊','🍇','🍓','🍐','🍑'];
      var hudQ = addChip(s.hud, '第几题', '1 / 10');
      var hudScore = addChip(s.hud, '答对', '0');
      var locked = false;

      s.stage.innerHTML =
        '<div class="compare-wrap">' +
          '<p class="compare-q">数一数，哪边更多？</p>' +
          '<div class="compare-pair">' +
            '<button class="compare-card" type="button" data-side="l"><div class="dot-grid"></div><div class="compare-label">左边</div></button>' +
            '<button class="compare-card" type="button" data-side="r"><div class="dot-grid"></div><div class="compare-label">右边</div></button>' +
          '</div>' +
          '<p class="stage-note" style="text-align:center;margin-top:14px">数的时候用手指着一个一个点，不要凭感觉猜。</p>' +
        '</div>';

      var cards = s.stage.querySelectorAll('.compare-card');
      var answerSide = 'l';

      function makeQ(){
        var a = 1 + Math.floor(Math.random() * 8);
        var b = 1 + Math.floor(Math.random() * 8);
        while (b === a){ b = 1 + Math.floor(Math.random() * 8); }
        var fruit = pick(FRUITS);
        var dotsL = cards[0].querySelector('.dot-grid');
        var dotsR = cards[1].querySelector('.dot-grid');
        dotsL.innerHTML = '';
        dotsR.innerHTML = '';
        for (var i = 0; i < a; i++){ dotsL.appendChild(el('span', '', fruit)); }
        for (var j = 0; j < b; j++){ dotsR.appendChild(el('span', '', fruit)); }
        answerSide = a > b ? 'l' : 'r';
        hudQ.set(Math.min(idx + 1, total) + ' / ' + total);
        cards.forEach(function(c){ c.classList.remove('ok', 'bad'); });
        locked = false;
      }

      function choose(side, node){
        if (locked) return;
        locked = true;
        if (side === answerSide){
          correct++;
          hudScore.set(correct);
          node.classList.add('ok');
          LJ.fx.right();
        } else {
          node.classList.add('bad');
          cards.forEach(function(c){
            if (c.getAttribute('data-side') === answerSide) c.classList.add('ok');
          });
          shakeNode(node);
          LJ.fx.wrong();
        }
        setTimeout(function(){
          idx++;
          if (idx >= total){
            finish();
          } else {
            makeQ();
          }
        }, 620);
      }

      cards.forEach(function(c){
        c.addEventListener('click', function(){ choose(c.getAttribute('data-side'), c); });
      });

      function finish(){
        var stars = correct >= 9 ? 3 : (correct >= 7 ? 2 : 1);
        recordBest('compare', correct);
        showResult({
          stars: stars,
          title: '数完啦',
          sub: '数量差得不多时，一个一个数最可靠。',
          stats: [
            {k:'答对', v: correct + ' / ' + total},
            {k:'本机最佳', v: (getBest('compare') || 0) + ' 分'}
          ],
          cat: 'judge'
        });
      }

      makeQ();
      return function(){};
  
    }
  );
})(window.LJ);
