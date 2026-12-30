// ==UserScript==
// @name         同济 1 系统 · 底部导航
// @namespace    local.tongji.tabbar
// @version      1.4.3
// @description  在 1 系统手机端底部加入 首页 / 大厅 / 功能 / 日程（校历）/ 1 系统 导航栏；日程为内置校历；App 启动时自动打开“功能”（仅手机端）
// @author       eirikr
// @license      MIT
// @match        https://1.tongji.edu.cn/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window.self) return;

  // 进入 1 系统主页时，清除上次停留的页面记录，避免被重定向回旧页面
  try {
    if (
      location.hash.indexOf('tj_home=1') !== -1 ||
      location.pathname === '/' ||
      location.pathname === '/workbench'
    ) {
      localStorage.setItem('setActiveIndex', '/workbench');
    }
  } catch (e) {}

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
    { key: 'onesys', label: '1 系统' }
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
    onesys:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3z"/>' +
      '<path d="M5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8z"/>' +
      '</svg>'
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  var CSS = [
    'html.tj-ttb-on body{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important}',
    'html.tj-ttb-on .edu-header .edu-menus-box{bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important}',
    '#tj-ttb{position:fixed;left:0;right:0;bottom:0;z-index:2600;display:none;align-items:stretch;height:calc(56px + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);border-top:1px solid rgba(236,239,244,.8);box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}',
    '#tj-ttb.tj-show{display:flex}',
    '#tj-ttb .tj-ttb-item{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:56px;margin:0;padding:0;border:0;background:transparent;color:rgb(152,152,152);font-size:12px;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '#tj-ttb .tj-ttb-item:active{opacity:.75}',
    '#tj-ttb .tj-ttb-item svg{display:block;flex:0 0 auto}',
    '#tj-ttb .tj-ttb-item span{display:block;white-space:nowrap}',
    '#tj-ttb .tj-ttb-item.tj-active{color:rgb(64,92,173)}',
    '#tj-ttb .tj-ttb-item.tj-active svg{color:rgb(46,92,173)}',
    /* ===== 日程（校历） ===== */
    '#tj-sched-panel{position:fixed;left:0;right:0;top:0;bottom:calc(56px + env(safe-area-inset-bottom,0px));z-index:1200;display:none;flex-direction:column;background:#f5f6fa;color:#2b3b4e;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;overflow:hidden;box-sizing:border-box}',
    '#tj-sched-panel.tj-open{display:flex}',
    '.tj-sc-head{position:relative;flex:0 0 auto;display:flex;align-items:center;height:48px;padding:0 12px;background:#fff;border-bottom:1px solid #eef1f5;box-sizing:border-box}',
    '.tj-sc-title{flex:1;text-align:center;font-size:16px;font-weight:600;color:#2b3b4e}',
    '.tj-sc-close{position:absolute;right:10px;top:7px;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#f2f5f9;color:#606266;font-size:20px;line-height:34px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-sc-body{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 10px 24px;box-sizing:border-box}',
    '.tj-sc-loading,.tj-sc-empty{padding:28px 12px;text-align:center;color:#909399;font-size:13px}',
    '.tj-sc-error{padding:28px 12px;text-align:center;color:#606266;font-size:13px;line-height:1.7}',
    '.tj-sc-retry{margin-top:12px;height:36px;padding:0 18px;border:0;border-radius:18px;background:#405CAD;color:#fff;font-size:13px;cursor:pointer}',
    '.tj-sc-hint{margin-top:8px;color:#98a4b5;font-size:11px}',
    '.tj-sc-term{background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,.04)}',
    '.tj-sc-termrow{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px}',
    '.tj-sc-week{font-size:15px;font-weight:700;color:#405CAD;white-space:nowrap}',
    '.tj-sc-weekinfo{flex:1;min-width:0;font-size:11px;color:#7a869a;line-height:1.4}',
    '.tj-sc-progress{display:flex;gap:2px;margin-top:8px;height:6px}',
    '.tj-sc-seg{flex:1;border-radius:2px;background:#e6eaf2}',
    '.tj-sc-seg.is-done{background:#c7d2ea}',
    '.tj-sc-seg.is-current{background:#405CAD}',
    '.tj-sc-monthbar{display:flex;align-items:center;gap:6px;margin:6px 0}',
    '.tj-sc-nav{width:30px;height:30px;padding:0;border:0;border-radius:50%;background:#fff;color:#405CAD;font-size:20px;line-height:28px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.06);cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-sc-month{flex:1;min-width:0;text-align:center;font-size:15px;font-weight:600;color:#2b3b4e;white-space:nowrap}',
    '.tj-sc-btn{height:28px;padding:0 10px;border:1px solid #d9e0ec;border-radius:14px;background:#fff;color:#405CAD;font-size:11px;line-height:26px;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-sc-btn:active{background:#eef3ff}',
    '.tj-sc-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 2px 8px;font-size:10px;color:#7a869a}',
    '.tj-sc-lg{display:inline-flex;align-items:center;gap:3px}',
    '.tj-sc-dot{display:inline-block;width:7px;height:7px;border-radius:50%;flex:0 0 auto}',
    '.tj-sc-dot.cat-deadline,.tj-sc-ev.cat-deadline i{background:#c25a32}',
    '.tj-sc-dot.cat-course,.tj-sc-ev.cat-course i{background:#4f6f8f}',
    '.tj-sc-dot.cat-exam,.tj-sc-ev.cat-exam i{background:#a83a32}',
    '.tj-sc-dot.cat-holiday,.tj-sc-ev.cat-holiday i{background:#b08a3e}',
    '.tj-sc-dot.cat-adjust,.tj-sc-ev.cat-adjust i{background:#4f7d68}',
    '.tj-sc-gridwrap{background:#fff;border-radius:12px;padding:6px 4px 8px;box-shadow:0 1px 3px rgba(0,0,0,.04)}',
    '.tj-sc-weekdays{display:grid;grid-template-columns:22px repeat(7,minmax(0,1fr));font-size:10px;color:#8896a7;text-align:center;padding:2px 0 4px}',
    '.tj-sc-weeks{display:grid;grid-template-columns:22px repeat(7,minmax(0,1fr));gap:2px}',
    '.tj-sc-wk{display:flex;justify-content:center;font-size:8px;color:#a5b0c0;padding-top:4px}',
    '.tj-sc-day{display:flex;flex-direction:column;align-items:stretch;gap:1px;min-height:56px;padding:2px 2px 2px;border:0;border-radius:8px;background:transparent;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;box-sizing:border-box;overflow:hidden}',
    '.tj-sc-day.is-out{opacity:.35}',
    '.tj-sc-day.is-selected{background:#eef3ff;box-shadow:inset 0 0 0 1.5px #405CAD}',
    '.tj-sc-day.is-today .tj-sc-daynum{background:#405CAD;color:#fff}',
    '.tj-sc-day.has-holiday .tj-sc-daynum{color:#e05a4e}',
    '.tj-sc-daynum{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;font-size:10px;font-weight:600;line-height:17px}',
    '.tj-sc-ev{display:flex;align-items:center;gap:2px;font-size:8px;line-height:1.2;color:#5a6b82;overflow:hidden;white-space:nowrap}',
    '.tj-sc-ev i{flex:0 0 auto;width:4px;height:4px;border-radius:50%}',
    '.tj-sc-ev span{overflow:hidden;text-overflow:ellipsis}',
    '.tj-sc-more{font-size:8px;color:#98a4b5}',
    '.tj-sc-daycard{margin-top:10px;background:#fff;border-radius:12px;padding:10px 10px 12px;box-shadow:0 1px 3px rgba(0,0,0,.04)}',
    '.tj-sc-dayhead{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px}',
    '.tj-sc-daybig{font-size:24px;font-weight:700;line-height:1;color:#2b3b4e}',
    '.tj-sc-dayweek{margin-top:4px;font-size:11px;color:#7a869a}',
    '.tj-sc-tag{padding:2px 8px;border-radius:10px;background:#eef3ff;color:#405CAD;font-size:10px}',
    '.tj-sc-alerts{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}',
    '.tj-sc-alert{display:flex;align-items:stretch;gap:8px;padding:8px 10px;border:0;border-radius:10px;background:#f7f9fc;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-sc-alert-cat{flex:0 0 auto;align-self:center;padding:2px 6px;border-radius:6px;background:#eef1f5;color:#606266;font-size:9px}',
    '.tj-sc-alert-body{display:flex;flex-direction:column;min-width:0;text-align:left}',
    '.tj-sc-alert-body strong{font-size:12px;color:#2b3b4e;line-height:1.4}',
    '.tj-sc-alert-body small{font-size:10px;color:#8896a7;line-height:1.4}',
    '.tj-sc-timetable{display:grid;gap:2px}',
    '.tj-sc-sec{display:flex;align-items:center;gap:6px;font-size:9px;color:#98a4b5;padding:2px 0 0 2px}',
    '.tj-sc-sec small{font-size:8px;color:#b3bdca}',
    '.tj-sc-period{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;color:#5a6b82}',
    '.tj-sc-period strong{font-size:11px}',
    '.tj-sc-period small{font-size:7px;line-height:1.2;color:#98a4b5}',
    '.tj-sc-course{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;padding:4px 5px;border:0;border-radius:8px;background:#e8edf4;color:#2b3b4e;text-align:left;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-sc-course.cat-course{background:#e8edf4;border-left:3px solid #4f6f8f}',
    '.tj-sc-course.cat-exam{background:#fbeceb;border-left:3px solid #a83a32}',
    '.tj-sc-course strong{font-size:10px;line-height:1.3;word-break:break-word}',
    '.tj-sc-course small{font-size:8px;color:#7a869a;line-height:1.3;word-break:break-word}',
    '.tj-sc-badge{padding:1px 4px;border-radius:4px;background:#a83a32;color:#fff;font-size:8px}',
    '.tj-sc-upcoming{margin-top:10px}',
    '.tj-sc-sub{margin:0 2px 6px;font-size:11px;color:#8896a7}',
    '.tj-sc-ms{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;margin-bottom:6px;border:0;border-radius:10px;background:#fff;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;box-sizing:border-box;box-shadow:0 1px 3px rgba(0,0,0,.04)}',
    '.tj-sc-ms-date{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:34px;padding:2px 4px;border-radius:8px;background:#f5f7fb}',
    '.tj-sc-ms-date small{font-size:8px;color:#8896a7}',
    '.tj-sc-ms-date strong{font-size:13px;color:#2b3b4e;line-height:1.1}',
    '.tj-sc-ms-title{flex:1;min-width:0;font-size:12px;color:#2b3b4e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tj-sc-sheet{position:absolute;inset:0;z-index:5;display:none}',
    '.tj-sc-sheet.tj-show{display:block}',
    '.tj-sc-sheet-mask{position:absolute;inset:0;background:rgba(20,30,50,.35)}',
    '.tj-sc-sheet-card{position:absolute;left:0;right:0;bottom:0;max-height:80%;overflow-y:auto;background:#fff;border-radius:16px 16px 0 0;padding:14px 14px 18px;box-sizing:border-box}',
    '.tj-sc-sheet-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
    '.tj-sc-sheet-cat{font-size:10px;color:#8896a7}',
    '.tj-sc-sheet-title{font-size:16px;font-weight:700;color:#2b3b4e;line-height:1.4;margin-top:2px}',
    '.tj-sc-sheet-close{flex:0 0 auto;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#f2f5f9;color:#606266;font-size:16px;line-height:28px;text-align:center;cursor:pointer}',
    '.tj-sc-sheet-meta{display:flex;flex-wrap:wrap;gap:6px 10px;margin:10px 0;font-size:11px;color:#606266}',
    '.tj-sc-sheet-body{font-size:13px;line-height:1.7;color:#4a5568;word-break:break-word}',
    '.tj-sched-icon{display:flex;align-items:center;justify-content:center;width:24px;height:24px}'
  ].join('');

  var bar = null;
  var scheduled = false;

  /* ================= 日程（校历，重新实现自同舟校园手账） ================= */
  var SCHED_CATS = { deadline: '作业DDL', course: '课程', exam: '考试', holiday: '假期', adjust: '调课' };
  var SCHED_PRIORITY = { deadline: 0, holiday: 1, exam: 2, adjust: 3, course: 4 };
  var SCHED_SECTIONS = [
    { label: '上午', start: 1, end: 4 },
    { label: '下午', start: 5, end: 8 },
    { label: '晚上', start: 9, end: 11 }
  ];
  var SCHED_TIMES = [
    ['08:00', '08:45'], ['08:50', '09:35'], ['10:00', '10:45'], ['10:50', '11:35'],
    ['13:30', '14:15'], ['14:20', '15:05'], ['15:30', '16:15'], ['16:20', '17:05'],
    ['18:30', '19:15'], ['19:20', '20:05'], ['20:10', '20:55']
  ];
  var WEEKDAY_CN = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(v) {
    var p = String(v || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function todayKey() { return ymd(new Date()); }
  function fmtMD(d) { return pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function weekOf(date, semester) {
    var diff = Math.round((startOfDay(date) - parseYmd(semester.startDate)) / 86400000);
    return Math.floor(diff / 7) + 1;
  }

  var sched = {
    panel: null,
    open: false,
    openedUrl: '',
    loading: false,
    error: '',
    semester: null,
    events: [],
    eventMap: {},
    month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selected: todayKey(),
    loadedAt: 0
  };

  function gmRequest(method, url, body) {
    return fetch(url, {
      method: method,
      credentials: 'same-origin',
      headers: body
        ? { 'Content-Type': 'application/json', 'Accept': 'application/json' }
        : { 'Accept': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('请求失败（' + r.status + '）');
      return r.json();
    });
  }

  function compareEvents(a, b) {
    var pa = SCHED_PRIORITY[a.category] != null ? SCHED_PRIORITY[a.category] : 99;
    var pb = SCHED_PRIORITY[b.category] != null ? SCHED_PRIORITY[b.category] : 99;
    if (pa !== pb) return pa - pb;
    return String(a.time || '').localeCompare(String(b.time || ''));
  }

  function normalizeSemester(sc) {
    var now = new Date();
    var begin = new Date(Number(sc.beginDay) || now.getTime());
    var monday = new Date(begin.getFullYear(), begin.getMonth(), begin.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    var examStart = Number(sc.examWeekStart) || 0;
    var examEnd = Number(sc.examWeekEnd) || 0;
    var totalWeeks = Number(sc.weekNum) || 20;
    if (examStart && examEnd) totalWeeks = examEnd;
    var end = addDays(monday, totalWeeks * 7 - 1);
    var currentWeek = Math.min(totalWeeks, Math.max(1, Math.floor((startOfDay(now) - monday) / 86400000 / 7) + 1));
    var term = String(sc.term);
    if (term === '1') term = '第一学期';
    else if (term === '2') term = '第二学期';
    else if (!term || term === 'undefined') term = monday.getMonth() >= 7 ? '第一学期' : '第二学期';
    var year = sc.year || monday.getFullYear();
    return {
      id: String(sc.id || ''),
      academicYear: String(year),
      term: term,
      name: year + ' 学年 · ' + term,
      startDate: ymd(monday),
      endDate: ymd(end),
      totalWeeks: totalWeeks,
      currentWeek: currentWeek,
      teachingWeekStart: Number(sc.teachingWeekStart) || 1,
      teachingWeekEnd: Number(sc.teachingWeekEnd) || totalWeeks,
      examWeekStart: examStart || null,
      examWeekEnd: examEnd || null
    };
  }

  function normalizeHolidays(json, semester) {
    var list = (json && json.data) || [];
    var out = [];
    var seen = {};
    list.forEach(function (item, idx) {
      var date = String(item.date || '').slice(0, 10);
      if (!date) return;
      if (date < semester.startDate || date > semester.endDate) return;
      var adjust = String(item.adjustCourseRemark || '').trim();
      var hname = String(item.holidayName || '').trim();
      var remark = String(item.remark || '').trim();
      var title = adjust || hname || remark;
      if (!title) return;
      var category = 'holiday';
      if (/调课/.test(title) || String(item.type) === '2') category = 'adjust';
      var key = date + '|' + title + '|' + category;
      if (seen[key]) return;
      seen[key] = true;
      out.push({
        id: 'cal-' + (item.id != null ? item.id : idx),
        date: date,
        title: title,
        category: category,
        time: '全天',
        location: '—',
        description: adjust || remark || hname || title,
        endDate: date
      });
    });
    return out;
  }

  function buildTimetableEvents(courses, semester) {
    var out = [];
    var seen = {};
    var start = parseYmd(semester.startDate);
    (courses || []).forEach(function (course) {
      (course.timeTableList || []).forEach(function (slot) {
        var day = Number(slot.dayOfWeek) || 0;
        var weeks = Array.isArray(slot.weeks) ? slot.weeks : [];
        if (!day || !weeks.length) return;
        var location =
          slot.roomIdI18n ||
          slot.roomLable ||
          (String(slot.roomId) === '0' ? '线上课堂' : '') ||
          slot.campusI18n ||
          '—';
        weeks.forEach(function (week) {
          var n = Number(week);
          if (!n) return;
          var d = addDays(start, (n - 1) * 7 + (day - 1));
          var date = ymd(d);
          var id = 'course-' + course.teachingClassId + '-' + n + '-' + day + '-' + slot.timeStart;
          if (seen[id]) return;
          seen[id] = true;
          out.push({
            id: id,
            date: date,
            week: n,
            title: course.courseName,
            category: 'course',
            time: '第' + slot.timeStart + '-' + slot.timeEnd + '节',
            location: location,
            description: [slot.teacherName || course.teacherName, course.className, slot.weekNum, slot.campusI18n]
              .filter(Boolean)
              .join(' · '),
            course: course.courseName,
            teacher: slot.teacherName || course.teacherName || ''
          });
        });
      });
    });
    return out;
  }

  function buildExamEvents(json) {
    var rows = json && json.data && json.data.data && json.data.data.list;
    var out = [];
    (rows || []).forEach(function (row) {
      var courseName = String(row.courseName || '').trim();
      if (!courseName) return;
      var date = String(row.examDate || '').slice(0, 10);
      if (!date || !row.startTime || !row.endTime) return;
      var location = row.examSite || row.roomName || row.roomNames || '待定';
      out.push({
        id: 'exam-' + (row.calendarId || 'term') + '-' + (row.newTeachingClassCode || row.courseCode || courseName) + '-' + date,
        date: date,
        week: Number(row.weekNumber) || null,
        title: courseName,
        category: 'exam',
        time: row.startTime + '-' + row.endTime,
        location: location,
        description: [row.examTime, location !== '待定' ? location : '', row.remark].filter(Boolean).join(' · '),
        course: courseName,
        teacher: row.teacherName || row.teacherStr || ''
      });
    });
    return out;
  }

  function addFallbackEvents(events, semester) {
    var hasFuture = events.some(function (e) { return e.category !== 'course' && e.date >= todayKey(); });
    if (hasFuture) return events;
    var out = events.slice();
    var examWeek = semester.examWeekStart || Math.max(1, semester.totalWeeks - 6);
    var examDate = ymd(addDays(parseYmd(semester.startDate), (examWeek - 1) * 7));
    if (examDate >= todayKey()) {
      out.push({
        id: 'fallback-exam-week', date: examDate, week: examWeek, title: '考试周', category: 'exam',
        time: '全天', location: '—', description: '期末考试周开始，请留意各学院排考通知。'
      });
    }
    if (semester.endDate >= todayKey()) {
      out.push({
        id: 'fallback-semester-end', date: semester.endDate, week: semester.totalWeeks, title: '学期结束',
        category: 'holiday', time: '全天', location: '—', description: '本学期结束。'
      });
    }
    return out;
  }

  function buildEventMap(events) {
    var map = {};
    events.forEach(function (e) {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }

  function loadSchedData() {
    if (sched.loading) return;
    sched.loading = true;
    sched.error = '';
    renderSched();

    gmRequest('GET', '/api/baseresservice/schoolCalendar/currentTermCalendar?flag=0')
      .then(function (cal) {
        var sc = cal && cal.data && cal.data.schoolCalendar;
        if (!sc) throw new Error('校历数据为空');
        var semester = normalizeSemester(sc);
        var startYear = parseYmd(semester.startDate).getFullYear();
        var endYear = parseYmd(semester.endDate).getFullYear();
        var years = [startYear];
        if (endYear !== startYear) years.push(endYear);

        var holidayPromises = years.map(function (y) {
          return gmRequest(
            'GET',
            '/api/baseresservice/schoolHoliday/list?year=' + y + '&t=' + Date.now()
          ).catch(function () { return null; });
        });

        var ttUrl =
          '/api/electionservice/reportManagement/findStudentTimetab?calendarId=' +
          encodeURIComponent(semester.id) +
          '&studentCode=';
        var ttPromise = gmRequest('GET', ttUrl).catch(function () { return null; });

        var exPromise = gmRequest(
          'POST',
          '/api/electionservice/undergraduateExamQuery/getStudentListPage',
          {
            pageNum_: 1,
            pageSize_: 100,
            condition: { calendarId: Number(semester.id) || semester.id, examType: 1, examSituation: '' }
          }
        ).catch(function () { return null; });

        return Promise.all([Promise.all(holidayPromises), ttPromise, exPromise]).then(function (r) {
          var holidays = [];
          (r[0] || []).forEach(function (h) {
            if (h) holidays = holidays.concat(normalizeHolidays(h, semester));
          });
          var courses = (r[1] && r[1].data) || [];
          var exams = buildExamEvents(r[2]);
          var events = holidays.concat(buildTimetableEvents(courses, semester), exams);
          events = addFallbackEvents(events, semester);
          events.sort(function (a, b) {
            return a.date === b.date ? compareEvents(a, b) : a.date < b.date ? -1 : 1;
          });

          sched.semester = semester;
          sched.events = events;
          sched.eventMap = buildEventMap(events);
          sched.loadedAt = Date.now();
          sched.loading = false;
          sched.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
          sched.selected = todayKey();
          renderSched();
        });
      })
      .catch(function (err) {
        sched.loading = false;
        sched.error = (err && err.message) || '校历加载失败';
        renderSched();
      });
  }

  function periodRange(time) {
    var m = String(time || '').match(/第\s*(\d+)(?:\s*-\s*(\d+))?\s*节/);
    if (!m) return null;
    var start = Number(m[1]);
    var end = Number(m[2] || m[1]);
    if (!start || start < 1 || start > 11) return null;
    return { start: start, end: Math.min(11, Math.max(start, end)) };
  }

  function timeToPeriod(value) {
    var m = String(value || '').match(/(\d{1,2}):(\d{2})/);
    if (!m) return 1;
    var minutes = Number(m[1]) * 60 + Number(m[2]);
    var best = 1;
    for (var i = 0; i < SCHED_TIMES.length; i++) {
      var parts = SCHED_TIMES[i][0].split(':');
      if (Number(parts[0]) * 60 + Number(parts[1]) <= minutes) best = i + 1;
    }
    return best;
  }

  function buildDayCard() {
    var sem = sched.semester;
    var dateKey = sched.selected;
    var date = parseYmd(dateKey);
    var events = sched.eventMap[dateKey] || [];
    var isToday = dateKey === todayKey();
    var week = weekOf(date, sem);
    var weekLabel = week >= 1 && week <= sem.totalWeeks ? '第 ' + week + ' 周' : '假期';
    var alerts = events.filter(function (e) {
      return e.category !== 'course' && e.category !== 'exam';
    });
    var blocks = [];
    events.forEach(function (e) {
      if (e.category === 'course') {
        var range = periodRange(e.time);
        if (range) {
          blocks.push({ event: e, start: range.start, end: range.end, kind: 'course' });
        } else {
          alerts.push(e);
        }
      } else if (e.category === 'exam') {
        var start = timeToPeriod(e.time);
        blocks.push({ event: e, start: start, end: Math.min(11, start + 1), kind: 'exam' });
      }
    });
    alerts.sort(compareEvents);
    blocks.sort(function (a, b) {
      return a.start - b.start || a.end - b.end;
    });
    var lanes = [];
    blocks.forEach(function (b) {
      var lane = -1;
      for (var i = 0; i < lanes.length; i++) {
        if (lanes[i] <= b.start) {
          lane = i;
          break;
        }
      }
      if (lane === -1) {
        lane = lanes.length;
        lanes.push(b.end);
      } else {
        lanes[lane] = b.end;
      }
      b.lane = lane;
    });
    var laneCount = Math.max(1, lanes.length);

    var alertsHtml = alerts.length
      ? '<div class="tj-sc-alerts">' +
        alerts
          .map(function (e) {
            return (
              '<button type="button" class="tj-sc-alert cat-' + e.category + '" data-id="' + escapeHtml(e.id) + '">' +
              '<span class="tj-sc-alert-cat">' + (SCHED_CATS[e.category] || '事项') + '</span>' +
              '<span class="tj-sc-alert-body"><strong>' + escapeHtml(e.title) + '</strong>' +
              '<small>' + escapeHtml(e.time) +
              (e.location && e.location !== '—' ? ' · ' + escapeHtml(e.location) : '') +
              '</small></span></button>'
            );
          })
          .join('') +
        '</div>'
      : '';

    var rows = [];
    var rowMap = {};
    var sectionsHtml = [];
    var rowIndex = 1;
    SCHED_SECTIONS.forEach(function (section) {
      sectionsHtml.push(
        '<div class="tj-sc-sec" style="grid-row:' + rowIndex + ';grid-column:1 / -1"><span>' +
          section.label + '</span><small>' + section.start + '–' + section.end + ' 节</small></div>'
      );
      rows.push('22px');
      rowIndex += 1;
      for (var n = section.start; n <= section.end; n += 1) {
        rowMap[n] = rowIndex;
        rows.push('44px');
        rowIndex += 1;
      }
    });
    var periodsHtml = '';
    for (var p = 1; p <= 11; p += 1) {
      periodsHtml +=
        '<div class="tj-sc-period" style="grid-row:' + rowMap[p] + ';grid-column:1"><strong>' + p +
        '</strong><small>' + SCHED_TIMES[p - 1][0] + '<br>' + SCHED_TIMES[p - 1][1] + '</small></div>';
    }
    var coursesHtml = blocks
      .map(function (b) {
        var isExam = b.kind === 'exam';
        var meta = isExam
          ? b.event.time + (b.event.location && b.event.location !== '—' ? ' · ' + b.event.location : '')
          : b.event.location || '';
        return (
          '<button type="button" class="tj-sc-course cat-' + (isExam ? 'exam' : 'course') +
          '" data-id="' + escapeHtml(b.event.id) +
          '" style="grid-row:' + rowMap[b.start] + '/' + (rowMap[b.end] + 1) + ';grid-column:' + (b.lane + 2) + '">' +
          (isExam ? '<span class="tj-sc-badge">考试</span>' : '') +
          '<strong>' + escapeHtml(b.event.title) + '</strong>' +
          (meta ? '<small>' + escapeHtml(meta) + '</small>' : '') +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="tj-sc-daycard">' +
      '<div class="tj-sc-dayhead"><div><div class="tj-sc-daybig">' + date.getDate() + '</div>' +
      '<div class="tj-sc-dayweek">' + (date.getMonth() + 1) + ' 月 · ' +
      WEEKDAY_CN[(date.getDay() + 6) % 7] + ' · ' + weekLabel + '</div></div>' +
      (isToday ? '<span class="tj-sc-tag">今天</span>' : '') +
      '</div>' +
      alertsHtml +
      '<div class="tj-sc-timetable" style="grid-template-columns:44px repeat(' + laneCount +
      ', minmax(0,1fr));grid-template-rows:' + rows.join(' ') + '">' +
      sectionsHtml.join('') + periodsHtml + coursesHtml +
      '</div></div>'
    );
  }

  function renderSched() {
    if (!sched.panel) return;
    var body = sched.panel.querySelector('.tj-sc-body');
    if (!body) return;

    if (sched.loading) {
      body.innerHTML = '<div class="tj-sc-loading">正在加载校历…</div>';
      return;
    }
    if (sched.error) {
      body.innerHTML =
        '<div class="tj-sc-error"><div>' + escapeHtml(sched.error) + '</div>' +
        '<button type="button" class="tj-sc-retry">重新加载</button>' +
        '<div class="tj-sc-hint">需要先在浏览器登录 1 系统（1.tongji.edu.cn）</div></div>';
      return;
    }
    var sem = sched.semester;
    if (!sem) {
      body.innerHTML = '<div class="tj-sc-loading">正在加载校历…</div>';
      return;
    }

    var weekStart = addDays(parseYmd(sem.startDate), (sem.currentWeek - 1) * 7);
    var weekEnd = addDays(weekStart, 6);
    var extra = '';
    var examEvent = sched.events.find(function (e) { return e.title.indexOf('期末') !== -1; });
    if (examEvent) {
      var weeks = Math.ceil((parseYmd(examEvent.date) - startOfDay(new Date())) / 604800000);
      if (weeks > 0) extra = ' · 距离期末 ' + weeks + ' 周';
      else if (weeks > -3) extra = ' · 期末周进行中';
    }
    var progress = '';
    for (var w = 1; w <= sem.totalWeeks; w += 1) {
      progress += '<span class="tj-sc-seg' + (w < sem.currentWeek ? ' is-done' : '') +
        (w === sem.currentWeek ? ' is-current' : '') + '"></span>';
    }
    var legend = Object.keys(SCHED_CATS)
      .map(function (k) {
        return '<span class="tj-sc-lg"><i class="tj-sc-dot cat-' + k + '"></i>' + SCHED_CATS[k] + '</span>';
      })
      .join('');

    var month = sched.month;
    var year = month.getFullYear();
    var monthIndex = month.getMonth();
    var first = new Date(year, monthIndex, 1);
    var offset = (first.getDay() + 6) % 7;
    var daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    var totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
    var gridStart = addDays(first, -offset);
    var cells = '';
    for (var row = 0; row < totalCells / 7; row += 1) {
      var rowStart = addDays(gridStart, row * 7);
      var week = weekOf(rowStart, sem);
      cells += '<div class="tj-sc-wk">' +
        (week >= 1 && week <= sem.totalWeeks ? 'W' + pad2(week) : '') + '</div>';
      for (var col = 0; col < 7; col += 1) {
        var date = addDays(rowStart, col);
        var key = ymd(date);
        var evs = sched.eventMap[key] || [];
        var classes = ['tj-sc-day'];
        if (date.getMonth() !== monthIndex) classes.push('is-out');
        if (key === todayKey()) classes.push('is-today');
        if (key === sched.selected) classes.push('is-selected');
        if (evs.some(function (e) { return e.category === 'holiday'; })) classes.push('has-holiday');
        if (evs.some(function (e) { return e.category === 'adjust'; })) classes.push('has-adjust');
        var evHtml = '';
        evs.slice(0, 2).forEach(function (e) {
          evHtml += '<span class="tj-sc-ev cat-' + e.category + '"><i></i><span>' +
            escapeHtml(e.title) + '</span></span>';
        });
        if (evs.length > 2) evHtml += '<span class="tj-sc-more">+' + (evs.length - 2) + '</span>';
        cells += '<button type="button" class="' + classes.join(' ') + '" data-date="' + key + '">' +
          '<span class="tj-sc-daynum">' + date.getDate() + '</span>' + evHtml + '</button>';
      }
    }
    var weekdays = '<div class="tj-sc-wk"></div>' +
      WEEKDAY_CN.map(function (d) { return '<div>' + d + '</div>'; }).join('');

    var today = todayKey();
    var upcoming = sched.events
      .filter(function (e) { return e.date >= today && e.category !== 'course'; })
      .sort(function (a, b) {
        return a.date === b.date ? compareEvents(a, b) : a.date < b.date ? -1 : 1;
      })
      .slice(0, 5);
    var upcomingHtml = upcoming.length
      ? upcoming
          .map(function (e) {
            var d = parseYmd(e.date);
            return (
              '<button type="button" class="tj-sc-ms cat-' + e.category + '" data-id="' + escapeHtml(e.id) + '">' +
              '<span class="tj-sc-ms-date"><small>' + (d.getMonth() + 1) + '月</small><strong>' +
              pad2(d.getDate()) + '</strong></span>' +
              '<span class="tj-sc-ms-title">' + escapeHtml(e.title) + '</span>' +
              '<i class="tj-sc-dot cat-' + e.category + '"></i></button>'
            );
          })
          .join('')
      : '<div class="tj-sc-empty">暂无后续节点</div>';

    body.innerHTML =
      '<div class="tj-sc-term">' +
      '<div class="tj-sc-termrow"><span class="tj-sc-week">第 ' + sem.currentWeek + ' 周</span>' +
      '<span class="tj-sc-weekinfo">' + fmtMD(weekStart) + ' — ' + fmtMD(weekEnd) +
      ' · 共 ' + sem.totalWeeks + ' 周' + extra + '</span></div>' +
      '<div class="tj-sc-progress">' + progress + '</div>' +
      '</div>' +
      '<div class="tj-sc-monthbar">' +
      '<button type="button" class="tj-sc-nav" data-act="prev">‹</button>' +
      '<div class="tj-sc-month">' + year + ' 年 ' + (monthIndex + 1) + ' 月</div>' +
      '<button type="button" class="tj-sc-nav" data-act="next">›</button>' +
      '<button type="button" class="tj-sc-btn" data-act="today">今天</button>' +
      '<button type="button" class="tj-sc-btn" data-act="export">导出 .ics</button>' +
      '</div>' +
      '<div class="tj-sc-legend">' + legend + '</div>' +
      '<div class="tj-sc-gridwrap">' +
      '<div class="tj-sc-weekdays">' + weekdays + '</div>' +
      '<div class="tj-sc-weeks">' + cells + '</div>' +
      '</div>' +
      buildDayCard() +
      '<div class="tj-sc-upcoming"><div class="tj-sc-sub">后续节点</div>' + upcomingHtml + '</div>';
  }

  function openEventSheet(id) {
    var ev = null;
    for (var i = 0; i < sched.events.length; i += 1) {
      if (sched.events[i].id === id) {
        ev = sched.events[i];
        break;
      }
    }
    if (!ev || !sched.panel) return;
    var sheet = sched.panel.querySelector('.tj-sc-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'tj-sc-sheet';
      sched.panel.appendChild(sheet);
    }
    var d = parseYmd(ev.date);
    sheet.innerHTML =
      '<div class="tj-sc-sheet-mask" data-close="1"></div>' +
      '<div class="tj-sc-sheet-card">' +
      '<div class="tj-sc-sheet-head"><div><div class="tj-sc-sheet-cat">' +
      (SCHED_CATS[ev.category] || '校历') + (ev.week ? ' · 第 ' + ev.week + ' 周' : '') + '</div>' +
      '<div class="tj-sc-sheet-title">' + escapeHtml(ev.title) + '</div></div>' +
      '<button type="button" class="tj-sc-sheet-close" data-close="1">×</button></div>' +
      '<div class="tj-sc-sheet-meta"><span>' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' +
      d.getDate() + '日 ' + WEEKDAY_CN[(d.getDay() + 6) % 7] + '</span>' +
      (ev.time ? '<span>' + escapeHtml(ev.time) + '</span>' : '') +
      (ev.location && ev.location !== '—' ? '<span>' + escapeHtml(ev.location) + '</span>' : '') +
      '</div>' +
      '<div class="tj-sc-sheet-body">' + escapeHtml(ev.description || '') + '</div>' +
      '<div class="tj-sc-sheet-actions"><button type="button" class="tj-sc-btn" data-close="1">关闭</button></div>' +
      '</div>';
    sheet.classList.add('tj-show');
  }

  function exportSchedIcs() {
    if (!sched.events.length) return;
    var stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    function esc(v) {
      return String(v || '')
        .replace(/\\/g, '\\\\')
        .replace(/\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
    }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tongji Mobile//Schedule//CN', 'CALSCALE:GREGORIAN'];
    sched.events.forEach(function (ev) {
      var start = parseYmd(ev.date);
      var end = addDays(start, 1);
      var sk = start.getFullYear() + pad2(start.getMonth() + 1) + pad2(start.getDate());
      var ek = end.getFullYear() + pad2(end.getMonth() + 1) + pad2(end.getDate());
      lines.push(
        'BEGIN:VEVENT',
        'UID:' + ev.id + '@tongji-mobile',
        'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + sk,
        'DTEND;VALUE=DATE:' + ek,
        'SUMMARY:' + esc(ev.title),
        'LOCATION:' + esc(ev.location),
        'DESCRIPTION:' + esc(ev.description),
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'tongji-schedule.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function ensureSchedPanel() {
    if (sched.panel && sched.panel.isConnected) return sched.panel;
    var el = document.createElement('div');
    el.id = 'tj-sched-panel';
    el.innerHTML =
      '<div class="tj-sc-head"><div class="tj-sc-title">日程</div>' +
      '<button type="button" class="tj-sc-close" aria-label="关闭">×</button></div>' +
      '<div class="tj-sc-body"></div>';
    el.querySelector('.tj-sc-close').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      closeSched();
    });
    el.addEventListener('click', function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-close]')) {
        var sheet = el.querySelector('.tj-sc-sheet');
        if (sheet) sheet.classList.remove('tj-show');
        return;
      }
      if (target.closest('.tj-sc-retry')) {
        loadSchedData();
        return;
      }
      var day = target.closest('.tj-sc-day');
      if (day) {
        sched.selected = day.getAttribute('data-date');
        renderSched();
        return;
      }
      var act = target.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'prev') {
          sched.month = new Date(sched.month.getFullYear(), sched.month.getMonth() - 1, 1);
          renderSched();
        } else if (a === 'next') {
          sched.month = new Date(sched.month.getFullYear(), sched.month.getMonth() + 1, 1);
          renderSched();
        } else if (a === 'today') {
          sched.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
          sched.selected = todayKey();
          renderSched();
        } else if (a === 'export') {
          exportSchedIcs();
        }
        return;
      }
      var ev = target.closest('[data-id]');
      if (ev) openEventSheet(ev.getAttribute('data-id'));
    });
    document.body.appendChild(el);
    sched.panel = el;
    return el;
  }

  function setSchedTabActive(active) {
    updateActive();
  }

  function openSched() {
    if (!isMobile()) return;
    var menu = document.querySelector('.edu-menus-box');
    if (menu) {
      var closeBtn = menu.querySelector('.menus-box .el-dialog__headerbtn');
      if (closeBtn) closeBtn.click();
    }
    ensureSchedPanel();
    var height = bar ? Math.round(bar.getBoundingClientRect().height) : 56;
    sched.panel.style.bottom = height + 'px';
    sched.panel.classList.add('tj-open');
    sched.open = true;
    sched.openedUrl = window.location.href;
    updateActive();
    if (!sched.semester || Date.now() - sched.loadedAt > 5 * 60 * 1000) {
      loadSchedData();
    } else {
      renderSched();
    }
  }

  function closeSched() {
    if (sched.panel) sched.panel.classList.remove('tj-open');
    sched.open = false;
    updateActive();
  }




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
      window.location.href = ALL4U_BASE;
      return;
    }

    if (key === 'func') {
      toggleMenu();
      return;
    }

    if (key === 'sched') {
      if (sched.open) {
        closeSched();
      } else {
        openSched();
      }
      return;
    }

    if (key === 'onesys') {
      if (sched.open) closeSched();
      var menu = document.querySelector('.edu-menus-box');
      if (menu) {
        var closeBtn = menu.querySelector('.menus-box .el-dialog__headerbtn');
        if (closeBtn) closeBtn.click();
      }
      var path = window.location.pathname;
      if (path !== '/workbench') {
        window.location.href = WORKBENCH_URL + '#tj_home=1';
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        updateActive();
      }
      return;
    }
    if (key === 'hall') {
      window.location.href = ALL4U_BASE + '#tj-tab=hall';
    }
  }

  function toggleMenu() {
    if (sched.open) closeSched();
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
      var active = key === 'func'
        ? menuOpen
        : key === 'sched'
          ? sched.open
          : key === 'onesys' && !menuOpen && !sched.open;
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
      if (sched.open) closeSched();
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
      if (sched.open && sched.openedUrl && sched.openedUrl !== window.location.href) {
        closeSched();
      }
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
    try {
      if (location.hash.indexOf('tj_home=1') !== -1) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    } catch (e) {}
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
