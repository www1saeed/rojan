package com.www1irani.rojan;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.AtomicFile;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Shows the alerts for prayer times that the app has planned; see apps/web/src/prayer-alerts.ts.
 * Android limits the alarms of an app, so only the next one is set, and each sets the one after it.
 * All of it is kept where it can be read after a restart before the device is unlocked.
 */
public class PrayerAlerts extends BroadcastReceiver {

    private static final String TAG = "PrayerAlerts";
    private static final String CHANNEL = "prayer";
    /** Everything up to this time has been shown or is too late. */
    private static final String HANDLED = "handled";
    /** An alarm that the user has put off, or a test: the same fields as an alert of the plan. */
    private static final String LATER = "later";
    private static final long MINUTE = 60_000;
    /** After that, an alarm would only annoy; a notification says enough. */
    private static final long ALARM_LATE = 10 * MINUTE;

    /** An alarm of this app, a restart, an update of the app, or another time on the clock. */
    @Override
    public void onReceive(Context context, Intent intent) {
        run(context);
    }

    /** Replaces the plan. What was due until now still belongs to the old one. */
    static synchronized void plan(Context context, String plan) throws IOException, JSONException {
        boolean rings = false;
        JSONArray alerts = new JSONObject(plan).getJSONArray("alerts");
        for (int i = 0; i < alerts.length() && !rings; i++) rings = isAlarm(alerts.getJSONObject(i));
        run(context);
        // The user wants no alarms any more, so none that was put off either.
        if (!rings) memory(context).edit().remove(LATER).commit();
        AtomicFile file = file(context);
        FileOutputStream out = file.startWrite();
        try {
            out.write(plan.getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
        } catch (IOException error) {
            file.failWrite(out);
            throw error;
        }
        run(context);
    }

    /** Shows what is due and sets the alarm for what comes next. */
    static synchronized void run(Context context) {
        long now = System.currentTimeMillis();
        SharedPreferences memory = memory(context);
        long handled = memory.getLong(HANDLED, now);
        // The clock was put back. A correction by seconds must not repeat what was just shown.
        if (handled > now + MINUTE) handled = now;
        memory.edit().putLong(HANDLED, Math.max(handled, now)).commit();

        JSONObject plan = read(context);
        JSONArray alerts = plan.optJSONArray("alerts");
        JSONObject next = null;
        JSONObject nextAlarm = null;
        JSONObject ring = null;
        List<JSONObject> due = new ArrayList<>();
        for (int i = 0; alerts != null && i < alerts.length() && nextAlarm == null; i++) {
            JSONObject alert = alerts.optJSONObject(i);
            long at = alert.optLong("at");
            if (at > Math.max(handled, now)) {
                if (next == null) next = alert;
                if (isAlarm(alert)) nextAlarm = alert;
            } else if (at > handled && now <= alert.optLong("until")) {
                if (isAlarm(alert) && now - at <= ALARM_LATE) ring = alert;
                else due.add(alert);
            }
        }
        JSONObject later = parse(memory.getString(LATER, null));
        if (later != null && later.optLong("at") <= now) {
            memory.edit().remove(LATER).commit();
            if (now - later.optLong("at") <= ALARM_LATE) {
                if (ring == null) ring = later;
            } else if (now <= later.optLong("until")) due.add(later);
            later = null;
        }
        // Each alarm has one of its own, in case the one before it gets lost.
        set(context, 0, next);
        set(context, 1, nextAlarm);
        set(context, 2, later);

        // Last, so that no failure here can stop what comes next.
        for (JSONObject alert : due) show(context, plan, alert);
        if (ring != null && !AlarmService.ring(context, plan, ring)) show(context, plan, ring);
    }

    /** Rings again, or for the first time as a test. */
    static synchronized void later(Context context, JSONObject alert, long at) throws JSONException {
        JSONObject later = new JSONObject(alert.toString()).put("at", at).put("until", at + 30 * MINUTE);
        memory(context).edit().putString(LATER, later.toString()).commit();
        run(context);
    }

    private static boolean isAlarm(JSONObject alert) {
        return !"notification".equals(alert.optString("kind"));
    }

    static void show(Context context, JSONObject plan, JSONObject alert) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, plan.optString("channel"), NotificationManager.IMPORTANCE_HIGH));
        manager.notify(
            CHANNEL,
            // The one for the prayer replaces the notice before it.
            alert.optInt("id"),
            new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(alert.optString("title"))
                .setContentText(alert.optString("body"))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(alert.optString("body")))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setWhen(alert.optLong("at"))
                .setShowWhen(true)
                .setAutoCancel(true)
                .setContentIntent(openApp(context))
                .build()
        );
    }

    private static void set(Context context, int slot, JSONObject alert) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        Intent intent = new Intent(context, PrayerAlerts.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, slot, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (alert == null) {
            alarms.cancel(pending);
            return;
        }
        long at = alert.optLong("at");
        boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms();
        // Android never puts off an alarm clock, and shows it in the status bar.
        if (exact && isAlarm(alert)) alarms.setAlarmClock(new AlarmManager.AlarmClockInfo(at, openApp(context)), pending);
        else if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
    }

    static PendingIntent openApp(Context context) {
        // Before the device is unlocked, Android does not find the app by its name.
        Intent intent = new Intent(context, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static JSONObject parse(String text) {
        try {
            return text == null ? null : new JSONObject(text);
        } catch (JSONException error) {
            return null;
        }
    }

    static JSONObject read(Context context) {
        try {
            return new JSONObject(new String(file(context).readFully(), StandardCharsets.UTF_8));
        } catch (IOException | JSONException error) {
            // Nothing is planned yet.
            Log.i(TAG, "No plan");
            return new JSONObject();
        }
    }

    private static AtomicFile file(Context context) {
        return new AtomicFile(new File(context.createDeviceProtectedStorageContext().getFilesDir(), "prayer-alerts.json"));
    }

    static SharedPreferences memory(Context context) {
        return context.createDeviceProtectedStorageContext().getSharedPreferences("prayer-alerts", Context.MODE_PRIVATE);
    }
}
