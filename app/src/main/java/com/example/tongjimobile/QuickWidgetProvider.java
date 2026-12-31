package com.example.tongjimobile;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** 快捷入口小组件：空间预约 / 日程 / 消息中心 三个并列入口。 */
public class QuickWidgetProvider extends AppWidgetProvider {
    private static final int REQUEST_SPACE = 2001;
    private static final int REQUEST_SCHED = 2002;
    private static final int REQUEST_MSG = 2003;
    private static final String SPACE_URL = "https://space.tongji.edu.cn";
    private static final String MSG_URL = "https://1.tongji.edu.cn/MessageCenterNew";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        refreshAll(context);
    }

    public static void refreshAll(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName name = new ComponentName(context, QuickWidgetProvider.class);
            int[] ids = manager.getAppWidgetIds(name);
            if (ids == null || ids.length == 0) return;
            RemoteViews views = buildViews(context);
            for (int id : ids) manager.updateAppWidget(id, views);
        } catch (Throwable ignored) {
        }
    }

    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quick);
        try {
            views.setOnClickPendingIntent(R.id.quickSpace,
                    openUrl(context, SPACE_URL, REQUEST_SPACE));
            views.setOnClickPendingIntent(R.id.quickSched,
                    openTab(context, "sched", REQUEST_SCHED));
            views.setOnClickPendingIntent(R.id.quickMsg,
                    openUrl(context, MSG_URL, REQUEST_MSG));
        } catch (Throwable ignored) {
        }
        return views;
    }

    private static PendingIntent openUrl(Context context, String url, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("open_url", url);
        return buildIntent(context, intent, requestCode);
    }

    private static PendingIntent openTab(Context context, String tab, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.putExtra("open_tab", tab);
        return buildIntent(context, intent, requestCode);
    }

    private static PendingIntent buildIntent(Context context, Intent intent, int requestCode) {
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(
                context, requestCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }
}
