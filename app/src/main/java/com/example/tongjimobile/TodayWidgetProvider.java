package com.example.tongjimobile;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** 桌面小组件“今日日程”：只读本地缓存，按当天日期渲染，不联网、不跑 WebView。 */
public class TodayWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_TICK = "com.example.tongjimobile.action.WIDGET_TICK";
    private static final int MAX_ROWS = 3;
    private static final int REQUEST_TICK = 1001;
    private static final int REQUEST_OPEN = 1002;
    private static final int[] ROW_IDS = {
            R.id.row0, R.id.row1, R.id.row2, R.id.row3
    };
    private static final int[] TITLE_IDS = {
            R.id.title0, R.id.title1, R.id.title2, R.id.title3
    };
    private static final int[] SUB_IDS = {
            R.id.sub0, R.id.sub1, R.id.sub2, R.id.sub3
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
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
            RemoteViews views = buildViews(context);
            for (int id : ids) manager.updateAppWidget(id, views);
        } catch (Throwable ignored) {
        }
    }

    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        try {
            Calendar now = Calendar.getInstance();
            String dateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime());
            String dateText = new SimpleDateFormat("M月d日 EEEE", Locale.CHINA).format(now.getTime());
            views.setTextViewText(R.id.widgetDate, dateText);

            ScheduleCache.Snapshot snap = ScheduleCache.load(context);
            int week = ScheduleCache.weekOf(snap, now);
            if (week > 0) {
                views.setTextViewText(R.id.widgetWeek, context.getString(R.string.widget_week, week));
                views.setViewVisibility(R.id.widgetWeek, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widgetWeek, View.GONE);
            }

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
                if (i < events.size()) {
                    ScheduleCache.Event ev = events.get(i);
                    views.setViewVisibility(ROW_IDS[i], View.VISIBLE);
                    views.setTextViewText(TITLE_IDS[i], ev.title);
                    String sub = ev.time;
                    if (ev.location != null && !ev.location.isEmpty() && !"—".equals(ev.location)) {
                        sub = sub.isEmpty() ? ev.location : sub + " · " + ev.location;
                    }
                    views.setTextViewText(SUB_IDS[i], sub);
                } else {
                    views.setViewVisibility(ROW_IDS[i], View.GONE);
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
        } catch (Throwable t) {
            try {
                views.setTextViewText(R.id.widgetEmpty, context.getString(R.string.widget_empty));
                views.setViewVisibility(R.id.widgetEmpty, View.VISIBLE);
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
