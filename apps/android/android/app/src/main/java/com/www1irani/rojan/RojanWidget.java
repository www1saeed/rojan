package com.www1irani.rojan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.TextUtils;
import android.text.style.StyleSpan;
import android.util.AtomicFile;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Today on the home screen. Shows texts that the app has prepared, and draws itself again at
 * midnight, at prayer times, when an event ends and when the clock or the time zone changes.
 */
public class RojanWidget extends AppWidgetProvider {

    private static final String REFRESH = "com.www1irani.rojan.REFRESH_WIDGET";

    /** Below these heights in dp, a line has no room. */
    private static final int OTHERS_FROM = 90;
    private static final int OCCASIONS_FROM = 110;
    private static final int EVENT_FROM = 140;
    /** With prayer times: first the next one on a line of its own, and all of them on a tall widget. */
    private static final int PRAYER_FROM = 110;
    private static final int PRAYER_LINE = 45;
    private static final int ALL_PRAYERS_FROM = 225;

    /** The app writes on another thread than the one on which the widget is drawn. */
    private static final Object LOCK = new Object();

    static void store(Context context, String content) throws IOException {
        synchronized (LOCK) {
            AtomicFile file = file(context);
            FileOutputStream out = file.startWrite();
            try {
                out.write(content.getBytes(StandardCharsets.UTF_8));
                file.finishWrite(out);
            } catch (IOException error) {
                file.failWrite(out);
                throw error;
            }
        }
        refresh(context);
        MonthWidget.refresh(context);
        TaskWidget.refresh(context);
    }

    /** Null if the app was never opened or the file is damaged. */
    static JSONObject read(Context context) {
        try {
            byte[] stored;
            synchronized (LOCK) {
                stored = file(context).readFully();
            }
            JSONObject content = new JSONObject(new String(stored, StandardCharsets.UTF_8));
            // Fail here rather than later.
            zone(content);
            LocalDate.parse(content.optString("first"));
            return content;
        } catch (IOException | JSONException | DateTimeException error) {
            return null;
        }
    }

