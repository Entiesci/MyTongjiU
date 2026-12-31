package com.example.tongjimobile;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 日期/时间/时区变化、开机、更新安装后刷新小组件并重排午夜闹钟。 */
public class WidgetTickReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            TodayWidgetProvider.refreshAll(context);
            TodayWidgetProvider.scheduleNextMidnight(context);
        } catch (Throwable ignored) {
        }
    }
}
