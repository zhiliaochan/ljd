/* 接果果
   游戏只在本文件里：数据用 LJ.register 声明，玩法写在 mount 函数里。 */
(function () {
  'use strict';
  var LJ = window.LJ;
  var el = LJ.el, shuffle = LJ.shuffle, pick = LJ.pick, flash = LJ.flash, shakeNode = LJ.shakeNode, fmtClock = LJ.fmtClock;
  var startGame = LJ.startGame, addChip = LJ.addChip, showResult = LJ.showResult;
  var recordBest = LJ.recordBest, getBest = LJ.getBest, bestChipHtml = LJ.bestChipHtml;
  var ac = LJ.ac, instrumentNote = LJ.instrumentNote, playMelody = LJ.playMelody, clickSound = LJ.clickSound;

  LJ.register(
{id:'catch', cat:'react', name:'接果果', icon:'🍎', desc:'移动篮子，接住掉下来的果子', tag:'反应', time:'1 分钟', bestMode:'max', bestUnit:' 个',
      how:'用手指在画面上左右滑动，或者按键盘左右键，让篮子接住果子。掉下去 3 个就结束，能撑满 45 秒最好。'},
    function (root) {
      var s = startGame(root, 'catch');
      s.stage.innerHTML = '';
      var wrap = el('div', 'canvas-wrap');
      var canvas = el('canvas', 'game-canvas');
      wrap.appendChild(canvas);
      s.stage.appendChild(wrap);
      var ctx = canvas.getContext('2d');

      var hudScore = addChip(s.hud, '接到', '0');
      var hudLife = addChip(s.hud, '生命', '❤️❤️❤️');
      var hudTime = addChip(s.hud, '时间', '0:45');

      var W = 320, H = 420;
      var basket = {x:160, y:380, w:96};
      var fruits = [];
      var score = 0, lives = 3, elapsed = 0, spawnIn = 1.1;
      var running = true, last = 0, raf = 0;
      var FRUITS = ['🍎','🍐','🍊','🍇','🍓','🍒'];
      var TOTAL_TIME = 45;

      function fit(){
        var w = wrap.clientWidth || 320;
        var h = Math.round(Math.min(520, Math.max(360, w * 0.92)));
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = w; H = h;
        basket.w = Math.max(78, Math.min(112, w * 0.24));
        basket.y = h - 52;
        if (!basket.x || basket.x > w){ basket.x = w / 2; }
      }

      function spawn(){
        var size = 30;
        fruits.push({
          x: 24 + Math.random() * Math.max(1, W - 48),
          y: -30,
          vy: 120 + elapsed * 2.4 + Math.random() * 50,
          emoji: pick(FRUITS),
          size: size
        });
      }

      function update(dt){
        elapsed += dt;
        hudTime.set(fmtClock(Math.max(0, TOTAL_TIME - elapsed)));

        spawnIn -= dt;
        if (spawnIn <= 0){
          spawn();
          spawnIn = Math.max(0.42, 0.95 - elapsed * 0.011);
        }

        for (var i = fruits.length - 1; i >= 0; i--){
          var f = fruits[i];
          f.y += f.vy * dt;
          var hitY = basket.y - 6;
          if (f.y > hitY - f.size / 2 && f.y < hitY + 30){
            if (Math.abs(f.x - basket.x) < basket.w / 2 + 8){
              fruits.splice(i, 1);
              score++;
              hudScore.set(score);
              LJ.fx.right();
              continue;
            }
          }
          if (f.y > H + 30){
            fruits.splice(i, 1);
            lives--;
            hudLife.set(new Array(Math.max(0, lives) + 1).join('❤️') + (lives < 3 ? new Array(3 - Math.max(0, lives) + 1).join('🤍') : ''));
            if (lives <= 0){ end(); return; }
          }
        }

        if (elapsed >= TOTAL_TIME){ end(); }
      }

      function draw(){
        var sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#E9F5FF');
        sky.addColorStop(0.6, '#F8FCFF');
        sky.addColorStop(1, '#FFF5E0');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = 'rgba(21,32,55,.05)';
        ctx.fillRect(0, H - 26, W, 26);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fruits.forEach(function(f){
          ctx.fillStyle = 'rgba(21,32,55,.07)';
          ctx.beginPath();
          ctx.ellipse(f.x, f.y + f.size * 0.62, f.size * 0.42, f.size * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000';
          ctx.font = f.size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif';
          ctx.fillText(f.emoji, f.x, f.y);
        });

        var bw = basket.w, bh = 30, x = basket.x, y = basket.y;
        ctx.strokeStyle = '#C98A3E';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, bw * 0.3, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        var grd = ctx.createLinearGradient(0, y, 0, y + bh);
        grd.addColorStop(0, '#F8C984');
        grd.addColorStop(1, '#DE9A48');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(x - bw / 2, y);
        ctx.lineTo(x + bw / 2, y);
        ctx.lineTo(x + bw * 0.36, y + bh);
        ctx.lineTo(x - bw * 0.36, y + bh);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,.45)';
        ctx.lineWidth = 2;
        for (var i = 1; i < 4; i++){
          var xx = x - bw / 2 + (bw / 4) * i;
          ctx.beginPath();
          ctx.moveTo(xx, y + 3);
          ctx.lineTo(xx - (xx - x) * 0.28, y + bh - 3);
          ctx.stroke();
        }
      }

      function frame(ts){
        if (!running) return;
        if (!last) last = ts;
        var dt = Math.min(0.05, (ts - last) / 1000);
        last = ts;
        update(dt);
        if (!running) return;
        draw();
        raf = requestAnimationFrame(frame);
      }

      function end(){
        if (!running) return;
        running = false;
        cancelAnimationFrame(raf);
        var stars = score >= 18 ? 3 : (score >= 10 ? 2 : 1);
        recordBest('catch', score);
        showResult({
          stars: stars,
          title: '接到 ' + score + ' 个果子',
          sub: lives > 0 ? '撑满了 45 秒，手眼配合不错。' : '掉了 3 个就结束，下次把篮子挪快一点。',
          stats: [
            {k:'接到', v: score + ' 个'},
            {k:'本机最佳', v: (getBest('catch') || 0) + ' 个'}
          ],
          cat: 'react'
        });
      }

      function movePointer(clientX){
        var r = canvas.getBoundingClientRect();
        basket.x = Math.max(basket.w / 2, Math.min(W - basket.w / 2, clientX - r.left));
      }

      var onDown = function(e){ movePointer(e.clientX); };
      var onMove = function(e){
        if (e.touches && e.touches[0]){ movePointer(e.touches[0].clientX); return; }
        if (e.pointerType === 'mouse' && e.buttons === 0 && e.type === 'pointermove') return;
        movePointer(e.clientX);
      };
      var onTouch = function(e){ if (e.touches[0]) { e.preventDefault(); movePointer(e.touches[0].clientX); } };
      var onKey = function(e){
        if (e.key === 'ArrowLeft'){ basket.x = Math.max(basket.w / 2, basket.x - 26); }
        if (e.key === 'ArrowRight'){ basket.x = Math.min(W - basket.w / 2, basket.x + 26); }
      };
      var onResize = function(){ fit(); };

      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('touchmove', onTouch, {passive:false});
      document.addEventListener('keydown', onKey);
      window.addEventListener('resize', onResize);

      fit();
      draw();
      raf = requestAnimationFrame(frame);

      return function(){
        running = false;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('touchmove', onTouch);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
      };
  
    }
  );
})(window.LJ);