    private static AtomicFile file(Context context) {
        return new AtomicFile(new File(context.getFilesDir(), "widget.json"));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        boolean clock =
            REFRESH.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action);
        if (clock) refresh(context);
        else super.onReceive(context, intent);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        refresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        context.getSystemService(AlarmManager.class).cancel(refreshIntent(context));
    }

    private static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, RojanWidget.class));
        if (ids.length == 0) return;

        JSONObject content = read(context);
        long now = System.currentTimeMillis();
        ZoneId zone = zone(content);
        LocalDate today = LocalDate.now(zone);
        JSONObject day = day(content, today);
        JSONObject prayer = nextPrayer(day, day(content, today.plusDays(1)), now);
        JSONObject event = event(content, today, now);

        for (int id : ids) {
            int height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, Integer.MAX_VALUE);
            manager.updateAppWidget(id, views(context, content, day, prayer, event, today, height == 0 ? Integer.MAX_VALUE : height));
        }

        long next = midnightAfter(today, zone);
        if (event != null) next = Math.min(next, event.optLong("until"));
        if (prayer != null) next = Math.min(next, prayer.optLong("at"));
        drawAgain(context, next, refreshIntent(context));
    }

    static long midnightAfter(LocalDate today, ZoneId zone) {
        return today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
    }

    /** Does not wake the device; it is drawn when somebody can see it. */
    static void drawAgain(Context context, long at, PendingIntent intent) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
            alarms.setExact(AlarmManager.RTC, at, intent);
        } else {
            alarms.set(AlarmManager.RTC, at, intent);
        }
    }

    static ZoneId zone(JSONObject content) {
        String name = content == null ? "system" : content.optString("zone", "system");
        return name.equals("system") ? ZoneId.systemDefault() : ZoneId.of(name);
    }

    static JSONObject day(JSONObject content, LocalDate today) {
        if (content == null) return null;
        long index = ChronoUnit.DAYS.between(LocalDate.parse(content.optString("first")), today);
        JSONArray days = content.optJSONArray("days");
        return days == null || index < 0 || index >= days.length() ? null : days.optJSONObject((int) index);
    }

    private static JSONObject nextPrayer(JSONObject today, JSONObject tomorrow, long now) {
        for (JSONObject day : new JSONObject[] { today, tomorrow }) {
            JSONArray prayers = day == null ? null : day.optJSONArray("prayers");
            for (int i = 0; prayers != null && i < prayers.length(); i++) {
                JSONObject prayer = prayers.optJSONObject(i);
                if (prayer != null && prayer.optLong("at") > now) return prayer;
            }
        }
        return null;
    }

    /** All of the day, the next one in bold; or only the next one. */
    private static CharSequence prayerLine(JSONObject day, JSONObject next, boolean all) {
        JSONArray prayers = day.optJSONArray("prayers");
        if (prayers == null || prayers.length() == 0) return "";
        if (!all) return next == null ? "" : next.optString("text");
        SpannableStringBuilder line = new SpannableStringBuilder();
        for (int i = 0; i < prayers.length(); i++) {
            JSONObject prayer = prayers.optJSONObject(i);
            if (prayer == null) continue;
            // The dot stays with the time before it.
            if (line.length() > 0) line.append("\u00a0· ");
            int start = line.length();
            line.append(prayer.optString("text"));
            if (prayer == next) line.setSpan(new StyleSpan(Typeface.BOLD), start, line.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        return line;
    }

    /**
     * What has a time today comes first, then what starts today, then what comes next, and last what
     * has been going on for days. Within these, the app has sorted by the start.
     */
    private static JSONObject event(JSONObject content, LocalDate today, long now) {
        JSONArray events = content == null ? null : content.optJSONArray("events");
        if (events == null || !sameZone(content)) return null;
        JSONObject best = null;
        int bestRank = Integer.MAX_VALUE;
        for (int i = 0; i < events.length(); i++) {
            JSONObject event = events.optJSONObject(i);
            if (event == null || event.optLong("until") <= now) continue;
            int order = event.optString("day").compareTo(today.toString());
            int rank = order < 0 ? 3 : order > 0 ? 2 : event.optString("time").isEmpty() ? 1 : 0;
            if (rank < bestRank) {
                best = event;
                bestRank = rank;
            }
        }
        return best;
    }

    /**
     * The times of events are texts for one zone. After a journey, the app has to be opened first.
     * Compares the rules, because the page and Android know some zones by different names.
     */
    static boolean sameZone(JSONObject content) {
        try {
            return ZoneId.of(content.optString("eventZone")).getRules().equals(zone(content).getRules());
        } catch (DateTimeException error) {
            return false;
        }
    }

    /** The app knows more about events than this file does. */
    private static boolean needsApp(JSONObject content) {
        JSONArray events = content.optJSONArray("events");
        return content.optBoolean("moreEvents") || (events != null && events.length() > 0 && !sameZone(content));
    }

    private static RemoteViews views(
        Context context,
        JSONObject content,
        JSONObject day,
        JSONObject prayer,
        JSONObject event,
        LocalDate today,
        int height
    ) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
        boolean rtl = prepare(context, views, content);

        String weekday = day == null ? context.getString(R.string.app_name) : day.optString("weekday");
        boolean red = day != null && day.optBoolean("red");
        show(views, R.id.widget_weekday, red ? "" : weekday, rtl);
        show(views, R.id.widget_weekday_red, red ? weekday : "", rtl);
        if (day == null) {
            show(views, R.id.widget_date, "", rtl);
            show(views, R.id.widget_others, "", rtl);
            show(views, R.id.widget_prayer, "", rtl);
            show(views, R.id.widget_occasions, content == null ? context.getString(R.string.widget_open) : content.optString("expired"), rtl);
            show(views, R.id.widget_event, "", rtl);
            return views;
        }
        show(views, R.id.widget_date, day.optString("date"), rtl);
        show(views, R.id.widget_others, height < OTHERS_FROM ? "" : day.optString("others"), rtl);
        CharSequence prayers = height < PRAYER_FROM ? "" : prayerLine(day, prayer, height >= ALL_PRAYERS_FROM);
        show(views, R.id.widget_prayer, prayers, rtl);
        int shift = prayers.length() == 0 ? 0 : PRAYER_LINE;
        show(views, R.id.widget_occasions, height < OCCASIONS_FROM + shift ? "" : day.optString("occasions"), rtl);
        String next = event != null ? line(content, event, today) : needsApp(content) ? content.optString("expired") : "";
        show(views, R.id.widget_event, height < EVENT_FROM + shift ? "" : next, rtl);
        return views;
    }

    /** A tap opens the app. Returns whether the language is written from right to left. */
    static boolean prepare(Context context, RemoteViews views, JSONObject content) {
        Intent open = new Intent(context, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        views.setOnClickPendingIntent(R.id.widget, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE));
        boolean rtl = content == null
            ? context.getResources().getConfiguration().getLayoutDirection() == View.LAYOUT_DIRECTION_RTL
            : content.optBoolean("rtl");
        views.setInt(R.id.widget, "setLayoutDirection", rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        return rtl;
    }

    private static String line(JSONObject content, JSONObject event, LocalDate today) {
        int order = LocalDate.parse(event.optString("day")).compareTo(today);
        String time = event.optString("time");
        String title = event.optString("title");
        // It has been going on for days, so the time of its start says nothing.
        if (order < 0) return title;
        String start = order == 0 ? time : event.optString("date") + (time.isEmpty() ? "" : content.optString("separator") + time);
        return start.isEmpty() ? title : start + "  " + title;
    }

    static void show(RemoteViews views, int id, CharSequence text, boolean rtl) {
        // The invisible mark decides the order of words, whatever the text starts with.
        views.setTextViewText(id, TextUtils.concat(rtl ? "\u200f" : "\u200e", text));
        views.setViewVisibility(id, text.length() == 0 ? View.GONE : View.VISIBLE);
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, RojanWidget.class).setAction(REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
