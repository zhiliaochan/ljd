/* 启动
   1. 收集各能力文件夹里 _list.js 登记的游戏文件；
   2. 按顺序把它们插进页面（普通 <script>，本地双击 file:// 也能加载）；
   3. 全部就绪后再建立元数据、挂路由、首次渲染。
   某个文件名字写错只会在控制台告警，不会让整站白屏。 */
(function (LJ) {
  'use strict';

  // 用 boot.js 自己的地址推出 js/games/，站点放在任意子路径都不会错
  var self = document.currentScript && document.currentScript.src;
  var base = self ? self.replace(/[^/]*$/, '') : 'js/';

  var queue = [];
  (LJ.SOURCES || []).forEach(function (s) {
    (s.files || []).forEach(function (f) {
      queue.push(base + 'games/' + s.cat + '/' + f);
    });
  });

  var failed = [];

  function next(i) {
    if (i >= queue.length) return done();
    var src = queue[i];
    var sc = document.createElement('script');
    sc.src = src;
    sc.onload = function () { next(i + 1); };
    sc.onerror = function () {
      failed.push(src);
      if (window.console) console.warn('[小小逻辑岛] 游戏文件没找到：' + src);
      next(i + 1);
    };
    document.body.appendChild(sc);
  }

  function done() {
    try {
      LJ.boot();
    } catch (e) {
      if (window.console) console.error('[小小逻辑岛] 初始化失败：', e);
    }
    if (!window.__ljRouted) {
      window.__ljRouted = true;
      window.addEventListener('hashchange', LJ.render);
    }
    LJ.render();
  }

  next(0);
})(window.LJ);
