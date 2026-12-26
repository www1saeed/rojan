package com.www1irani.rojan;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.capacitorjs.plugins.localnotifications.LocalNotificationSchedule;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher;
import com.getcapacitor.CapConfig;
import com.getcapacitor.JSObject;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Remembers what the user has ticked off in the widget or in a notification. Only the app knows what
 * that means, for example for a task that repeats; it takes over the list when it is opened, see
 * apps/web/src/tasks/ticked.ts.
 */
final class TickedTasks {

    private static final String TAG = "TickedTasks";
    private static final String LIST = "list";
    private static final long HOUR = 60 * 60 * 1000L;

    private TickedTasks() {}

    /** Each has the ID of the task, the day it was due on, the moment, and the reminders that were taken away. */
    static synchronized JSONArray list(Context context) {
        try {
            return new JSONArray(memory(context).getString(LIST, "[]"));
        } catch (JSONException damaged) {
            return new JSONArray();
        }
    }

    static synchronized void add(Context context, String id, String day) {
        JSONArray list = list(context);
        if (find(list, id, day) >= 0) return;
        try {
            JSONArray reminders = takeReminders(context, id, day);
            list.put(new JSONObject().put("id", id).put("day", day).put("at", System.currentTimeMillis()).put("reminders", reminders));
            store(context, list);
        } catch (JSONException impossible) {
            Log.e(TAG, "Not stored", impossible);
        }
    }

    /** Ticks off, or opens again what the app has not taken over yet. */
    static synchronized void toggle(Context context, String id, String day) {
        JSONArray list = list(context);
        int index = find(list, id, day);
        if (index < 0) {
            add(context, id, day);
            return;
        }
        JSONArray reminders = list.optJSONObject(index).optJSONArray("reminders");
        list.remove(index);
        store(context, list);
        for (int i = 0; reminders != null && i < reminders.length(); i++) schedule(context, reminders.optString(i), 0);
    }

    /** The app has stored these. */
    static synchronized void forget(Context context, JSONArray stored) {
        JSONArray list = list(context);
        for (int i = 0; i < stored.length(); i++) {
            JSONObject item = stored.optJSONObject(i);
            int index = item == null ? -1 : find(list, item.optString("id"), item.optString("day"));
            if (index >= 0) list.remove(index);
        }
        store(context, list);
    }

    /** Shows a reminder again in an hour. */
    static synchronized void later(Context context, String source) {
        schedule(context, source, System.currentTimeMillis() + HOUR);
    }

    private static int find(JSONArray list, String id, String day) {
        for (int i = 0; i < list.length(); i++) {
            JSONObject item = list.optJSONObject(i);
            if (item != null && id.equals(item.optString("id")) && day.equals(item.optString("day"))) return i;
        }
        return -1;
    }

    /** Whoever has done it needs no reminder, shown or still to come. Returns the ones to come. */
    private static JSONArray takeReminders(Context context, String id, String day) {
        NotificationStorage storage = new NotificationStorage(context);
        JSONArray coming = new JSONArray();
        for (String key : storage.getSavedNotificationIds()) {
            JSObject source = storage.getSavedNotificationAsJSObject(key);
            JSONObject extra = source == null ? null : source.optJSONObject("extra");
            if (extra == null || !("task:" + id).equals(extra.optString("eventId"))) continue;
            if (extra.optString("taskDay").compareTo(day) > 0) continue;
            if (extra.optLong("later", extra.optLong("at")) > System.currentTimeMillis()) coming.put(source.toString());
            remove(context, Integer.parseInt(key));
            storage.deleteNotification(key);
        }
        return coming;
    }

    /** The alarm as the plugin has set it, and what is visible. */
    private static void remove(Context context, int id) {
        int flags = PendingIntent.FLAG_NO_CREATE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags |= PendingIntent.FLAG_MUTABLE;
        PendingIntent alarm = PendingIntent.getBroadcast(context, id, new Intent(context, TimedNotificationPublisher.class), flags);
        if (alarm != null) {
            context.getSystemService(AlarmManager.class).cancel(alarm);
            alarm.cancel();
        }
        context.getSystemService(NotificationManager.class).cancel(id);
    }

    /** Hands a reminder to the plugin again, for another time if there is one. */
    private static void schedule(Context context, String source, long at) {
        try {
            JSObject reminder = new JSObject(source);
            if (at > 0) {
                SimpleDateFormat format = new SimpleDateFormat(LocalNotificationSchedule.JS_DATE_FORMAT, Locale.ROOT);
                format.setTimeZone(TimeZone.getTimeZone("UTC"));
                reminder.getJSONObject("schedule").put("at", format.format(new Date(at)));
                reminder.getJSONObject("extra").put("later", at);
            }
            List<LocalNotification> list = Collections.singletonList(LocalNotification.Companion.buildNotificationFromJSObject(reminder));
            NotificationStorage storage = new NotificationStorage(context);
            LocalNotificationManager manager = new LocalNotificationManager(storage, null, context, CapConfig.loadDefault(context));
            if (manager.schedule(null, list) != null) storage.appendNotifications(list);
        } catch (JSONException | ParseException error) {
            Log.e(TAG, "Not a reminder", error);
        }
    }

    private static void store(Context context, JSONArray list) {
        // The process may end right after a broadcast.
        memory(context).edit().putString(LIST, list.toString()).commit();
    }

    private static SharedPreferences memory(Context context) {
        return context.getSharedPreferences("ticked-tasks", Context.MODE_PRIVATE);
    }
}
