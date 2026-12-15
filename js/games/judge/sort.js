/* 分类
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'sort', cat:'judge', name:'分类', icon:'🧺', desc:'动物放一篮，植物放一篮', tag:'判断力', time:'2 分钟', bestMode:'max', bestUnit:' 分',
      how:'中间会出现一样东西。会跑会叫的是动物，长在土里的是植物。点下面对应的篮子。'},
    function (root) {
      var s = startGame(root, 'sort');
      var ANIMALS = ['🐶','🐱','🐰','🐼','🐸','🐟','🦋','🐘','🐵','🐯','🐮','🐷'];
      var PLANTS = ['🌳','🌻','🍀','🌵','🍄','🌷','🍁','🌾','🌱','🪴','🌲','🌺'];

      var total = 12, idx = 0, correct = 0;
      var items = shuffle(
        shuffle(ANIMALS).slice(0, 6).map(function(e){ return {emoji:e, type:'animal'}; })
          .concat(shuffle(PLANTS).slice(0, 6).map(function(e){ return {emoji:e, type:'plant'}; }))
      );

      var hudQ = addChip(s.hud, '第几个', '1 / 12');
      var hudScore = addChip(s.hud, '放对', '0');

      s.stage.innerHTML =
        '<div class="sort-wrap">' +
          '<div class="sort-card" id="sortCard"><span></span></div>' +
          '<div class="sort-btns">' +
            '<button class="sort-btn" type="button" data-type="animal"><span>🐾</span>动物</button>' +
            '<button class="sort-btn" type="button" data-type="plant"><span>🌿</span>植物</button>' +
          '</div>' +
        '</div>';

      var card = document.getElementById('sortCard');
      var btns = s.stage.querySelectorAll('.sort-btn');
      var locked = false;

      function paint(){
        var it = items[idx];
        card.firstElementChild.textContent = it.emoji;
        hudQ.set(Math.min(idx + 1, total) + ' / ' + total);
        card.classList.remove('pop');
        void card.offsetWidth;
        card.classList.add('pop');
      }

      function choose(type, btn){
        if (locked) return;
        locked = true;
        var it = items[idx];
        if (type === it.type){
          correct++;
          hudScore.set(correct);
          btn.classList.add('ok');
          LJ.fx.right();
        } else {
          btn.classList.add('bad');
          shakeNode(card);
          LJ.fx.wrong();
          var right = it.type === 'animal' ? '动物' : '植物';
          btns.forEach(function(b){
            if (b.getAttribute('data-type') === it.type) b.classList.add('ok');
          });
        }
        setTimeout(function(){
          btns.forEach(function(b){ b.classList.remove('ok', 'bad'); });
          locked = false;
          idx++;
          if (idx >= total){
            finish();
          } else {
            paint();
          }
        }, 520);
      }

      btns.forEach(function(b){
        b.addEventListener('click', function(){ choose(b.getAttribute('data-type'), b); });
      });

      function finish(){
        var stars = correct >= 11 ? 3 : (correct >= 8 ? 2 : 1);
        recordBest('sort', correct);
        showResult({
          stars: stars,
          title: '分完啦',
          sub: '会跑会叫的是动物，长在土里的是植物。',
          stats: [
            {k:'放对', v: correct + ' / ' + total},
            {k:'本机最佳', v: (getBest('sort') || 0) + ' 分'}
          ],
          cat: 'judge'
        });
      }

      paint();
      return function(){};
  
    }
  );
})(window.LJ);
