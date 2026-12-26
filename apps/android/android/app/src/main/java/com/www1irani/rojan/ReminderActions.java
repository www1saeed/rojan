package com.www1irani.rojan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The buttons on the reminder of a task. The plugin for notifications would open the app for them;
 * a patch lets it send them here instead, see patches/ and apps/web/src/platform/android-notifier.ts.
 */
public class ReminderActions extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getStringExtra(LocalNotificationManager.ACTION_INTENT_KEY);
        String source = intent.getStringExtra(LocalNotificationManager.NOTIFICATION_OBJ_INTENT_KEY);
        if (action == null || source == null) return;
        if (action.equals("background:later")) {
            TickedTasks.later(context, source);
        } else if (action.equals("background:done")) {
            try {
                JSONObject extra = new JSONObject(source).getJSONObject("extra");
                TickedTasks.add(context, extra.getString("eventId").substring("task:".length()), extra.getString("taskDay"));
                TaskWidget.refresh(context);
                WidgetPlugin.onTicked();
            } catch (JSONException error) {
                Log.e("ReminderActions", "Not the reminder of a task", error);
            }
        }
    }
}
