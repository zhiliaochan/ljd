/* 打拍子
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'rhythm', cat:'hearing', name:'打拍子', icon:'🥁', desc:'跟着节拍点 8 下，看看准不准', tag:'听力', time:'1–2 分钟', bestMode:'max', bestUnit:'%',
      how:'先听 4 拍前奏（第一拍更响），然后跟着圆圈里的节奏点 8 下。点得越贴近节拍，得分越高。'},
    function (root) {
      var s = startGame(root, 'rhythm');
      var BEAT = 0.6;
      var TARGETS = 8;
      var state = 'idle';
      var startT = 0;
      var taps = [];
      var timers = [];
      var raf = 0;

      var hudTap = addChip(s.hud, '已点', '0 / 8');
      var hudState = addChip(s.hud, '状态', '准备');

      s.stage.innerHTML =
        '<div class="rhythm-wrap">' +
          '<div class="beat-dots" id="dots"></div>' +
          '<button class="tap-btn" type="button" id="tapBtn" disabled>跟着拍</button>' +
          '<p class="rhythm-tip" id="rtip">点「开始」先听 4 拍前奏（第一拍更响），再跟着点 8 下。</p>' +
          '<button class="btn" type="button" id="startRhythm" style="margin-top:16px">开始</button>' +
        '</div>';

      var dotsBox = document.getElementById('dots');
      var tapBtn = document.getElementById('tapBtn');
      var rtip = document.getElementById('rtip');
      var startBtn = document.getElementById('startRhythm');

      for (var i = 0; i < TARGETS; i++){
        dotsBox.appendChild(el('span', 'beat-dot'));
      }
      var dotNodes = dotsBox.querySelectorAll('.beat-dot');

      function begin(){
        if (!ac()){
          rtip.textContent = '这台设备暂时不能播放声音，换一台设备再试试。';
          return;
        }
        ac().resume();
        state = 'playing';
        taps = [];
        hudTap.set('0 / 8');
        hudState.set('听前奏');
        tapBtn.disabled = false;
        startBtn.disabled = true;
        rtip.textContent = '仔细听：咚 · 咚 · 咚 · 咚，然后跟着点。';

        startT = ac().currentTime + 0.3;
        for (var k = 0; k < 12; k++){
          clickSound(startT + k * BEAT, k % 4 === 0);
        }

        var startWall = performance.now() + 300;
        timers.push(setTimeout(function(){ hudState.set('跟着拍'); }, 300 + 4 * BEAT * 1000));
        timers.push(setTimeout(finish, 300 + 12 * BEAT * 1000 + 200));
        loop(startWall);
      }

      function loop(startWall){
        cancelAnimationFrame(raf);
        function frame(){
          if (state !== 'playing') return;
          var elapsed = (performance.now() - startWall) / 1000;
          var beatsPassed = Math.max(0, Math.floor(elapsed / BEAT));
          for (var i = 0; i < TARGETS; i++){
            var idx = i + 4;
            dotNodes[i].classList.toggle('on', beatsPassed === idx);
          }
          raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
      }

      function doTap(){
        if (state !== 'playing') return;
        var ctx = ac();
        if (!ctx) return;
        var t = ctx.currentTime - startT;
        if (t < 4 * BEAT - 0.2) return;
        taps.push(t);
        hudTap.set(Math.min(taps.length, 99) + ' / 8');
        tapBtn.style.transform = 'scale(.94)';
        setTimeout(function(){ tapBtn.style.transform = ''; }, 110);
      }

      var onKey = function(e){
        if (e.code === 'Space' || e.key === ' '){
          if (state === 'playing'){ e.preventDefault(); doTap(); }
        }
      };

      tapBtn.addEventListener('click', doTap);
      document.addEventListener('keydown', onKey);
      startBtn.addEventListener('click', begin);

      function finish(){
        state = 'done';
        tapBtn.disabled = true;
        startBtn.disabled = false;
        hudState.set('完成');

        var targets = [];
        for (var k = 0; k < TARGETS; k++){ targets.push((4 + k) * BEAT); }
        var used = {};
        var score = 0;
        var perBeat = [];
        targets.forEach(function(tg){
          var bi = -1, bd = 9;
          taps.forEach(function(tp, idx){
            if (used[idx]) return;
            var d = Math.abs(tp - tg);
            if (d < bd){ bd = d; bi = idx; }
          });
          if (bi > -1 && bd <= 0.35){
            used[bi] = true;
            var pt = bd <= 0.12 ? 3 : (bd <= 0.22 ? 2 : 1);
            score += pt;
            perBeat.push(pt);
          } else {
            perBeat.push(0);
          }
        });

        perBeat.forEach(function(pt, i){
          if (!dotNodes[i]) return;
          dotNodes[i].classList.remove('on');
          dotNodes[i].classList.add(pt === 0 ? 'miss' : 'hit');
        });

        var acc = Math.round(score / (TARGETS * 3) * 100);
        var stars = acc >= 80 ? 3 : (acc >= 50 ? 2 : 1);
        recordBest('rhythm', acc);
        rtip.textContent = '准确度 ' + acc + '%，' + (acc >= 80 ? '很稳！' : '再来一次会更准。');

        setTimeout(function(){
          showResult({
            stars: stars,
            title: acc >= 80 ? '节拍踩得很准' : '节奏感在长出来',
            sub: taps.length === 0 ? '这一次没点到，慢慢来，先跟着听。' : '绿点 = 踩准，浅红 = 没跟上。',
            stats: [
              {k:'准确度', v: acc + '%'},
              {k:'点到', v: taps.length + ' 下'},
              {k:'本机最佳', v: (getBest('rhythm') || 0) + '%'}
            ],
            cat: 'hearing'
          });
        }, 700);
      }

      return function(){
        state = 'done';
        cancelAnimationFrame(raf);
        timers.forEach(function(t){ clearTimeout(t); });
        document.removeEventListener('keydown', onKey);
      };
  
    }
  );
})(window.LJ);
