// ==UserScript==
// @name         同济移动门户 · 功能菜单
// @namespace    local.tongji.all4u
// @version      2.5.13
// @description  all4u 移动门户：底部导航插入“功能”（1 系统菜单），并把“任务”换成“日程”（校历）（仅手机端）
// @author       eirikr
// @license      MIT
// @match        https://all4u.tongji.edu.cn/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      1.tongji.edu.cn
// @connect      all4u.tongji.edu.cn
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window.self) return;

  var MOBILE_MAX = 768;
  var ACTIVE_COLOR = 'rgb(64, 92, 173)';
  var ICON_ACTIVE_COLOR = 'rgb(46, 92, 173)';
  var INACTIVE_COLOR = 'rgb(152, 152, 152)';
  var OTHER_KEYS = [
    '主修专业确认',
    '启迪-领域/主修专业确认',
    '迎新',
    '我的语言强化班',
    '对外交流'
  ];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function getAppBridge() {
    try {
      if (window.TongjiApp) return window.TongjiApp;
      if (typeof unsafeWindow !== 'undefined' && unsafeWindow.TongjiApp) {
        return unsafeWindow.TongjiApp;
      }
    } catch (e) {}
    return null;
  }

  /* ================= 避免站点更新后旧缓存导致无限加载 ================= */
  function fixStaleAssetsEarly() {
    try {
      if (window.top !== window.self) return false;
      if (document.readyState !== 'loading') return false;
      // App WebView 内不做 document.write 重写（WebView 无旧缓存问题，且重写可能导致白屏）
      if (window.TongjiApp) return false;
      if (!/^\/tj-portal\//.test(window.location.pathname)) return false;

      var xhr = new XMLHttpRequest();
      var url = window.location.pathname + window.location.search;
      url += (url.indexOf('?') === -1 ? '?' : '&') + 'tj_fresh=' + Date.now();
      xhr.open('GET', url, false);
      xhr.send(null);
      if (xhr.status < 200 || xhr.status >= 300) return false;

      var html = xhr.responseText || '';
      if (!html || html.indexOf('<script') === -1) return false;
      if (html.indexOf('/tj-portal/page/static/js/app.') === -1) return false;

      var stamp = Date.now();
      var changed = false;
      // 站点更新前端资源时没有改 app.js 的 URL，浏览器会长期使用旧缓存，导致 chunk 404 无限加载。
      // 重新取一份最新 HTML，并给 app.js / version.js 加上缓存破坏参数，强制加载最新入口脚本。
      html = html.replace(
        /(src="[^"]*?\/app\.[0-9a-f]+\.js)(\?v=\d+)?/g,
        function (m, base, q) {
          changed = true;
          return base + (q || '?v=0') + '&_t=' + stamp;
        }
      );
      html = html.replace(
        /(src="[^"]*?\/version\.js)(\?v=\d+)?/g,
        function (m, base, q) {
          return base + (q || '?v=0') + '&_t=' + stamp;
        }
      );
      if (!changed) return false;

      document.open();
      document.write(html);
      document.close();
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ================= 1 系统菜单数据 ================= */
  var MENU = [{"label":"消息通知","children":[{"label":"帮助中心","value":"/helpCenter"},{"label":"消息中心（新）","value":"/MessageCenterNew"},{"label":"我的申请","value":"/StudentRollCheck"},{"label":"通知公告","value":"/myAnnouncement"},{"label":"校历","value":"/schoolCalendars"},{"label":"下载历史","value":"/systemMessage"}],"icon":"📢"},{"label":"资源管理","children":[{"label":"教室使用情况报表","value":"/classroomUsageReport"}],"icon":"🗂️"},{"label":"我的学籍","children":[{"label":"我的信息","value":"/StudentBaseInfo"},{"label":"下载学籍模板文件","value":"/modelFilesManage"},{"label":"补办学生证","value":"/xszbb"}],"icon":"🎓"},{"label":"主修专业确认","children":[{"label":"学业成绩(百分制)排名","value":"/studentScoreRank"},{"label":"志愿填报","value":"/volunteerFilling"},{"label":"录取状态查询","value":"/enrollStatusQuery"},{"label":"类内面试考核安排查询","value":"/InterviewArrangeQuery"},{"label":"类内特色评测考核安排查询","value":"/featureArrangeQuery"},{"label":"类内综合成绩查询","value":"/interResultRankingNew"},{"label":"跨类面试考核安排查询","value":"/CrossInterviewArrangeQuery"},{"label":"跨类特色评测考核安排查询","value":"/crossFeatureArrangeQuery"},{"label":"跨类录取确认","value":"/EnrollConfirm"}],"icon":"✅"},{"label":"启迪-领域/主修专业确认","children":[{"label":"志愿填报","value":"/qd/studentVolunteer"},{"label":"特色评测环节材料上传","value":"/qd/studentMaterial"},{"label":"特色评测考核安排查询","value":"/qd/studentSpecialExam"},{"label":"综合成绩查询","value":"/qd/studentComprehensiveScore"},{"label":"录取状态查询","value":"/qd/studentAdmissionResult"}],"icon":"🧭"},{"label":"我的培养","children":[{"label":"我的培养方案","value":"/myBclCultureScheme"},{"label":"我的培养计划","value":"/traningPlanMy"}],"icon":"📚"},{"label":"我的选课","children":[{"label":"个人选课","value":"/studentElect"},{"label":"本研互选选课","value":"/BkElcMutualStudentElection"},{"label":"个人课表","value":"/GraduateStudentTimeTable"},{"label":"专业课表","value":"/StudentMajorTimeTable"},{"label":"全校课表","value":"/taskResultQuery"},{"label":"教学进度查询","value":"/auditProgressList"},{"label":"重修缴费","value":"/RetakeStuPay"},{"label":"期中退课","value":"/MidTermWithdrawalCourses"},{"label":"申请跨学科选课","value":"/CroElcMutualApply"},{"label":"申请本研互选","value":"/BkElcMutualApply"}],"icon":"📝"},{"label":"我的考试","children":[{"label":"我的考试","value":"/StuExamEnquiries"},{"label":"申请重考","value":"/applyMakeupExam"}],"icon":"🧪"},{"label":"我的成绩","children":[{"label":"免听申请(新)","value":"/newEXLApply"},{"label":"免修申请","value":"/EXLApplication"},{"label":"选课网我的成绩","value":"/oldStysteMyGrades"},{"label":"申请校内学分认定","value":"/InSchoolCreditApplication"},{"label":"申请校外学分认定","value":"/offCampusCreditApplication"}],"icon":"🏆"},{"label":"迎新","children":[{"label":"我的迎新任务","value":"/welcome"},{"label":"我的入学考试信息","value":"/myExam"}],"icon":"🎉"},{"label":"我的导师","children":[{"label":"新生导师","children":[{"label":"新生见面会","value":"/schoolTutorMeeting"},{"label":"我的导师","value":"/mySchoolTutor"},{"label":"申请导师","value":"/schoolTutorApply"}]},{"label":"学院导师","children":[{"label":"学院导师信息查询","value":"/collegeTutorMessage"},{"label":"我的导师","value":"/myCollegeTutor"},{"label":"申请导师","value":"/collegeTutorApply"}]},{"label":"互选导师","children":[{"label":"互选导师库查询","value":"/libraryQuery"},{"label":"申请互选导师","value":"/mutualApply"},{"label":"我的互选导师","value":"/myMutualTutor"},{"label":"导师指导记录","value":"/mutualTurorRecord"},{"label":"(学生新增)导师指导记录","value":"/tutorGuidMg"}]},{"label":"启迪导师","children":[{"label":"互选导师库查询","value":"/tms/studentTutor"},{"label":"申请互选导师","value":"/tms/studentApplyTutor"},{"label":"我的互选导师","value":"/tms/studentMyTutor"},{"label":"导师指导记录","value":"/tms/studentGuideRecord"}]}],"icon":"👨‍🏫"},{"label":"我的语言强化班","value":"/StrengtheningClass","children":[{"label":"语言强化班报名","value":"/scStudentRegistration"}],"icon":"🌐"},{"label":"教学大纲","children":[{"label":"教学大纲查询","value":"/undergraduateQuery"}],"icon":"📖"},{"label":"我的实习","value":"/practiceManagement","children":[{"label":"申请分散实习","value":"/dispersionPracticeApply"},{"label":"申请实践重修","value":"/practiceReworkManagement"}],"icon":"🧑‍💻"},{"label":"竞赛及考试","children":[{"label":"普通话等级考试报名","value":"/studentsRegist"},{"label":"信息技术水平报名","value":"/computerStuRegistration"},{"label":"国家汉字应用水平考试报名","value":"/studentsRegistr"},{"label":"我的学科竞赛成绩","value":"/myCompetitionResults"},{"label":"竞赛报名","value":"/examinationRegistration"},{"label":"我的竞赛成绩","value":"/myResults"}],"icon":"🏅"},{"label":"创新创业","children":[{"label":"竞赛目录查询","value":"/competitionAwards"},{"label":"申请成果记录","children":[{"label":"申请创新创业成果","value":"/resultApply"},{"label":"我的申请","value":"/resultApplication"},{"label":"创新创业成果记录","value":"/resultRecord"}]},{"label":"申请校级课程认定","children":[{"label":"申请《创新创业实践》课程认定","value":"/curriculumIdentification"},{"label":"我的申请","value":"/identificationApplication"}]},{"label":"申请院级课程认定","children":[{"label":"申请《创新创业能力拓展项目》课程认定","value":"/abilityCourseApplyList"},{"label":"我的申请","value":"/abilityCourseApplication"}]}],"icon":"💡"},{"label":"对外交流","children":[{"label":"申请对外交流","value":"/UGIEExchangeApplication"},{"label":"申请学分认定","value":"/UGIECreditApplication"}],"icon":"✈️"},{"label":"毕业设计","children":[{"label":"自拟课题申报","value":"/stuDeclareSubject"},{"label":"学生选题","value":"/studentTopic"},{"label":"查看任务书","value":"/taskView"},{"label":"申请课题变更","value":"/topicChange"},{"label":"提交开题报告","value":"/submitOpeningReport"},{"label":"提交中期检查","value":"/submitMidTermCheck"},{"label":"提交毕业设计（论文）","value":"/submitGraduationDesign"},{"label":"下载毕业设计相关文件","value":"/graduationDesignPrint"},{"label":"查看答辩安排","value":"/viewReplyArrangement"},{"label":"延期答辩申请","value":"/studentDefenceDelayApply"},{"label":"上传归档材料","value":"/archiveMaterials"}],"icon":"🎯"},{"label":"进阶式(微辅修)","children":[{"label":"我的报名","value":"/mySign"},{"label":"进阶式选课缴费","value":"/minorStudentPay"},{"label":"我的进阶式成绩","value":"/myMinorScore"}],"icon":"📈"},{"label":"社会实践课","children":[{"label":"我的成绩","value":"/inquiryResults"}],"icon":"🤝"},{"label":"外部系统","children":[{"label":"Canvas平台","value":"https://canvas.tongji.edu.cn/"},{"label":"云课堂教学系统","value":"https://courses.tongji.edu.cn"},{"label":"智慧树SPOC","value":"https://ids.tongji.edu.cn:8443/nidp/oauth/nam/authz?scope=profile&response_type=code&redirect_uri=http%3A%2F%2Foc.zhihuishu.com%2Foauth%2Fcallback%2Ftongji&client_id=8a40d497-8625-4763-8aeb-644024bb9661"},{"label":"媒资库|录课回看","value":"https://look.tongji.edu.cn"}],"icon":"🔗"}];

  /* ================= 样式 ================= */
  var CSS = [
    '#tj-func-panel{position:fixed;left:0;right:0;top:0;bottom:50px;z-index:1200;display:none;background:#f6f7fb;color:#2b3b4e;overflow:hidden;box-sizing:border-box}',
    '#tj-func-panel.tj-open{display:block}',
    '.tj-func-settings{position:absolute;top:8px;left:8px;z-index:30;display:none;align-items:center;justify-content:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#f2f5f9;color:#606266;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-func-settings.tj-show{display:flex}',
    '.tj-func-settings svg{display:block}',
    '.tj-func-close{position:absolute;top:8px;right:8px;z-index:30;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#f2f5f9;color:#606266;font-size:20px;line-height:34px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-func-body{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:56px 12px 24px;box-sizing:border-box}',
    '.tj-func-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-content:start}',
    '.tj-func-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;height:92px;padding:8px 4px;border:1px solid #eef1f5;border-radius:14px;background:rgba(255,255,255,.78);box-sizing:border-box;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-func-tile:active{background:#dbeafe}',
    '.tj-func-tile__icon{display:flex;align-items:center;justify-content:center;width:100%;height:34px;font-size:28px;line-height:1}',
    '.tj-func-tile__label{width:100%;margin-top:6px;font-size:12px;line-height:1.3;color:#2b3b4e;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}',
    '.tj-func-other-title{margin:8px 2px 0;padding:10px 2px 2px;border-top:1px solid #e9eef5;color:#8a94a3;font-size:13px;font-weight:600;line-height:1.4;text-align:left}',
    '.tj-func-other-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}',
    '.tj-func-row{display:flex;align-items:center;height:46px;padding:0 12px;border:1px solid #eef1f5;border-radius:10px;background:rgba(255,255,255,.78);box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-func-row:active{background:#dbeafe}',
    '.tj-func-row__icon{flex:0 0 28px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;margin-right:8px;font-size:20px;line-height:1}',
    '.tj-func-row__label{flex:1;min-width:0;font-size:13px;line-height:1.3;color:#2b3b4e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tj-func-mask{position:absolute;inset:0;z-index:10;display:none;background:rgba(15,23,42,.32)}',
    '.tj-func-card{position:absolute;top:50%;left:50%;z-index:20;display:none;flex-direction:column;width:min(320px,calc(100% - 32px));max-height:74%;overflow:hidden;border-radius:16px;background:rgba(255,255,255,.9);box-shadow:0 16px 48px rgba(20,40,80,.24);transform:translate(-50%,-50%);box-sizing:border-box}',
    '#tj-func-panel.tj-card-open .tj-func-mask{display:block}',
    '#tj-func-panel.tj-card-open .tj-func-card{display:flex}',
    '.tj-func-card-head{position:relative;flex:0 0 auto;padding:14px 46px 10px;border-bottom:1px solid #eef1f5;background:#fff;box-sizing:border-box}',
    '.tj-func-card-title{overflow:hidden;color:#2b3b4e;font-size:15px;font-weight:600;line-height:1.4;text-align:center;text-overflow:ellipsis;white-space:nowrap}',
    '.tj-func-back,.tj-func-card-close{position:absolute;top:8px;z-index:25;display:flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:#f2f5f9;color:#606266;font-size:18px;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.tj-func-back{left:8px;font-size:20px}',
    '.tj-func-card-close{right:8px}',
    '.tj-func-card-list{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 6px 12px;box-sizing:border-box}',
    '.tj-func-item{display:flex;align-items:center;height:44px;padding:0 24px 0 12px;border-radius:8px;font-size:14px;color:#2b3b4e;box-sizing:border-box;cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent}',
    '.tj-func-item:active{background:#eef3ff}',
    '.tj-func-item__text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tj-func-item__arrow{position:absolute;right:8px;top:50%;transform:translateY(-50%);color:#c0c4cc;font-size:16px}',
    '.tj-func-empty{padding:24px;text-align:center;color:#909399;font-size:13px}',
    '.tj-func-tab .van-tabbar-item__icon{display:flex;align-items:center;justify-content:center}',
    '.tj-func-tab svg{display:block}',
    '.tj-func-tab{-webkit-tap-highlight-color:transparent}',
    '.tj-sc-sheet-actions{display:flex;justify-content:flex-end;margin-top:14px}',
    /* ===== 日程（校历） ===== */
    '#tj-sched-panel{position:fixed;left:0;right:0;top:0;bottom:50px;z-index:1200;display:none;flex-direction:column;background:#f5f6fa;color:#2b3b4e;overflow:hidden;box-sizing:border-box}',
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
    '.tj-sched-icon{display:flex;align-items:center;justify-content:center;width:24px;height:24px}',
    /* ===== 站点自带 tabbar：背景模糊 ===== */
    '.van-tabbar{background:rgba(255,255,255,.72) !important;-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4)}',
    '.van-tabbar-item.tj-onesys-hidden{display:none !important}',
    /* ===== 加载超过 3s 时的刷新按钮 ===== */
    '#tj-a4-refresh{position:fixed;right:14px;bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:1500;display:none;align-items:center;gap:6px;height:40px;padding:0 14px;border:0;border-radius:20px;background:#405CAD;color:#fff;font-size:13px;line-height:1;box-shadow:0 4px 14px rgba(64,92,173,.35);cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#tj-a4-refresh.tj-show{display:inline-flex}',
    '#tj-a4-refresh svg{display:block;flex:0 0 auto}',
    /* ===== 子页面自注入底部导航 ===== */
    'html.tj-all4u-ttb-on body{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px)) !important}',
    '#tj-all4u-ttb{position:fixed;left:0;right:0;bottom:0;z-index:1300;display:flex;align-items:stretch;height:calc(56px + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);border-top:1px solid rgba(236,239,244,.8);box-sizing:border-box}',
    '#tj-all4u-ttb .tj-ttb-item{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:56px;margin:0;padding:0;border:0;background:transparent;color:rgb(152,152,152);font-size:12px;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '#tj-all4u-ttb .tj-ttb-item:active{opacity:.75}',
    '#tj-all4u-ttb .tj-ttb-item svg{display:block;flex:0 0 auto}',
    '#tj-all4u-ttb .tj-ttb-item span{display:block;white-space:nowrap}',
    '#tj-all4u-ttb .tj-ttb-item.tj-active{color:rgb(64,92,173)}',
    '#tj-all4u-ttb .tj-ttb-item.tj-active svg{color:rgb(46,92,173)}'
  ].join('');

  /* ================= 状态 ================= */
  var panel = null;
  var panelOpen = false;
  var openedUrl = '';
  var listStack = [];

  function isMobile() {
    return window.innerWidth <= MOBILE_MAX;
  }

  function ensureStyle() {
    if (document.getElementById('tj-func-style')) return;
    var style = document.createElement('style');
    style.id = 'tj-func-style';
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ================= 跳转 ================= */
  function navigate(value) {
    var url = String(value || '').trim();
    if (!url) return;
    url = url.replace(/&amp;/g, '&');
    if (/^https?:\/\//i.test(url)) {
      window.location.href = url;
      return;
    }
    if (url.charAt(0) !== '/') url = '/' + url;
    window.location.href = 'https://1.tongji.edu.cn' + url;
  }

  /* ================= 面板 ================= */
  function ensurePanel() {
    if (panel && panel.isConnected) return panel;

    panel = document.createElement('div');
    panel.id = 'tj-func-panel';
    panel.innerHTML =
      '<button type="button" class="tj-func-settings" aria-label="设置">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M19.14,12.94c0.04,-0.3 0.06,-0.61 0.06,-0.94c0,-0.32 -0.02,-0.64 -0.07,-0.94l2.03,-1.58c0.18,-0.14 0.23,-0.41 0.12,-0.61l-1.92,-3.32c-0.12,-0.22 -0.37,-0.29 -0.59,-0.22l-2.39,0.96c-0.5,-0.38 -1.03,-0.7 -1.62,-0.94L14.4,2.81c-0.04,-0.24 -0.24,-0.41 -0.48,-0.41h-3.84c-0.24,0 -0.43,0.17 -0.47,0.41L9.25,5.35C8.66,5.59 8.12,5.92 7.63,6.29L5.24,5.33c-0.22,-0.08 -0.47,0 -0.59,0.22L2.74,8.87C2.62,9.08 2.66,9.34 2.86,9.48l2.03,1.58C4.84,11.36 4.8,11.69 4.8,12s0.02,0.64 0.07,0.94l-2.03,1.58c-0.18,0.14 -0.23,0.41 -0.12,0.61l1.92,3.32c0.12,0.22 0.37,0.29 0.59,0.22l2.39,-0.96c0.5,0.38 1.03,0.7 1.62,0.94l0.36,2.54c0.05,0.24 0.24,0.41 0.48,0.41h3.84c0.24,0 0.44,-0.17 0.47,-0.41l0.36,-2.54c0.59,-0.24 1.13,-0.56 1.62,-0.94l2.39,0.96c0.22,0.08 0.47,0 0.59,-0.22l1.92,-3.32c0.12,-0.22 0.07,-0.47 -0.12,-0.61L19.14,12.94zM12,15.6c-1.98,0 -3.6,-1.62 -3.6,-3.6s1.62,-3.6 3.6,-3.6s3.6,1.62 3.6,3.6S13.98,15.6 12,15.6z"/></svg>' +
      '</button>' +
      '<button type="button" class="tj-func-close" aria-label="关闭">×</button>' +
      '<div class="tj-func-body"></div>' +
      '<div class="tj-func-mask"></div>' +
      '<div class="tj-func-card">' +
      '<div class="tj-func-card-head">' +
      '<button type="button" class="tj-func-back" aria-label="返回">‹</button>' +
      '<div class="tj-func-card-title"></div>' +
      '<button type="button" class="tj-func-card-close" aria-label="关闭">×</button>' +
      '</div>' +
      '<div class="tj-func-card-list"></div>' +
      '</div>';

    panel.querySelector('.tj-func-close').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      closePanel();
    });
    panel.querySelector('.tj-func-settings').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var appBridge = getAppBridge();
      if (appBridge && typeof appBridge.openSettings === 'function') {
        appBridge.openSettings();
      }
    });
    panel.querySelector('.tj-func-back').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      goBack();
    });
    panel.querySelector('.tj-func-card-close').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      closeCard();
    });
    panel.querySelector('.tj-func-mask').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      closeCard();
    });

    document.body.appendChild(panel);
    return panel;
  }

  function buildTile(item, onClick) {
    var tile = document.createElement('div');
    tile.className = 'tj-func-tile';

    var icon = document.createElement('div');
    icon.className = 'tj-func-tile__icon';
    icon.textContent = item.icon || '📌';

    var label = document.createElement('div');
    label.className = 'tj-func-tile__label';
    label.textContent = item.label;

    tile.appendChild(icon);
    tile.appendChild(label);
    tile.addEventListener('click', onClick);
    return tile;
  }

  function buildRow(item, onClick) {
    var row = document.createElement('div');
    row.className = 'tj-func-row';

    var icon = document.createElement('div');
    icon.className = 'tj-func-row__icon';
    icon.textContent = item.icon || '📌';

    var label = document.createElement('div');
    label.className = 'tj-func-row__label';
    label.textContent = item.label;

    row.appendChild(icon);
    row.appendChild(label);
    row.addEventListener('click', onClick);
    return row;
  }

  function openItem(item) {
    if (item.children && item.children.length) {
      openList(item);
    } else if (item.value) {
      navigate(item.value);
    }
  }

  function renderGrid() {
    if (!panel) return;
    closeCard();
    var settingsBtn = panel.querySelector('.tj-func-settings');
    if (settingsBtn) {
      var appBridge = getAppBridge();
      settingsBtn.classList.toggle(
        'tj-show',
        !!(appBridge && typeof appBridge.openSettings === 'function')
      );
    }
    var body = panel.querySelector('.tj-func-body');
    body.innerHTML = '';
    body.scrollTop = 0;

    var main = MENU.filter(function (item) {
      return OTHER_KEYS.indexOf(item.label) === -1;
    });
    var other = MENU.filter(function (item) {
      return OTHER_KEYS.indexOf(item.label) !== -1;
    });

    var grid = document.createElement('div');
    grid.className = 'tj-func-grid';
    grid.appendChild(
      buildTile({ icon: '👤', label: '我的' }, function () {
        var appBridge = getAppBridge();
        if (appBridge && typeof appBridge.openSettings === 'function') {
          appBridge.openSettings();
          return;
        }
        window.location.href = 'https://all4u.tongji.edu.cn/tj-portal/page/mobile/my';
      })
    );
    main.forEach(function (item) {
      grid.appendChild(
        buildTile(item, function () {
          openItem(item);
        })
      );
    });
    body.appendChild(grid);

    if (other.length) {
      var otherTitle = document.createElement('div');
      otherTitle.className = 'tj-func-other-title';
      otherTitle.textContent = '其它';
      body.appendChild(otherTitle);

      var list = document.createElement('div');
      list.className = 'tj-func-other-list';
      other.forEach(function (item) {
        list.appendChild(
          buildRow(item, function () {
            openItem(item);
          })
        );
      });
      body.appendChild(list);
    }
  }

  function renderList(item) {
    if (!panel) return;
    var title = panel.querySelector('.tj-func-card-title');
    var list = panel.querySelector('.tj-func-card-list');
    title.textContent = item.label;
    list.innerHTML = '';
    list.scrollTop = 0;

    var children = item.children || [];
    children.forEach(function (child) {
      var row = document.createElement('div');
      row.className = 'tj-func-item';

      var text = document.createElement('span');
      text.className = 'tj-func-item__text';
      text.textContent = child.label;
      row.appendChild(text);

      var hasChildren = child.children && child.children.length;
      if (hasChildren || !child.value) {
        var arrow = document.createElement('span');
        arrow.className = 'tj-func-item__arrow';
        arrow.textContent = '›';
        row.appendChild(arrow);
      }

      row.addEventListener('click', function () {
        if (hasChildren) {
          listStack.push(child);
          renderList(child);
        } else if (child.value) {
          navigate(child.value);
        }
      });

      list.appendChild(row);
    });

    if (!children.length) {
      var empty = document.createElement('div');
      empty.className = 'tj-func-empty';
      empty.textContent = '暂无内容';
      list.appendChild(empty);
    }

    panel.classList.add('tj-card-open');
  }

  function openList(item) {
    listStack = [item];
    renderList(item);
  }

  function closeCard() {
    if (panel) panel.classList.remove('tj-card-open');
    listStack = [];
  }

  function goBack() {
    listStack.pop();
    if (listStack.length) {
      renderList(listStack[listStack.length - 1]);
    } else {
      closeCard();
    }
  }

  function setTabActive(active) {
    var bar = document.querySelector('.van-tabbar');
    if (!bar) return;

    Array.prototype.forEach.call(
      bar.querySelectorAll('.van-tabbar-item'),
      function (item) {
        var icon = item.querySelector('.van-tabbar-item__icon div');
        if (item.classList.contains('tj-func-tab')) {
          item.style.color = active ? ACTIVE_COLOR : INACTIVE_COLOR;
          if (icon) icon.style.color = active ? ICON_ACTIVE_COLOR : INACTIVE_COLOR;
          return;
        }

        if (active) {
          if (!item.dataset.tjPrevColor) {
            item.dataset.tjPrevColor = item.style.color || '';
          }
          item.style.color = INACTIVE_COLOR;
          if (icon) {
            if (!icon.dataset.tjPrevColor) {
              icon.dataset.tjPrevColor = icon.style.color || '';
            }
            icon.style.color = INACTIVE_COLOR;
          }
        } else {
          if (item.dataset.tjPrevColor) {
            item.style.color = item.dataset.tjPrevColor;
            delete item.dataset.tjPrevColor;
          }
          if (icon && icon.dataset.tjPrevColor) {
            icon.style.color = icon.dataset.tjPrevColor;
            delete icon.dataset.tjPrevColor;
          }
        }
      }
    );
  }

  function openPanel() {
    if (!isMobile()) return;
    ensureStyle();
    if (sched.open) closeSched();
    ensurePanel();
    renderGrid();
    listStack = [];

    var bar = document.querySelector('.van-tabbar') || document.getElementById('tj-all4u-ttb');
    var height = bar ? Math.round(bar.getBoundingClientRect().height) : 56;
    panel.style.bottom = height + 'px';
    panel.classList.add('tj-open');
    panelOpen = true;
    openedUrl = window.location.href;
    setTabActive(true);
    updateSubTabActive();
  }

  function closePanel() {
    closeCard();
    if (panel) panel.classList.remove('tj-open');
    panelOpen = false;
    setTabActive(false);
    updateSubTabActive();
  }


  /* ================= 加载超过 3s 时显示刷新按钮 ================= */
  var refreshBtn = null;
  var stuckSince = 0;

  function ensureRefreshButton() {
    if (refreshBtn && refreshBtn.isConnected) return refreshBtn;
    refreshBtn = document.createElement('button');
    refreshBtn.id = 'tj-a4-refresh';
    refreshBtn.type = 'button';
    refreshBtn.setAttribute('aria-label', '刷新页面');
    refreshBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M20 11a8 8 0 1 0-2.3 6.3"/>' +
      '<path d="M20 4v7h-7"/>' +
      '</svg>' +
      '<span>刷新</span>';
    refreshBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      window.location.reload();
    });
    document.body.appendChild(refreshBtn);
    return refreshBtn;
  }

  function checkLoadingState() {
    if (!isMobile()) {
      if (refreshBtn) refreshBtn.classList.remove('tj-show');
      stuckSince = 0;
      return;
    }
    var loader = document.querySelector('.frame-loader');
    var appRoot =
      document.querySelector('.mobile_layout') ||
      document.querySelector('.van-tabbar') ||
      document.getElementById('app');
    var loaded = !loader && appRoot && appRoot.children.length > 0;
    if (loaded) {
      stuckSince = 0;
      if (refreshBtn) refreshBtn.classList.remove('tj-show');
      return;
    }
    if (!stuckSince) stuckSince = Date.now();
    if (Date.now() - stuckSince >= 3000) {
      ensureRefreshButton().classList.add('tj-show');
    }
  }

  /* ================= 首页“通知公告”标题改为“新闻” ================= */
  function renameHomeNoticeTitle() {
    if (!isMobile()) return;
    Array.prototype.forEach.call(document.querySelectorAll('.gglist > .ggtitle'), function (el) {
      if (el.closest('#tj-func-panel') || el.closest('#tj-sched-panel')) return;
      if (el.textContent.trim() === '通知公告') el.textContent = '新闻';
    });
  }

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
    return new Promise(function (resolve, reject) {
      // App 内置 JS 桥：WebView 没有 GM_xmlhttpRequest，由 App 用 1 系统 Cookie 代发请求
      var appBridge = getAppBridge();
      if (appBridge && typeof appBridge.httpRequest === 'function') {
        var id = 'r' + Date.now() + '_' + Math.floor(Math.random() * 1e6);
        var pending = (window.__tjAppHttpPending = window.__tjAppHttpPending || {});
        window.__tjAppHttp = function (rid, status, text) {
          var p = pending[rid];
          if (!p) return;
          delete pending[rid];
          if (status >= 200 && status < 300) {
            try {
              p.resolve(JSON.parse(text));
            } catch (e) {
              p.reject(new Error('数据解析失败'));
            }
          } else {
            p.reject(new Error('请求失败（' + status + '）'));
          }
        };
        pending[id] = { resolve: resolve, reject: reject };
        setTimeout(function () {
          if (pending[id]) {
            delete pending[id];
            reject(new Error('请求超时'));
          }
        }, 20000);
        try {
          appBridge.httpRequest(method, url, body ? JSON.stringify(body) : '', id);
        } catch (e) {
          delete pending[id];
          reject(e);
        }
        return;
      }

      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: method,
          url: url,
          data: body ? JSON.stringify(body) : undefined,
          headers: body
            ? { 'Content-Type': 'application/json', 'Accept': 'application/json' }
            : { 'Accept': 'application/json' },
          timeout: 20000,
          onload: function (res) {
            if (res.status >= 200 && res.status < 300) {
              try {
                resolve(typeof res.response === 'string' ? JSON.parse(res.response) : res.response);
              } catch (e) {
                reject(new Error('数据解析失败'));
              }
            } else {
              reject(new Error('请求失败（' + res.status + '）'));
            }
          },
          onerror: function () { reject(new Error('网络请求失败')); },
          ontimeout: function () { reject(new Error('请求超时')); }
        });
        return;
      }
      fetch(url, {
        method: method,
        credentials: 'include',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      }).then(function (r) {
        if (!r.ok) throw new Error('请求失败（' + r.status + '）');
        return r.json();
      }).then(resolve).catch(reject);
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

    var userPromise = fetch('/tj-portal/site/user_info', { credentials: 'include' })
      .then(function (r) { return r.json(); })
      .then(function (info) { return (info && info.d && info.d.account) || ''; })
      .catch(function () { return ''; });

    var calPromise = gmRequest(
      'GET',
      'https://1.tongji.edu.cn/api/baseresservice/schoolCalendar/currentTermCalendar?flag=0'
    );

    Promise.all([userPromise, calPromise])
      .then(function (res) {
        var account = res[0] || '';
        var cal = res[1];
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
            'https://1.tongji.edu.cn/api/baseresservice/schoolHoliday/list?year=' + y + '&t=' + Date.now()
          ).catch(function () { return null; });
        });

        var ttUrl =
          'https://1.tongji.edu.cn/api/electionservice/reportManagement/findStudentTimetab?calendarId=' +
          encodeURIComponent(semester.id) +
          '&studentCode=';
        var ttPromise = gmRequest('GET', ttUrl).catch(function () { return null; });

        var exPromise = gmRequest(
          'POST',
          'https://1.tongji.edu.cn/api/electionservice/undergraduateExamQuery/getStudentListPage',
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
    var bar = document.querySelector('.van-tabbar');
    if (!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('.van-tabbar-item'), function (item) {
      var icon = item.querySelector('.van-tabbar-item__icon div');
      if (item.classList.contains('tj-sched-tab')) {
        item.style.color = active ? ACTIVE_COLOR : INACTIVE_COLOR;
        if (icon) icon.style.color = active ? ICON_ACTIVE_COLOR : INACTIVE_COLOR;
        return;
      }
      if (active) {
        if (!item.dataset.tjPrevColor) item.dataset.tjPrevColor = item.style.color || '';
        item.style.color = INACTIVE_COLOR;
        if (icon) {
          if (!icon.dataset.tjPrevColor) icon.dataset.tjPrevColor = icon.style.color || '';
          icon.style.color = INACTIVE_COLOR;
        }
      } else {
        if (item.dataset.tjPrevColor) {
          item.style.color = item.dataset.tjPrevColor;
          delete item.dataset.tjPrevColor;
        }
        if (icon && icon.dataset.tjPrevColor) {
          icon.style.color = icon.dataset.tjPrevColor;
          delete icon.dataset.tjPrevColor;
        }
      }
    });
  }

  function openSched() {
    if (!isMobile()) return;
    ensureStyle();
    if (panelOpen) closePanel();
    ensureSchedPanel();
    var bar = document.querySelector('.van-tabbar') || document.getElementById('tj-all4u-ttb');
    var height = bar ? Math.round(bar.getBoundingClientRect().height) : 56;
    sched.panel.style.bottom = height + 'px';
    sched.panel.classList.add('tj-open');
    sched.open = true;
    sched.openedUrl = window.location.href;
    setSchedTabActive(true);
    updateSubTabActive();
    if (!sched.semester || Date.now() - sched.loadedAt > 5 * 60 * 1000) {
      loadSchedData();
    } else {
      renderSched();
    }
  }

  function closeSched() {
    if (sched.panel) sched.panel.classList.remove('tj-open');
    sched.open = false;
    setSchedTabActive(false);
    updateSubTabActive();
  }

  var CAL_ICON =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="5" width="18" height="16" rx="3"></rect>' +
    '<path d="M3 10h18M8 3v4M16 3v4"></path>' +
    '</svg>';

  function applySchedTab() {
    var bar = document.querySelector('.van-tabbar');
    if (!bar) return;
    var schedTab = null;
    Array.prototype.forEach.call(bar.querySelectorAll('.van-tabbar-item'), function (el) {
      if (el.classList.contains('tj-func-tab')) return;
      var textEl = el.querySelector('.van-tabbar-item__text');
      var label = (textEl || el).textContent.trim();
      if (label === '任务' || el.classList.contains('tj-sched-tab')) schedTab = el;
    });
    if (!schedTab) return;
    schedTab.classList.add('tj-sched-tab');
    var textEl = schedTab.querySelector('.van-tabbar-item__text');
    if (textEl && textEl.textContent.trim() !== '日程') {
      textEl.innerHTML = '<span>日程</span>';
    }
    var iconWrap = schedTab.querySelector('.van-tabbar-item__icon');
    if (iconWrap && !iconWrap.querySelector('svg')) {
      iconWrap.innerHTML = '<div class="tj-sched-icon">' + CAL_ICON + '</div>';
    }
    if (sched.open) setSchedTabActive(true);
  }


  /* ================= 移动门户子页面：自注入底部导航 ================= */
  var ALL4U_ROUTES = {
    home: '/tj-portal/page/mobile/index',
    hall: '/tj-portal/page/mobile/home',
    mine: '/tj-portal/page/mobile/my'
  };

  var SUB_TAB_ICONS = {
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
    one:
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3z"/>' +
      '<path d="M5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8z"/>' +
      '</svg>'
  };

  var SUB_TABS = [
    { key: 'home', label: '首页' },
    { key: 'hall', label: '大厅' },
    { key: 'func', label: '功能' },
    { key: 'sched', label: '日程' },
    { key: 'one', label: '1 系统' }
  ];

  function ensureSubpageTabbar() {
    var existing = document.getElementById('tj-all4u-ttb');
    var siteBar = document.querySelector('.van-tabbar');

    if (!isMobile() || siteBar) {
      if (existing) existing.remove();
      document.documentElement.classList.remove('tj-all4u-ttb-on');
      return;
    }
    if (!document.body) return;

    if (!existing) {
      existing = document.createElement('nav');
      existing.id = 'tj-all4u-ttb';
      existing.setAttribute('aria-label', '底部导航');
      SUB_TABS.forEach(function (tab) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tj-ttb-item';
        btn.setAttribute('data-tab', tab.key);
        btn.innerHTML = SUB_TAB_ICONS[tab.key] + '<span>' + tab.label + '</span>';
        btn.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
          onSubTabClick(tab.key);
        });
        existing.appendChild(btn);
      });
      document.body.appendChild(existing);
    }

    document.documentElement.classList.add('tj-all4u-ttb-on');
    updateSubTabActive();
  }

  function onSubTabClick(key) {
    if (key === 'func') {
      if (panelOpen) closePanel();
      else openPanel();
      return;
    }
    if (key === 'sched') {
      if (sched.open) closeSched();
      else openSched();
      return;
    }
    if (key === 'one') {
      if (panelOpen) closePanel();
      if (sched.open) closeSched();
      window.location.href = 'https://1.tongji.edu.cn/workbench';
      return;
    }
    var path = ALL4U_ROUTES[key];
    if (!path) return;
    if (panelOpen) closePanel();
    if (sched.open) closeSched();
    if (window.location.pathname === path) return;
    window.location.href = 'https://all4u.tongji.edu.cn' + path;
  }

  function updateSubTabActive() {
    var el = document.getElementById('tj-all4u-ttb');
    if (!el) return;
    var path = window.location.pathname;
    Array.prototype.forEach.call(el.querySelectorAll('.tj-ttb-item'), function (item) {
      var key = item.getAttribute('data-tab');
      var active = false;
      if (key === 'func') active = panelOpen;
      else if (key === 'sched') active = sched.open;
      else if (key === 'home') active = path.indexOf(ALL4U_ROUTES.home) === 0;
      else if (key === 'hall') active = path.indexOf(ALL4U_ROUTES.hall) === 0;
      else if (key === 'mine') active = path.indexOf(ALL4U_ROUTES.mine) === 0;
      item.classList.toggle('tj-active', active);
      item.style.color = active ? ACTIVE_COLOR : INACTIVE_COLOR;
      var svg = item.querySelector('svg');
      if (svg) svg.style.color = active ? ICON_ACTIVE_COLOR : INACTIVE_COLOR;
    });
  }

  /* ================= 站点自带 tabbar：把“我的”换成“1 系统” ================= */
  var ONESYS_ICON =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3z"/>' +
    '<path d="M5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8z"/>' +
    '</svg>';

  function applyOneSysTab() {
    var bar = document.querySelector('.van-tabbar');
    if (!bar) return;

    // 隐藏站点自带的“我的”tab，改为自建“1 系统”tab（自建 tab 点击最可靠）
    Array.prototype.forEach.call(bar.querySelectorAll('.van-tabbar-item'), function (el) {
      if (
        el.classList.contains('tj-func-tab') ||
        el.classList.contains('tj-sched-tab') ||
        el.classList.contains('tj-onesys-tab')
      ) {
        return;
      }
      var textEl = el.querySelector('.van-tabbar-item__text');
      var label = (textEl || el).textContent.trim();
      if (label === '我的') el.classList.add('tj-onesys-hidden');
    });

    if (!bar.querySelector('.tj-onesys-tab')) {
      var tab = document.createElement('div');
      tab.className = 'van-tabbar-item tj-onesys-tab';
      tab.style.color = INACTIVE_COLOR;
      tab.innerHTML =
        '<div class="van-tabbar-item__icon">' +
        '<div class="tj-sched-icon">' + ONESYS_ICON + '</div>' +
        '</div>' +
        '<div class="van-tabbar-item__text"><span>1 系统</span></div>';
      tab.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        window.location.href = 'https://1.tongji.edu.cn/workbench';
      });
      bar.appendChild(tab);
    }
  }

  /* ================= 底部导航插入“功能” ================= */
  function ensureTab() {
    if (!isMobile()) {
      if (panelOpen) closePanel();
      if (sched.open) closeSched();
      var old = document.querySelector('.tj-func-tab');
      if (old) old.remove();
      return;
    }

    var bar = document.querySelector('.van-tabbar');
    if (!bar) return;

    var tab = bar.querySelector('.tj-func-tab');
    if (!tab) {
      tab = document.createElement('div');
      tab.className = 'van-tabbar-item tj-func-tab';
      tab.style.color = INACTIVE_COLOR;
      tab.innerHTML =
        '<div class="van-tabbar-item__icon">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="3" y="3" width="7" height="7" rx="1.6"></rect>' +
        '<rect x="14" y="3" width="7" height="7" rx="1.6"></rect>' +
        '<rect x="3" y="14" width="7" height="7" rx="1.6"></rect>' +
        '<rect x="14" y="14" width="7" height="7" rx="1.6"></rect>' +
        '</svg>' +
        '</div>' +
        '<div class="van-tabbar-item__text"><span>功能</span></div>';

      tab.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (panelOpen) {
          closePanel();
        } else {
          openPanel();
        }
      });
    }

    var originals = Array.prototype.filter.call(
      bar.querySelectorAll('.van-tabbar-item'),
      function (el) {
        return !el.classList.contains('tj-func-tab');
      }
    );
    var ref = originals[2] || null;
    if (tab.parentElement !== bar || tab.nextElementSibling !== ref) {
      bar.insertBefore(tab, ref);
    }

    applySchedTab();
    applyOneSysTab();

    if (panelOpen) setTabActive(true);
    if (sched.open) setSchedTabActive(true);
  }

  /* ================= “1 系统” tab 点击：跳转 1 系统主页 ================= */
  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      var tab = target.closest('.van-tabbar-item');
      if (!tab) return;
      var labelEl = tab.querySelector('.van-tabbar-item__text');
      var label = (labelEl || tab).textContent.trim();
      if (!tab.classList.contains('tj-onesys-tab') && label !== '1 系统' && label !== '我的') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      window.location.href = 'https://1.tongji.edu.cn/workbench';
    },
    true
  );

  /* ================= 我的页“日程”入口：改为打开内置校历 ================= */
  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      var item = target.closest('.check-top > div');
      if (!item) return;
      if ((item.textContent || '').trim() !== '日程') return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (panelOpen) closePanel();
      openSched();
    },
    true
  );

  /* ================= 日程 tab 点击：打开/关闭校历面板 ================= */
  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('.tj-sched-tab')) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (sched.open) {
        closeSched();
      } else {
        openSched();
      }
    },
    true
  );

  /* ================= 其它 tab 点击时关闭面板 ================= */
  document.addEventListener(
    'click',
    function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      if (!panelOpen && !sched.open) return;
      if (
        target.closest('.tj-func-tab') ||
        target.closest('.tj-sched-tab') ||
        target.closest('#tj-func-panel') ||
        target.closest('#tj-sched-panel')
      ) {
        return;
      }
      if (target.closest('.van-tabbar-item')) {
        if (panelOpen) closePanel();
        if (sched.open) closeSched();
      }
    },
    true
  );

  /* ================= 从 1 系统底部导航跳转时自动切换对应 tab ================= */
  function handleHashTab() {
    var match = (window.location.hash || '').match(/tj-tab=(hall|task|mine|index|sched)/);
    if (!match) return;

    var key = match[1];
    var name = { hall: '大厅', task: '任务', mine: '我的', index: '首页', sched: '日程' }[key];
    var startPath = window.location.pathname;
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (e) {}

    if (!name) return;
    if (key === 'mine') {
      window.location.href = 'https://all4u.tongji.edu.cn/tj-portal/page/mobile/my';
      return;
    }

    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (key !== 'index' && key !== 'sched' && window.location.pathname !== startPath) {
        clearInterval(timer);
        return;
      }
      if (tries > 60) {
        clearInterval(timer);
        return;
      }
      var bar = document.querySelector('.van-tabbar');
      var target = null;
      if (bar) {
        Array.prototype.forEach.call(bar.querySelectorAll('.van-tabbar-item'), function (el) {
          if (!target && el.textContent.trim() === name) target = el;
        });
      }
      if (!target) return;

      if (key === 'index' || key === 'sched') {
        clearInterval(timer);
        target.click();
        return;
      }
      // 路由刚初始化时首次点击可能被忽略，持续重试直到路径变化
      if (tries === 1 || tries % 5 === 0) target.click();
    }, 100);
  }

  /* ================= 监听 ================= */
  var scheduled = false;

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      ensureStyle();
      ensureTab();
      ensureSubpageTabbar();
      renameHomeNoticeTitle();
      if (panelOpen && openedUrl && openedUrl !== window.location.href) {
        closePanel();
      }
      if (sched.open && sched.openedUrl && sched.openedUrl !== window.location.href) {
        closeSched();
      }
    });
  }

  var inited = false;

  function init() {
    if (inited) return;
    inited = true;
    ensureStyle();
    ensureTab();
    ensureSubpageTabbar();
    renameHomeNoticeTitle();
    handleHashTab();

    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    // 兜底心跳：document.write 重写文档后 MutationObserver 可能挂到旧节点上
    setInterval(function () {
      ensureStyle();
      ensureTab();
      ensureSubpageTabbar();
      updateSubTabActive();
      checkLoadingState();
    }, 1000);

    window.addEventListener('resize', function () {
      ensureTab();
      ensureSubpageTabbar();
      if (panelOpen && panel) {
        var bar = document.querySelector('.van-tabbar') || document.getElementById('tj-all4u-ttb');
        var height = bar ? Math.round(bar.getBoundingClientRect().height) : 56;
        panel.style.bottom = height + 'px';
      }
      if (sched.open && sched.panel) {
        var bar2 = document.querySelector('.van-tabbar') || document.getElementById('tj-all4u-ttb');
        var height2 = bar2 ? Math.round(bar2.getBoundingClientRect().height) : 56;
        sched.panel.style.bottom = height2 + 'px';
      }
    });

    window.addEventListener('popstate', function () {
      if (panelOpen) closePanel();
      if (sched.open) closeSched();
    });
  }

  function boot() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
      init();
    }
  }

  fixStaleAssetsEarly();
  boot();
})();
