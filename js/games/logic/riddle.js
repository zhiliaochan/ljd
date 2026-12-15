/* 猜一猜
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'riddle', cat:'logic', name:'猜一猜', icon:'💡', desc:'听一条线索，猜出正确答案', tag:'逻辑', time:'2–3 分钟', bestMode:'max', bestUnit:' 分',
      how:'读一读线索，想想它说的是谁，再从四个选项里选。选完会告诉你答案对不对。'},
    function (root) {
      var s = startGame(root, 'riddle');
      var RIDDLES = [
        {clue:'我有长长的鼻子，喜欢用鼻子喝水、洗澡。', ans:'大象', emoji:{'大象':'🐘','长颈鹿':'🦒','河马':'🦛','狮子':'🦁'}},
        {clue:'我住在水里，用鳃呼吸，身上有鳞片。', ans:'小鱼', emoji:{'小鱼':'🐟','小鸟':'🐦','小猫':'🐱','青蛙':'🐸'}},
        {clue:'我有长长的脖子，能吃到很高很高的树叶。', ans:'长颈鹿', emoji:{'长颈鹿':'🦒','大象':'🐘','斑马':'🦓','骆驼':'🐫'}},
        {clue:'我会飞，喜欢在花丛里采蜜，嗡嗡嗡。', ans:'蜜蜂', emoji:{'蜜蜂':'🐝','蝴蝶':'🦋','小鸟':'🐦','瓢虫':'🐞'}},
        {clue:'我身上有黑白条纹，跑得很快。', ans:'斑马', emoji:{'斑马':'🦓','老虎':'🐯','奶牛':'🐄','熊猫':'🐼'}},
        {clue:'我有四条腿，喜欢啃骨头，会汪汪叫。', ans:'小狗', emoji:{'小狗':'🐶','小猫':'🐱','小兔':'🐰','小马':'🐴'}},
        {clue:'我圆圆的、红红的，长在树上，秋天成熟。', ans:'苹果', emoji:{'苹果':'🍎','香蕉':'🍌','西瓜':'🍉','葡萄':'🍇'}},
        {clue:'我有一对长耳朵，最爱吃胡萝卜。', ans:'小兔', emoji:{'小兔':'🐰','小猫':'🐱','小狗':'🐶','小羊':'🐑'}},
        {clue:'我白白的，在天上飘，多了就会下雨。', ans:'云', emoji:{'云':'☁️','太阳':'☀️','月亮':'🌙','星星':'⭐'}}
      ];

      var list = shuffle(RIDDLES).slice(0, 6);
      var total = list.length, idx = 0, correct = 0;
      var hudQ = addChip(s.hud, '第几题', '1 / ' + total);
      var hudScore = addChip(s.hud, '答对', '0');
      var locked = false;

      s.stage.innerHTML = '<div class="riddle-wrap" id="riddleBox"></div>';
      var box = document.getElementById('riddleBox');

      function paint(){
        var it = list[idx];
        var opts = shuffle(Object.keys(it.emoji));
        hudQ.set(Math.min(idx + 1, total) + ' / ' + total);
        locked = false;

        box.innerHTML =
          '<div class="riddle-card">' +
            '<div class="q-mark">🤔</div>' +
            '<p>' + it.clue + '</p>' +
          '</div>' +
          '<div class="option-grid" id="rOpts"></div>' +
          '<p class="feedback" id="rFb">猜猜我是谁？</p>';

        var optBox = document.getElementById('rOpts');
        opts.forEach(function(name){
          var b = el('button', 'option-btn');
          b.type = 'button';
          b.appendChild(el('span', '', it.emoji[name]));
          b.appendChild(el('span', '', name));
          b.addEventListener('click', function(){ answer(name, b); });
          optBox.appendChild(b);
        });
      }

      function answer(name, btn){
        if (locked) return;
        locked = true;
        var it = list[idx];
        var fb = document.getElementById('rFb');
        if (name === it.ans){
          correct++;
          hudScore.set(correct);
          btn.classList.add('ok');
          LJ.fx.right();
          fb.textContent = '答对啦，就是' + it.ans + '。';
          fb.className = 'feedback ok';
        } else {
          btn.classList.add('bad');
          LJ.fx.wrong();
          fb.textContent = '答案是' + it.ans + '，再看看线索里的关键词。';
          fb.className = 'feedback bad';
          Array.prototype.forEach.call(document.querySelectorAll('#rOpts .option-btn'), function(n){
            if (n.textContent.indexOf(it.ans) > -1) n.classList.add('ok');
          });
        }
        setTimeout(function(){
          idx++;
          if (idx >= total){ finish(); }
          else { paint(); }
        }, 1000);
      }

      function finish(){
        var stars = correct >= 5 ? 3 : (correct >= 3 ? 2 : 1);
        recordBest('riddle', correct);
        showResult({
          stars: stars,
          title: correct >= 5 ? '全都猜中了' : '猜完了 6 个谜语',
          sub: '线索里往往藏着最关键的形状、颜色或习性。',
          stats: [
            {k:'答对', v: correct + ' / ' + total},
            {k:'本机最佳', v: (getBest('riddle') || 0) + ' 分'}
          ],
          cat: 'logic'
        });
      }

      paint();
      return function(){};
  
    }
  );
})(window.LJ);
