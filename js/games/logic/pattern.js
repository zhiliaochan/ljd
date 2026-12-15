/* 找规律
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'pattern', cat:'logic', name:'找规律', icon:'🔢', desc:'看图形排队的顺序，猜下一个', tag:'逻辑', time:'2–3 分钟', bestMode:'max', bestUnit:' 分',
      how:'图形按一定顺序排队，最后一个变成问号。先读出前面的顺序，再猜问号处应该是什么。'},
    function (root) {
      var s = startGame(root, 'pattern');
      var EMO = ['🍎','🍌','🍇','🍓','🐱','🐶','⭐','🌼','🚗','⚽','🎈','🍀'];
      var total = 8, idx = 0, correct = 0;
      var hudQ = addChip(s.hud, '第几题', '1 / 8');
      var hudScore = addChip(s.hud, '答对', '0');
      var locked = false;

      s.stage.innerHTML =
        '<div class="pattern-wrap">' +
          '<p class="pattern-ask">看图形排队的顺序，问号处是什么？</p>' +
          '<div class="pattern-row" id="pRow"></div>' +
          '<div class="option-grid" id="pOpts" style="max-width:460px"></div>' +
        '</div>';

      var row = document.getElementById('pRow');
      var optsBox = document.getElementById('pOpts');
      var curAns = null;

      function makeQ(){
        var types = ['AB', 'ABB', 'AAB', 'ABC'];
        var type = pick(types);
        var es = shuffle(EMO).slice(0, 3);
        var A = es[0], B = es[1], C = es[2];
        var seq, ans;
        if (type === 'AB'){ seq = [A, B, A, B, A]; ans = B; }
        else if (type === 'ABB'){ seq = [A, B, B, A, B]; ans = B; }
        else if (type === 'AAB'){ seq = [A, A, B, A, A]; ans = B; }
        else { seq = [A, B, C, A, B]; ans = C; }

        var wrongPool = shuffle(es.filter(function(e){ return e !== ans; }));
        var opts = shuffle([ans].concat(wrongPool.slice(0, 2)));

        row.innerHTML = seq.map(function(e){
          return '<div class="pattern-cell">' + e + '</div>';
        }).join('') + '<div class="pattern-cell q">?</div>';

        optsBox.innerHTML = '';
        opts.forEach(function(e){
          var b = el('button', 'option-btn');
          b.type = 'button';
          b.appendChild(el('span', '', e));
          b.appendChild(el('span', '', '选它'));
          b.addEventListener('click', function(){ answer(e, b); });
          optsBox.appendChild(b);
        });

        hudQ.set(Math.min(idx + 1, total) + ' / ' + total);
        locked = false;
        curAns = ans;
      }

      function answer(e, btn){
        if (locked) return;
        locked = true;
        var ans = curAns;
        if (e === ans){
          correct++;
          hudScore.set(correct);
          btn.classList.add('ok');
          LJ.fx.right();
          row.lastElementChild.textContent = ans;
          row.lastElementChild.classList.remove('q');
          row.lastElementChild.style.background = '#E9FBF1';
        } else {
          btn.classList.add('bad');
          shakeNode(btn);
          LJ.fx.wrong();
          row.lastElementChild.textContent = ans;
          row.lastElementChild.classList.remove('q');
          row.lastElementChild.style.background = '#FFF0EE';
        }
        setTimeout(function(){
          idx++;
          if (idx >= total){ finish(); }
          else { makeQ(); }
        }, 820);
      }

      function finish(){
        var stars = correct >= 7 ? 3 : (correct >= 5 ? 2 : 1);
        recordBest('pattern', correct);
        showResult({
          stars: stars,
          title: correct >= 7 ? '规律都被你看穿了' : '看了 ' + total + ' 组规律',
          sub: '先读出声：红、蓝、红、蓝……读出来，规律就出来了。',
          stats: [
            {k:'答对', v: correct + ' / ' + total},
            {k:'本机最佳', v: (getBest('pattern') || 0) + ' 分'}
          ],
          cat: 'logic'
        });
      }

      makeQ();
      return function(){};
  
    }
  );
})(window.LJ);
