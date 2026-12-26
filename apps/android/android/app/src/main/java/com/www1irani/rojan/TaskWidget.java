package com.www1irani.rojan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;
import android.widget.RemoteViews;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * What is due today or late, from the same file as {@link RojanWidget}. A tap on the box ticks a task
 * off without opening the app; until the app takes that over, another tap opens it again.
 */
public class TaskWidget extends AppWidgetProvider {

    private static final String REFRESH = "com.www1irani.rojan.REFRESH_TASKS";
    private static final String TICK = "com.www1irani.rojan.TICK";

    /** In dp: the title and the edges, the last line, and one task. */
    private static final int AROUND = 46;
    private static final int MORE = 20;
    private static final int ROW = 40;
    /** The home screen refuses a widget that is too large. */
    private static final int MOST_ROWS = 20;

    private static final class Row {

        String id;
        String title;
        /** Its day in the zone of the task, and the one on which it is due here. */
        String day;
        String on;
        String date;
        String time;
        boolean done;

        Row(JSONObject item, JSONObject day, boolean done) {
            id = item.optString("id");
            title = item.optString("title");
            this.day = day.optString("day");
            on = day.optString("on");
            date = day.optString("date");
            time = day.optString("time");
            this.done = done;
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        Uri task = intent.getData();
        if (TICK.equals(action) && task != null) {
            TickedTasks.toggle(context, task.getQueryParameter("id"), task.getQueryParameter("day"));
            refresh(context);
            WidgetPlugin.onTicked();
            return;
        }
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

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, TaskWidget.class));
        if (ids.length == 0) return;
        JSONObject content = RojanWidget.read(context);
        ZoneId zone = RojanWidget.zone(content);
        LocalDate today = LocalDate.now(zone);
        List<Row> rows = rows(content, TickedTasks.list(context), today, zone);
        for (int id : ids) {
            int height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            manager.updateAppWidget(id, views(context, content, rows, today, height));
        }
        RojanWidget.drawAgain(context, RojanWidget.midnightAfter(today, zone), refreshIntent(context));
    }

    private static List<Row> rows(JSONObject content, JSONArray ticked, LocalDate today, ZoneId zone) {
        List<Row> rows = new ArrayList<>();
        JSONObject tasks = content == null ? null : content.optJSONObject("tasks");
        JSONArray items = tasks == null ? null : tasks.optJSONArray("items");
        for (int i = 0; items != null && i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            JSONArray days = item.optJSONArray("days");
            // Up to this day it is done, and from this one on it can be due again, as in the app.
            String doneUntil = "";
            String from = "";
            for (int j = 0; j < ticked.length(); j++) {
                JSONObject tick = ticked.optJSONObject(j);
                if (tick == null || !item.optString("id").equals(tick.optString("id"))) continue;
                String day = tick.optString("day");
                LocalDate when = Instant.ofEpochMilli(tick.optLong("at")).atZone(zone).toLocalDate();
                if (day.compareTo(doneUntil) > 0) {
                    doneUntil = day;
                    from = when.toString();
                }
                for (int k = 0; when.equals(today) && k < days.length(); k++) {
                    JSONObject one = days.optJSONObject(k);
                    if (day.equals(one.optString("day"))) rows.add(new Row(item, one, true));
                }
            }
            for (int k = 0; k < days.length(); k++) {
                JSONObject one = days.optJSONObject(k);
                if (!doneUntil.isEmpty() && (one.optString("day").compareTo(doneUntil) <= 0 || one.optString("on").compareTo(from) < 0)) continue;
                if (one.optString("on").compareTo(today.toString()) <= 0) rows.add(new Row(item, one, false));
                break;
            }
        }
        rows.sort((a, b) -> (a.on + a.time).compareTo(b.on + b.time));
        return rows;
    }

    private static RemoteViews views(Context context, JSONObject content, List<Row> rows, LocalDate today, int height) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.tasks);
        boolean rtl = RojanWidget.prepare(context, views, content);
        views.removeAllViews(R.id.tasks_rows);
        JSONObject tasks = content == null ? null : content.optJSONObject("tasks");
        JSONObject day = RojanWidget.day(content, today);
        if (tasks == null || day == null) {
            // Never opened, not since the update, or not for more than a year.
            String text = content == null || tasks == null ? context.getString(R.string.tasks_open) : content.optString("expired");
            RojanWidget.show(views, R.id.tasks_title, context.getString(R.string.app_name), rtl);
            RojanWidget.show(views, R.id.tasks_date, "", rtl);
            RojanWidget.show(views, R.id.tasks_note, text, rtl);
            return views;
        }
        RojanWidget.show(views, R.id.tasks_title, tasks.optString("title"), rtl);
        RojanWidget.show(views, R.id.tasks_date, day.optString("date"), rtl);
        int room = height == 0 ? MOST_ROWS : Math.max(1, Math.min(MOST_ROWS, (height - AROUND) / ROW));
        boolean more = rows.size() > room;
        if (more && height > 0) room = Math.max(1, Math.min(MOST_ROWS, (height - AROUND - MORE) / ROW));
        RojanWidget.show(views, R.id.tasks_note, rows.isEmpty() ? tasks.optString("empty") : more ? tasks.optString("more") : "", rtl);
        // After a journey, the texts of the times belong to another zone.
        boolean times = RojanWidget.sameZone(content);
        for (Row row : rows.subList(0, Math.min(room, rows.size()))) {
            RemoteViews line = new RemoteViews(context.getPackageName(), row.done ? R.layout.task_done : R.layout.task_open);
            SpannableString title = new SpannableString(row.title);
            if (row.done) title.setSpan(new StrikethroughSpan(), 0, title.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            RojanWidget.show(line, R.id.task_title, title, rtl);
            boolean late = row.on.compareTo(today.toString()) < 0;
            RojanWidget.show(line, R.id.task_when, late || !times ? "" : row.time, rtl);
            RojanWidget.show(line, R.id.task_late, late ? row.date : "", rtl);
            line.setContentDescription(R.id.task_box, tasks.optString(row.done ? "untick" : "tick") + ": " + row.title);
            line.setOnClickPendingIntent(R.id.task_box, tick(context, row));
            views.addView(R.id.tasks_rows, line);
        }
        return views;
    }

    private static PendingIntent tick(Context context, Row row) {
        // The address tells the intents of the rows apart.
        Uri task = new Uri.Builder().scheme("rojan").authority("task").appendQueryParameter("id", row.id).appendQueryParameter("day", row.day).build();
        Intent intent = new Intent(context, TaskWidget.class).setAction(TICK).setData(task);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, TaskWidget.class).setAction(REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
