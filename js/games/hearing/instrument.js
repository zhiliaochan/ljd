/* 找乐器
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'instrument', cat:'hearing', name:'找乐器', icon:'🎻', desc:'听一段旋律，猜出是哪种乐器', tag:'听力', time:'2 分钟', bestMode:'max', bestUnit:' 分',
      how:'点一下播放，听这段旋律用什么乐器演奏，再从四个选项里选。四个乐器的音色很不一样：钢琴清亮、小提琴绵长、吉他短促、鼓是咚咚声。'},
    function (root) {
      var s = startGame(root, 'instrument');
      var INS = [
        {id:'piano', name:'钢琴', emoji:'🎹'},
        {id:'violin', name:'小提琴', emoji:'🎻'},
        {id:'guitar', name:'吉他', emoji:'🎸'},
        {id:'drum', name:'鼓', emoji:'🥁'}
      ];
      var total = 5, q = 0, correct = 0;
      var hudQ = addChip(s.hud, '第几题', '1 / 5');
      var hudScore = addChip(s.hud, '答对', '0');

      var stage = s.stage;
      stage.innerHTML =
        '<div class="listen-box">' +
          '<div class="listen-emoji">🔊</div>' +
          '<h3>听一听，这是什么乐器？</h3>' +
          '<p>共 5 题。每题的旋律一样，演奏的乐器不同。</p>' +
          '<button class="btn" type="button" id="startListen">开始听</button>' +
        '</div>';

      var target = null;
      var locked = false;

      function nextQuestion(){
        locked = false;
        target = pick(INS);
        hudQ.set(Math.min(q + 1, total) + ' / ' + total);

        stage.innerHTML =
          '<div class="listen-box">' +
            '<div class="listen-emoji">' + target.emoji + '</div>' +
            '<h3>听一听，这是什么乐器？</h3>' +
            '<p>同一段旋律，不同的音色。</p>' +
            '<button class="btn ghost" type="button" id="replay">再听一次</button>' +
          '</div>' +
          '<div class="option-grid" id="optGrid"></div>' +
          '<p class="feedback" id="fb">选一个你听到的乐器</p>';

        var grid = document.getElementById('optGrid');
        var opts = shuffle(INS);
        opts.forEach(function(ins){
          var b = el('button', 'option-btn');
          b.type = 'button';
          b.appendChild(el('span', '', ins.emoji));
          b.appendChild(el('span', '', ins.name));
          b.addEventListener('click', function(){ answer(ins, b); });
          grid.appendChild(b);
        });

        document.getElementById('replay').addEventListener('click', function(){
          playMelody(target.id);
        });

        playMelody(target.id);
      }

      function answer(ins, btn){
        if (locked) return;
        locked = true;
        var fb = document.getElementById('fb');
        if (ins.id === target.id){
          correct++;
          hudScore.set(correct);
          btn.classList.add('ok');
          LJ.fx.right();
          fb.textContent = '对啦，这是' + target.name + '。';
          fb.className = 'feedback ok';
        } else {
          btn.classList.add('bad');
          LJ.fx.wrong();
          fb.textContent = '这次是' + target.name + '，再听听它的音色。';
          fb.className = 'feedback bad';
          Array.prototype.forEach.call(document.querySelectorAll('#optGrid .option-btn'), function(n, i){
            if (n.textContent.indexOf(target.name) > -1) n.classList.add('ok');
          });
        }
        q++;
        setTimeout(function(){
          if (q >= total){
            finish();
          } else {
            nextQuestion();
          }
        }, 1100);
      }

      function finish(){
        var stars = correct >= 5 ? 3 : (correct >= 3 ? 2 : 1);
        recordBest('instrument', correct);
        showResult({
          stars: stars,
          title: correct >= 5 ? '全对，耳朵很灵' : '听了 ' + total + ' 段旋律',
          sub: correct >= 5 ? '四种乐器的音色你都分得清。' : '记住：钢琴清亮、小提琴绵长、吉他短促、鼓是咚咚声。',
          stats: [
            {k:'答对', v: correct + ' / ' + total},
            {k:'本机最佳', v: (getBest('instrument') || 0) + ' 分'}
          ],
          cat: 'hearing'
        });
      }

      document.getElementById('startListen').addEventListener('click', function(){
        if (!ac()){
          stage.innerHTML = '<p class="stage-note">这台设备暂时不能播放声音，换一台设备再试试。</p>';
          return;
        }
        ac().resume();
        nextQuestion();
      });

      return function(){};
  
    }
  );
})(window.LJ);
