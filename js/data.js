/* 五大能力分类定义。
   新增游戏不需要改这里——游戏文件会自己声明挂在哪一类下面。 */
(function (LJ) {
  'use strict';

  LJ.CATS = [
    { id: 'observe', name: '观察力', icon: '👀', color: '#2D7FF9', soft: '#E8F1FF', desc: '看细节、辨差异、认位置',
      tip: '先看整体，再一处一处比对；找到后让孩子说出「哪里不一样」。' },
    { id: 'hearing', name: '听力', icon: '👂', color: '#7C5CFF', soft: '#EFEAFF', desc: '听声音，辨音色和节奏',
      tip: '先安静听一遍再回答；拍子游戏不追求完美，跟上节拍就好。' },
    { id: 'judge', name: '判断力', icon: '⚖️', color: '#22B573', soft: '#E6F9EF', desc: '分类、比较、做出选择',
      tip: '多问一句「为什么」：因为它有羽毛，所以是动物。理由比答案重要。' },
    { id: 'react', name: '反应速度', icon: '⚡', color: '#FF7A45', soft: '#FFEDE4', desc: '手快眼快，抓住时机',
      tip: '一次只玩 1 分钟；玩完先活动一下，再做安静的游戏。' },
    { id: 'logic', name: '逻辑分析', icon: '🧩', color: '#FF5D8F', soft: '#FFE9F0', desc: '找规律、推顺序、想下一步',
      tip: '多问「后面会是什么？为什么？」，比答对更值得聊。' }
  ];
})(window.LJ);
