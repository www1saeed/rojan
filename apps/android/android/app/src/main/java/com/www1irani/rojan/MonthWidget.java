package com.www1irani.rojan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.UnderlineSpan;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/** The month on the home screen, from the same file as {@link RojanWidget}. */
public class MonthWidget extends AppWidgetProvider {

    private static final String REFRESH = "com.www1irani.rojan.REFRESH_MONTH";

    /** In dp: what the title, the weekdays and the edges take, and a week with a second line. */
    private static final int AROUND = 74;
    private static final int TALL_WEEK = 34;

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

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MonthWidget.class));
        if (ids.length == 0) return;
        JSONObject content = RojanWidget.read(context);
        ZoneId zone = RojanWidget.zone(content);
        LocalDate today = LocalDate.now(zone);
        JSONObject month = month(content, today);
        for (int id : ids) {
            int height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            manager.updateAppWidget(id, views(context, content, month, today, height == 0 ? Integer.MAX_VALUE : height));
        }
        RojanWidget.drawAgain(context, RojanWidget.midnightAfter(today, zone), refreshIntent(context));
    }

    private static JSONObject month(JSONObject content, LocalDate today) {
        JSONArray months = content == null ? null : content.optJSONArray("months");
        for (int i = 0; months != null && i < months.length(); i++) {
            JSONObject month = months.optJSONObject(i);
            long index = index(month, today);
            if (index >= 0 && index < month.optJSONArray("numbers").length()) return month;
        }
        return null;
    }

    private static long index(JSONObject month, LocalDate day) {
        return ChronoUnit.DAYS.between(LocalDate.parse(month.optString("first")), day);
    }

    private static RemoteViews views(Context context, JSONObject content, JSONObject month, LocalDate today, int height) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.month);
        boolean rtl = RojanWidget.prepare(context, views, content);
        views.removeAllViews(R.id.month_weeks);
        if (month == null) {
            // Never opened, or not for more than a year.
            String text = content == null ? context.getString(R.string.widget_open) : content.optString("expired");
            RojanWidget.show(views, R.id.month_title, context.getString(R.string.app_name), rtl);
            RojanWidget.show(views, R.id.month_others, text, rtl);
            return views;
        }
        RojanWidget.show(views, R.id.month_title, month.optString("title"), rtl);
        RojanWidget.show(views, R.id.month_others, month.optString("others"), rtl);

        RemoteViews names = week(context);
        JSONArray weekdays = content.optJSONArray("weekdays");
        for (int i = 0; i < 7; i++) {
            RemoteViews name = new RemoteViews(context.getPackageName(), R.layout.month_weekday);
            name.setTextViewText(R.id.month_number, weekdays.optString(i));
            names.addView(R.id.month_week, name);
        }
        views.removeAllViews(R.id.month_weekdays);
        views.addView(R.id.month_weekdays, names);

        JSONArray numbers = month.optJSONArray("numbers");
        JSONArray others = month.optJSONArray("small");
        JSONArray red = month.optJSONArray("red");
        JSONArray dots = RojanWidget.sameZone(content) ? month.optJSONArray("dots") : new JSONArray();
        int offset = month.optInt("offset");
        long now = index(month, today);
        int weeks = (offset + numbers.length() + 6) / 7;
        boolean tall = (height - AROUND) / weeks >= TALL_WEEK;
        for (int week = 0; week < weeks; week++) {
            RemoteViews row = week(context);
            for (int column = 0; column < 7; column++) {
                int i = week * 7 + column - offset;
                boolean empty = i < 0 || i >= numbers.length();
                boolean holiday = !empty && has(red, i);
                int layout = i == now
                    ? (holiday ? R.layout.month_today_red : R.layout.month_today)
                    : (holiday ? R.layout.month_day_red : R.layout.month_day);
                RemoteViews day = new RemoteViews(context.getPackageName(), layout);
                boolean dot = !empty && has(dots, i);
                SpannableString number = new SpannableString(empty ? "" : numbers.optString(i));
                // Without room for the dot.
                if (dot && !tall) number.setSpan(new UnderlineSpan(), 0, number.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                day.setTextViewText(R.id.month_number, number);
                day.setTextViewText(R.id.month_small, empty || others == null ? "" : others.optString(i));
                day.setViewVisibility(R.id.month_line, tall ? View.VISIBLE : View.GONE);
                day.setViewVisibility(R.id.month_dot, dot ? View.VISIBLE : View.GONE);
                row.addView(R.id.month_week, day);
            }
            views.addView(R.id.month_weeks, row);
        }
        return views;
    }

    private static RemoteViews week(Context context) {
        RemoteViews week = new RemoteViews(context.getPackageName(), R.layout.month_week);
        week.removeAllViews(R.id.month_week);
        return week;
    }

    private static boolean has(JSONArray list, int value) {
        for (int i = 0; list != null && i < list.length(); i++) if (list.optInt(i) == value) return true;
        return false;
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, MonthWidget.class).setAction(REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
