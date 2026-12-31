package com.example.tongjimobile;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.content.ContextCompat;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** 桌面小组件“今日日程”：只读本地缓存，按当天日期渲染，不联网、不跑 WebView。 */
public class TodayWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_TICK = "com.example.tongjimobile.action.WIDGET_TICK";
    private static final int MAX_ROWS = 3;
    private static final int PERIODS = 11;
    private static final int REQUEST_TICK = 1001;
    private static final int REQUEST_OPEN = 1002;
    private static final String[] PERIOD_START = {
            "08:00", "08:50", "10:00", "10:50", "13:30", "14:20",
            "15:30", "16:20", "18:30", "19:20", "20:10"
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        refreshAll(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager,
                                          int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        refreshAll(context);
    }

    @Override
    public void onEnabled(Context context) {
        super.onEnabled(context);
        scheduleNextMidnight(context);
        refreshAll(context);
    }

    @Override
    public void onDisabled(Context context) {
        super.onDisabled(context);
        cancelMidnight(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        try {
            if (ACTION_TICK.equals(intent.getAction())) {
                refreshAll(context);
                scheduleNextMidnight(context);
            }
        } catch (Throwable ignored) {
        }
    }

    /** 刷新桌面上所有该小组件；任何异常都吞掉，绝不让 Provider 崩溃。 */
    public static void refreshAll(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName name = new ComponentName(context, TodayWidgetProvider.class);
            int[] ids = manager.getAppWidgetIds(name);
            if (ids == null || ids.length == 0) return;
            for (int id : ids) {
                try {
                    int[] size = widgetSizeDp(context, manager, id);
                    boolean tall = size[1] >= size[0] && size[1] > 0;
                    manager.updateAppWidget(id, tall ? buildTallViews(context, size[1]) : buildViews(context));
                } catch (Throwable ignored) {
                }
            }
        } catch (Throwable ignored) {
        }
    }

    /** 返回 {宽dp, 高dp}；竖屏用 MIN_WIDTH/MAX_HEIGHT，横屏反之。 */
    private static int[] widgetSizeDp(Context context, AppWidgetManager manager, int widgetId) {
        int[] out = {0, 0};
        try {
            Bundle options = manager.getAppWidgetOptions(widgetId);
            if (options == null) return out;
            int minW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
            int minH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
            int maxW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minW);
            int maxH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minH);
            boolean landscape = context.getResources().getConfiguration().orientation
                    == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
            out[0] = landscape ? maxW : minW;
            out[1] = landscape ? minH : maxH;
        } catch (Throwable ignored) {
        }
        return out;
    }

    private static int mapForLocation(String location) {
        String t = location == null ? "" : location.trim();
        if (t.isEmpty() || "—".equals(t) || "-".equals(t)) return 0;
        if (t.contains("衷和楼")) return R.drawable.map_zhonghe;
        if (t.contains("物理馆")) return R.drawable.map_wuliguan;
        if (t.contains("瑞安楼")) return R.drawable.map_ruianlou;
        if (t.contains("手球训练馆") || t.contains("南区体育馆")) return R.drawable.map_shouqiu;
        if (t.contains("四平机房") || t.contains("机房")) return R.drawable.map_siping_lab;
        if (t.startsWith("南") || t.contains("南楼")) return R.drawable.map_nanlou;
        if (t.startsWith("北") || t.contains("北楼")) return R.drawable.map_beilou;
        return 0;
    }

    private static String subText(ScheduleCache.Event ev) {
        String sub = ev.time == null ? "" : ev.time;
        if (ev.location != null && !ev.location.isEmpty() && !"—".equals(ev.location)) {
            sub = sub.isEmpty() ? ev.location : sub + " · " + ev.location;
        }
        return sub;
    }

    private static String roomText(ScheduleCache.Event ev) {
        if (ev.location == null || ev.location.isEmpty() || "—".equals(ev.location)) return "";
        return ev.location;
    }

    private static int viewId(Context context, String name) {
        return context.getResources().getIdentifier(name, "id", context.getPackageName());
    }

    private static void bindHeader(Context context, RemoteViews views, Calendar now, ScheduleCache.Snapshot snap) {
        String dateText = new SimpleDateFormat("M月d日 EEEE", Locale.CHINA).format(now.getTime());
        views.setTextViewText(R.id.widgetDate, dateText);
        int week = ScheduleCache.weekOf(snap, now);
        if (week > 0) {
            views.setTextViewText(R.id.widgetWeek, context.getString(R.string.widget_week, week));
            views.setViewVisibility(R.id.widgetWeek, View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widgetWeek, View.GONE);
        }
    }

    private static void bindClick(Context context, RemoteViews views) {
        Intent open = new Intent(context, MainActivity.class);
        open.putExtra("open_tab", "sched");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(
                context, REQUEST_OPEN, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widgetRoot, pi);
    }

    /** 横版：日期 + 课程卡片列表（最多 3 条 + 还有 N 项），样式与日程页课程卡片一致。 */
    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        try {
            Calendar now = Calendar.getInstance();
            String dateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime());
            ScheduleCache.Snapshot snap = ScheduleCache.load(context);
            bindHeader(context, views, now, snap);

            List<ScheduleCache.Event> events = ScheduleCache.eventsFor(snap, dateKey);
            if (snap == null) {
                views.setTextViewText(R.id.widgetEmpty, context.getString(R.string.widget_sync_hint));
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
            } else if (events.isEmpty()) {
                views.setTextViewText(R.id.widgetEmpty, context.getString(R.string.widget_empty));
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widgetEmpty, View.GONE);
            }

            for (int i = 0; i < MAX_ROWS; i++) {
                int rowId = viewId(context, "row" + i);
                if (i < events.size()) {
                    ScheduleCache.Event ev = events.get(i);
                    boolean exam = "exam".equals(ev.category);
                    int mapRes = exam ? 0 : mapForLocation(ev.location);
                    views.setViewVisibility(rowId, View.VISIBLE);
                    views.setInt(rowId, "setBackgroundResource",
                            exam ? R.drawable.widget_slot_exam : R.drawable.widget_slot_course);
                    views.setInt(viewId(context, "rowBar" + i), "setBackgroundResource",
                            exam ? R.drawable.widget_bar_exam : R.drawable.widget_bar_course);
                    views.setTextViewText(viewId(context, "title" + i), ev.title);
                    views.setTextViewText(viewId(context, "sub" + i), subText(ev));
                    int mapId = viewId(context, "rowMap" + i);
                    int scrimId = viewId(context, "rowScrim" + i);
                    int pinId = viewId(context, "pin" + i);
                    if (mapRes != 0) {
                        views.setImageViewResource(mapId, mapRes);
                        views.setViewVisibility(mapId, View.VISIBLE);
                        views.setViewVisibility(scrimId, View.VISIBLE);
                        views.setViewVisibility(pinId, View.VISIBLE);
                    } else {
                        views.setViewVisibility(mapId, View.GONE);
                        views.setViewVisibility(scrimId, View.GONE);
                        views.setViewVisibility(pinId, View.GONE);
                    }
                } else {
                    views.setViewVisibility(rowId, View.GONE);
                }
            }
            if (events.size() > MAX_ROWS) {
                views.setTextViewText(
                        R.id.widgetMore,
                        context.getString(R.string.widget_more, events.size() - MAX_ROWS)
                );
                views.setViewVisibility(R.id.widgetMore, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widgetMore, View.GONE);
            }
            bindClick(context, views);
        } catch (Throwable t) {
            try {
                views.setTextViewText(R.id.widgetEmpty, context.getString(R.string.widget_empty));
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
            } catch (Throwable ignored) {
            }
        }
        return views;
    }

    /** 竖版：11 节课表，同一节课跨多节的合并为一张卡片；样式与日程页一致。 */
    private static RemoteViews buildTallViews(Context context, int widgetHeightDp) {
        boolean merge = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        RemoteViews views = new RemoteViews(
                context.getPackageName(),
                merge ? R.layout.widget_today_tall : R.layout.widget_today_tall_legacy
        );
        try {
            Calendar now = Calendar.getInstance();
            String dateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime());
            ScheduleCache.Snapshot snap = ScheduleCache.load(context);
            bindHeader(context, views, now, snap);

            List<ScheduleCache.Event> events = ScheduleCache.eventsFor(snap, dateKey);

            if (snap == null || events.isEmpty()) {
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
                views.setTextViewText(
                        R.id.widgetEmpty,
                        context.getString(snap == null ? R.string.widget_sync_hint : R.string.widget_empty)
                );
                views.setViewVisibility(R.id.tGrid, View.GONE);
                views.setViewVisibility(R.id.widgetAlert, View.GONE);
                views.setViewVisibility(R.id.widgetMore, View.GONE);
                bindClick(context, views);
                return views;
            }

            views.setViewVisibility(R.id.widgetEmpty, View.GONE);
            views.setViewVisibility(R.id.tGrid, View.VISIBLE);

            StringBuilder alerts = new StringBuilder();
            int more = 0;
            for (ScheduleCache.Event ev : events) {
                if (ev.startPeriod <= 0) {
                    if ("holiday".equals(ev.category) || "adjust".equals(ev.category)) {
                        if (alerts.length() > 0) alerts.append(" · ");
                        alerts.append(ev.title);
                    } else {
                        more++;
                    }
                }
            }
            if (alerts.length() > 0) {
                views.setTextViewText(R.id.widgetAlert, alerts.toString());
                views.setViewVisibility(R.id.widgetAlert, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widgetAlert, View.GONE);
            }

            // 规划每一节：起始节显示整张卡片（跨多节合并），后续节隐藏
            int[] rowEvent = new int[PERIODS + 1];
            boolean[] rowHide = new boolean[PERIODS + 1];
            int[] rowSpan = new int[PERIODS + 1];
            for (int p = 0; p <= PERIODS; p++) rowEvent[p] = -1;
            for (int ei = 0; ei < events.size(); ei++) {
                ScheduleCache.Event ev = events.get(ei);
                int s = ev.startPeriod;
                if (s <= 0) continue;
                int e = ev.endPeriod < s ? s : ev.endPeriod;
                if (s > PERIODS) s = PERIODS;
                if (e > PERIODS) e = PERIODS;
                boolean free = true;
                for (int p = s; p <= e; p++) {
                    if (rowEvent[p] != -1 || rowHide[p]) { free = false; break; }
                }
                if (!free) continue;
                rowEvent[s] = ei;
                rowSpan[s] = e - s + 1;
                for (int p = s + 1; p <= e; p++) rowHide[p] = true;
            }

            float density = context.getResources().getDisplayMetrics().density;
            int gridPx = 0;
            if (merge) {
                int hDp = widgetHeightDp > 0 ? widgetHeightDp : 300;
                int chrome = 20 + 22 + 4 + (alerts.length() > 0 ? 14 : 0) + (more > 0 ? 14 : 0);
                int availDp = Math.max(110, hDp - chrome);
                gridPx = (int) (availDp * density);
            }
            float unitPx = gridPx / (float) PERIODS;

            int activeColor = ContextCompat.getColor(context, R.color.widget_text);
            int mutedColor = ContextCompat.getColor(context, R.color.widget_muted);

            for (int i = 0; i < PERIODS; i++) {
                int period = i + 1;
                int rowId = viewId(context, "tRow" + i);
                int periodId = viewId(context, "tPeriod" + i);
                int cellId = viewId(context, "tCell" + i);
                int mapId = viewId(context, "tMap" + i);
                int scrimId = viewId(context, "tScrim" + i);
                int barId = viewId(context, "tBar" + i);
                int titleId = viewId(context, "tTitle" + i);
                int subId = viewId(context, "tSub" + i);
                int pinId = viewId(context, "tPin" + i);

                if (merge && rowHide[period]) {
                    views.setViewVisibility(rowId, View.GONE);
                    continue;
                }
                views.setViewVisibility(rowId, View.VISIBLE);

                int ei = rowEvent[period];
                if (!merge) {
                    ei = -1;
                    for (int k = 0; k < events.size(); k++) {
                        ScheduleCache.Event cand = events.get(k);
                        if (cand.startPeriod > 0 && cand.startPeriod <= period && period <= cand.endPeriod) {
                            ei = k;
                            break;
                        }
                    }
                }
                if (merge) {
                    int span = ei >= 0 ? rowSpan[period] : 1;
                    float gapPx = 5f * density;
                    views.setViewLayoutHeight(
                            rowId,
                            Math.max(unitPx * span - gapPx, unitPx),
                            TypedValue.COMPLEX_UNIT_PX
                    );
                }

                if (ei < 0) {
                    views.setTextViewText(periodId, period + "\n" + PERIOD_START[i]);
                    views.setTextColor(periodId, mutedColor);
                    views.setInt(cellId, "setBackgroundResource", R.drawable.widget_slot_empty);
                    views.setTextViewText(titleId, "");
                    views.setTextViewText(subId, "");
                    views.setViewVisibility(mapId, View.GONE);
                    views.setViewVisibility(scrimId, View.GONE);
                    views.setViewVisibility(barId, View.GONE);
                    views.setViewVisibility(pinId, View.GONE);
                } else {
                    ScheduleCache.Event cover = events.get(ei);
                    int span = rowSpan[period];
                    boolean isStart = cover.startPeriod == period;
                    String ptext = (merge && span > 1)
                            ? (period + "-" + (period + span - 1))
                            : String.valueOf(period);
                    views.setTextViewText(periodId, ptext + "\n" + PERIOD_START[i]);
                    views.setTextColor(periodId, activeColor);
                    boolean exam = "exam".equals(cover.category);
                    int mapRes = exam ? 0 : mapForLocation(cover.location);
                    views.setInt(cellId, "setBackgroundResource",
                            exam ? R.drawable.widget_slot_exam : R.drawable.widget_slot_course);
                    views.setViewVisibility(barId, View.VISIBLE);
                    views.setInt(barId, "setBackgroundResource",
                            exam ? R.drawable.widget_bar_exam : R.drawable.widget_bar_course);
                    if (mapRes != 0) {
                        views.setImageViewResource(mapId, mapRes);
                        views.setViewVisibility(mapId, View.VISIBLE);
                        views.setViewVisibility(scrimId, View.VISIBLE);
                    } else {
                        views.setViewVisibility(mapId, View.GONE);
                        views.setViewVisibility(scrimId, View.GONE);
                    }
                    if (isStart) {
                        views.setTextViewText(titleId, cover.title);
                        views.setTextViewText(subId, roomText(cover));
                        if (mapRes != 0) views.setViewVisibility(pinId, View.VISIBLE);
                        else views.setViewVisibility(pinId, View.GONE);
                    } else {
                        views.setTextViewText(titleId, "");
                        views.setTextViewText(subId, "");
                        views.setViewVisibility(pinId, View.GONE);
                    }
                }
            }

            if (more > 0) {
                views.setTextViewText(R.id.widgetMore, context.getString(R.string.widget_more, more));
                views.setViewVisibility(R.id.widgetMore, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widgetMore, View.GONE);
            }
            bindClick(context, views);
        } catch (Throwable t) {
            try {
                views.setTextViewText(R.id.widgetEmpty, context.getString(R.string.widget_empty));
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
                views.setViewVisibility(R.id.tGrid, View.GONE);
            } catch (Throwable ignored) {
            }
        }
        return views;
    }

    /** 排下一次本地午夜刷新（次日 00:00:10）。 */
    public static void scheduleNextMidnight(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Calendar next = Calendar.getInstance();
            next.add(Calendar.DAY_OF_YEAR, 1);
            next.set(Calendar.HOUR_OF_DAY, 0);
            next.set(Calendar.MINUTE, 0);
            next.set(Calendar.SECOND, 10);
            next.set(Calendar.MILLISECOND, 0);
            Intent intent = new Intent(context, TodayWidgetProvider.class)
                    .setAction(ACTION_TICK);
            PendingIntent pi = PendingIntent.getBroadcast(
                    context, REQUEST_TICK, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pi);
            }
        } catch (Throwable ignored) {
        }
    }

    public static void cancelMidnight(Context context) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent intent = new Intent(context, TodayWidgetProvider.class)
                    .setAction(ACTION_TICK);
            PendingIntent pi = PendingIntent.getBroadcast(
                    context, REQUEST_TICK, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            am.cancel(pi);
        } catch (Throwable ignored) {
        }
    }
}
