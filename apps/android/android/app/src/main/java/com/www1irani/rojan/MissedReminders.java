package com.www1irani.rojan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.getcapacitor.CapConfig;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONObject;

/**
 * Shows reminders after the start of the device that were due while it was off. The plugin for
 * notifications leaves them out. It keeps a record until the user taps or dismisses a notification;
 * so one that was shown before, but not handled, appears once more as well.
 */
public class MissedReminders extends BroadcastReceiver {

    /** As in the app; older ones help nobody. */
    private static final long WEEK = 7 * 24 * 60 * 60 * 1000L;
    private static final String REPEATED = "repeated";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        NotificationStorage storage = new NotificationStorage(context);
        LocalNotificationManager manager = new LocalNotificationManager(storage, null, context, CapConfig.loadDefault(context));
        // Without the permission, the app shows them when it is opened.
        if (!manager.areNotificationsEnabled()) return;

        long now = System.currentTimeMillis();
        // Of a series, only the last one.
        Map<String, LocalNotification> newest = new HashMap<>();
        Set<String> past = new HashSet<>();
        for (String id : storage.getSavedNotificationIds()) {
            LocalNotification notification = storage.getSavedNotification(id);
            if (notification == null || notification.getCancelled()) continue;
            long at = at(notification);
            if (at > now || at < now - WEEK) continue;
            String key = key(notification);
            past.add(key);
            newest.merge(event(notification), notification, (a, b) -> at(a) > at(b) ? a : b);
        }

        SharedPreferences memory = context.getSharedPreferences("missed-reminders", Context.MODE_PRIVATE);
        Set<String> repeated = memory.getStringSet(REPEATED, new HashSet<>());
        List<LocalNotification> show = new ArrayList<>();
        for (LocalNotification notification : newest.values()) {
            if (repeated.contains(key(notification))) continue;
            // Without a schedule, it appears at once.
            notification.setSchedule(null);
            show.add(notification);
        }
        if (!show.isEmpty()) manager.schedule(null, show);
        memory.edit().putStringSet(REPEATED, past).apply();
    }

    private static long at(LocalNotification notification) {
        JSONObject extra = extra(notification);
        return extra.optLong("later", extra.optLong("at"));
    }

    /** One that was put off is a new one. */
    private static String key(LocalNotification notification) {
        long later = extra(notification).optLong("later");
        return notification.getId() + (later == 0 ? "" : "@" + later);
    }

    private static String event(LocalNotification notification) {
        return extra(notification).optString("eventId");
    }

    private static JSONObject extra(LocalNotification notification) {
        return notification.getExtra() instanceof JSONObject ? (JSONObject) notification.getExtra() : new JSONObject();
    }
}
