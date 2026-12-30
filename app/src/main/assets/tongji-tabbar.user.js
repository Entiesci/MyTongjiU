// ==UserScript==
// @name         同济 1 系统 · 底部导航
// @namespace    local.tongji.tabbar
// @version      1.2.0
// @description  在 1 系统手机端底部加入 首页 / 大厅 / 功能 / 日程 / 我的 导航栏；App 启动时自动打开“功能”（仅手机端）
// @author       eirikr
// @license      MIT
// @match        https://1.tongji.edu.cn/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window.self) return;

  var MOBILE_MAX = 768;
  var ACTIVE_TEXT = 'rgb(64, 92, 173)';
  var ACTIVE_ICON = 'rgb(46, 92, 173)';
  var INACTIVE = 'rgb(152, 152, 152)';
  var ALL4U_BASE = 'https://all4u.tongji.edu.cn/tj-portal/page/mobile/index';
  var WORKBENCH_URL = 'https://1.tongji.edu.cn/workbench';

  var TABS = [
    { key: 'home', label: '首页' },
    { key: 'hall', label: '大厅' },
    { key: 'func', label: '功能' },
    { key: 'sched', label: '日程' },
    { key: 'mine', label: '我的' }
  ];

  var ICONS = {
    home:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 3.2 2.6 11.3a.8.8 0 0 0 .5 1.4H5v7.1c0 .4.3.7.7.7h4.1v-5.6h4.4v5.6h4.1c.4 0 .7-.3.7-.7v-7.1h1.9a.8.8 0 0 0 .5-1.4L12 3.2z"/>' +
      '<rect x="10.3" y="14" width="3.4" height="6.5" fill="#fff"/>' +
      '</svg>',
    hall:
      '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
      '<rect x="2.5" y="4" width="19" height="15" rx="3" fill="currentColor"/>' +
      '<path d="M6.5 13.5l3.2-4 3 2.8 4.6-5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',
    func:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/>' +
      '<rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/>' +
      '<rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/>' +
      '<rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>' +
      '</svg>',
    sched:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="5" width="18" height="16" rx="3"/>' +
      '<path d="M3 10h18M8 3v4M16 3v4"/>' +
      '</svg>',
    mine:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
      '<circle cx="12" cy="8" r="4"/>' +
      '<path d="M4 20.5c0-4.1 3.6-7 8-7s8 2.9 8 7z"/>' +
      '</svg>'
  };

  var CSS = [
    'html.tj-ttb-on body{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important}',
    'html.tj-ttb-on .edu-header .edu-menus-box{bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important}',
    '#tj-ttb{position:fixed;left:0;right:0;bottom:0;z-index:2600;display:none;align-items:stretch;height:calc(56px + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);background:#fff;border-top:1px solid #eceff4;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}',
    '#tj-ttb.tj-show{display:flex}',
    '#tj-ttb .tj-ttb-item{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:56px;margin:0;padding:0;border:0;background:transparent;color:rgb(152,152,152);font-size:12px;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '#tj-ttb .tj-ttb-item:active{opacity:.75}',
    '#tj-ttb .tj-ttb-item svg{display:block;flex:0 0 auto}',
    '#tj-ttb .tj-ttb-item span{display:block;white-space:nowrap}',
    '#tj-ttb .tj-ttb-item.tj-active{color:rgb(64,92,173)}',
    '#tj-ttb .tj-ttb-item.tj-active svg{color:rgb(46,92,173)}'
  ].join('');

  var bar = null;
  var scheduled = false;

  function isMobile() {
    return window.innerWidth <= MOBILE_MAX;
  }

  function ensureStyle() {
    if (document.getElementById('tj-ttb-style')) return;
    var style = document.createElement('style');
    style.id = 'tj-ttb-style';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function buildBar() {
    var el = document.createElement('nav');
    el.id = 'tj-ttb';
    el.setAttribute('aria-label', '底部导航');

    TABS.forEach(function (tab) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tj-ttb-item';
      btn.setAttribute('data-tab', tab.key);
      btn.innerHTML = ICONS[tab.key] + '<span>' + tab.label + '</span>';
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        onTabClick(tab.key);
      });
      el.appendChild(btn);
    });

    return el;
  }

  function onTabClick(key) {
    if (key === 'home') {
      var path = window.location.pathname;
      if (path !== '/workbench') {
        window.location.href = WORKBENCH_URL;
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (key === 'func') {
      toggleMenu();
      return;
    }

    if (key === 'hall' || key === 'sched' || key === 'mine') {
      window.location.href = ALL4U_BASE + '#tj-tab=' + key;
    }
  }

  function toggleMenu() {
    var menu = document.querySelector('.edu-menus-box');
    if (menu) {
      var closeBtn = menu.querySelector('.menus-box .el-dialog__headerbtn');
      if (closeBtn) {
        closeBtn.click();
      } else {
        var toggle = document.querySelector('.edu-header .show-menus-btn');
        if (toggle) toggle.click();
      }
      return;
    }
    var btn = document.querySelector('.edu-header .show-menus-btn');
    if (btn) btn.click();
  }

  function updateActive() {
    if (!bar) return;
    var menuOpen = !!document.querySelector('.edu-menus-box');

    Array.prototype.forEach.call(bar.querySelectorAll('.tj-ttb-item'), function (item) {
      var key = item.getAttribute('data-tab');
      var active = key === 'func' ? menuOpen : key === 'home' && !menuOpen;
      item.classList.toggle('tj-active', active);
      item.style.color = active ? ACTIVE_TEXT : INACTIVE;
      var svg = item.querySelector('svg');
      if (svg) svg.style.color = active ? ACTIVE_ICON : INACTIVE;
    });
  }

  function ensureBar() {
    ensureStyle();

    var loggedIn = !!document.querySelector('.edu-header');

    if (!isMobile() || !loggedIn) {
      if (bar) bar.classList.remove('tj-show');
      document.documentElement.classList.remove('tj-ttb-on');
      return;
    }

    if (!document.body) return;

    if (!bar || !bar.isConnected) {
      bar = buildBar();
      document.body.appendChild(bar);
    }

    bar.classList.add('tj-show');
    document.documentElement.classList.add('tj-ttb-on');
    updateActive();
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      ensureBar();
    });
  }

  function maybeOpenLaunchMenu() {
    try {
      if (!window.TongjiApp || typeof window.TongjiApp.consumeLaunchFunc !== 'function') return;
      if (!window.TongjiApp.consumeLaunchFunc()) return;
    } catch (e) {
      return;
    }
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (document.querySelector('.edu-menus-box')) {
        clearInterval(timer);
        return;
      }
      if (tries > 40) {
        clearInterval(timer);
        return;
      }
      if (tries % 3 !== 1) return;
      var btn = document.querySelector('.edu-header .show-menus-btn');
      if (btn) btn.click();
    }, 300);
  }

  function init() {
    ensureBar();
    maybeOpenLaunchMenu();
    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    window.addEventListener('resize', schedule);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
