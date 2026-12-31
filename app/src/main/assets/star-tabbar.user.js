// ==UserScript==
// @name         卓越星底部导航精简
// @version      1.0.1
// @match        https://star.tongji.edu.cn/*
// ==/UserScript==
(function () {
  'use strict';
  if (window.top !== window.self) return;

  var style = document.createElement('style');
  style.id = 'tj-star-ttb-style';
  style.textContent = [
    'uni-tabbar.uni-tabbar-bottom{left:12px !important;right:auto !important;bottom:calc(58px + env(safe-area-inset-bottom)) !important;position:fixed !important;width:auto !important;display:inline-block !important;z-index:9999 !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar{position:relative !important;left:auto !important;right:auto !important;top:auto !important;bottom:auto !important;width:auto !important;height:54px !important;min-height:54px !important;display:flex !important;flex-direction:row !important;align-items:center !important;padding:0 4px !important;border-radius:999px !important;background:rgba(22,22,26,.94) !important;box-shadow:0 6px 22px rgba(0,0,0,.4) !important;overflow:visible !important;box-sizing:border-box !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar-border{display:none !important;}',
    'uni-tabbar.uni-tabbar-bottom,uni-tabbar.uni-tabbar-bottom .uni-tabbar{box-shadow:none !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-placeholder{display:none !important;}',
    'uni-tabbar.uni-tabbar-bottom{height:54px !important;min-height:0 !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__item{flex:0 0 auto !important;width:62px !important;height:54px !important;min-height:54px !important;padding:0 !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__item.tj-star-hidden{display:none !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__item.tj-star-mid{order:-1 !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__icon{margin-top:4px !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__label{font-size:10px !important;}',
    'uni-tabbar.uni-tabbar-bottom .uni-tabbar__mid{left:0 !important;right:0 !important;margin:0 auto !important;bottom:0 !important;transform:scale(.92);transform-origin:bottom center;}',
    '@media (prefers-color-scheme: light){uni-tabbar.uni-tabbar-bottom .uni-tabbar{background:rgba(255,255,255,.96) !important;box-shadow:0 6px 22px rgba(0,0,0,.18) !important;}}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);

  function mark() {
    var bars = document.querySelectorAll('uni-tabbar.uni-tabbar-bottom .uni-tabbar');
    for (var b = 0; b < bars.length; b++) {
      var items = bars[b].querySelectorAll('.uni-tabbar__item');
      for (var i = 0; i < items.length; i++) {
        var label = items[i].querySelector('.uni-tabbar__label');
        var text = label ? (label.textContent || '').trim() : '';
        var hide = text === '社区' || text === '排行';
        items[i].classList.toggle('tj-star-hidden', hide);
        var isMid = !!items[i].querySelector('.uni-tabbar__mid');
        items[i].classList.toggle('tj-star-mid', isMid);
      }
    }
  }

  function boot() {
    mark();
    try {
      var mo = new MutationObserver(function () { mark(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    setInterval(mark, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
