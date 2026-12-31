package com.example.tongjimobile;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/** 今日日程小组件的本地缓存：整学期按天索引的事件，断网也能渲染。 */
public final class ScheduleCache {
    private static final String PREFS = "schedule_cache";
    private static final String KEY = "data";

    private ScheduleCache() {
    }

    public static final class Event {
        public final String title;
        public final String time;
        public final String location;
        public final String category;
        public final int startPeriod;
        public final int endPeriod;

        Event(String title, String time, String location, String category,
              int startPeriod, int endPeriod) {
            this.title = title;
            this.time = time;
            this.location = location;
            this.category = category;
            this.startPeriod = startPeriod;
            this.endPeriod = endPeriod;
        }
    }

    public static final class Snapshot {
        public long updatedAt;
        public String semesterStart;
        public String semesterEnd;
        public int totalWeeks;
        public JSONObject days;
    }

    public static void save(Context context, String json) {
        if (json == null || json.trim().isEmpty()) return;
        try {
            JSONObject obj = new JSONObject(json);
            if (obj.optJSONObject("days") == null) return;
        } catch (Exception e) {
            return;
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY, json).commit();
    }

    public static Snapshot load(Context context) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(KEY, "");
        if (raw == null || raw.isEmpty()) return null;
        try {
            JSONObject obj = new JSONObject(raw);
            JSONObject days = obj.optJSONObject("days");
            if (days == null) return null;
            Snapshot snap = new Snapshot();
            snap.updatedAt = obj.optLong("updatedAt", 0);
            snap.days = days;
            JSONObject sem = obj.optJSONObject("semester");
            if (sem != null) {
                snap.semesterStart = sem.optString("startDate", "");
                snap.semesterEnd = sem.optString("endDate", "");
                snap.totalWeeks = sem.optInt("totalWeeks", 0);
            }
            return snap;
        } catch (Exception e) {
            return null;
        }
    }

    public static List<Event> eventsFor(Snapshot snap, String dateKey) {
        List<Event> list = new ArrayList<>();
        if (snap == null || snap.days == null || dateKey == null) return list;
        JSONArray arr = snap.days.optJSONArray(dateKey);
        if (arr == null) return list;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o == null) continue;
            String title = o.optString("t", "").trim();
            if (title.isEmpty()) continue;
            int ps = o.optInt("ps", 0);
            int pe = o.optInt("pe", ps);
            list.add(new Event(
                    title,
                    o.optString("tm", "").trim(),
                    o.optString("l", "").trim(),
                    o.optString("c", "").trim(),
                    ps,
                    pe
            ));
        }
        return list;
    }

    /** 根据学期开始日期计算第几周；无法计算时返回 0。 */
    public static int weekOf(Snapshot snap, Calendar today) {
        if (snap == null || snap.semesterStart == null || snap.semesterStart.length() < 10) return 0;
        try {
            int y = Integer.parseInt(snap.semesterStart.substring(0, 4));
            int m = Integer.parseInt(snap.semesterStart.substring(5, 7));
            int d = Integer.parseInt(snap.semesterStart.substring(8, 10));
            Calendar start = Calendar.getInstance();
            start.set(y, m - 1, d, 0, 0, 0);
            start.set(Calendar.MILLISECOND, 0);
            Calendar day = (Calendar) today.clone();
            day.set(Calendar.HOUR_OF_DAY, 0);
            day.set(Calendar.MINUTE, 0);
            day.set(Calendar.SECOND, 0);
            day.set(Calendar.MILLISECOND, 0);
            long diff = day.getTimeInMillis() - start.getTimeInMillis();
            int week = (int) Math.floor(diff / (7L * 24 * 60 * 60 * 1000)) + 1;
            if (week < 1) return 0;
            if (snap.totalWeeks > 0 && week > snap.totalWeeks + 2) return 0;
            return week;
        } catch (Exception e) {
            return 0;
        }
    }
}
