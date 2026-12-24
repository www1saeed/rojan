package com.www1irani.rojan;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import org.json.JSONException;
import org.json.JSONObject;

/** Takes the alerts for prayer times; see apps/web/src/prayer-alerts.ts. */
@CapacitorPlugin(name = "PrayerAlerts")
public class PrayerAlertsPlugin extends Plugin {

    private static final long TEST_IN = 10_000;

    @PluginMethod
    public void plan(PluginCall call) {
        try {
            PrayerAlerts.plan(getContext(), call.getString("plan", ""));
            call.resolve();
        } catch (IOException | JSONException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** The name of the azan file, if there is one, and whether an alarm may take the whole screen. */
    @PluginMethod
    public void state(PluginCall call) {
        JSObject state = new JSObject().put("fullScreen", mayFillScreen());
        String azan = AzanFile.name(getContext());
        if (azan != null) state.put("azan", azan);
        call.resolve(state);
    }

    private boolean mayFillScreen() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true;
        return getContext().getSystemService(NotificationManager.class).canUseFullScreenIntent();
    }

    /** Opens the settings of Android; only the user can allow it. */
    @PluginMethod
    public void allowFullScreen(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                Uri app = Uri.parse("package:" + getContext().getPackageName());
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, app));
            }
            call.resolve();
        } catch (ActivityNotFoundException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** Rings soon, on the same way as a real alarm. */
    @PluginMethod
    public void test(PluginCall call) {
        try {
            JSONObject alert = new JSONObject()
                .put("id", 1)
                .put("kind", call.getString("kind"))
                .put("title", call.getString("title"))
                .put("body", call.getString("body"));
            PrayerAlerts.later(getContext(), alert, System.currentTimeMillis() + TEST_IN);
            call.resolve();
        } catch (JSONException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @PluginMethod
    public void chooseAzan(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*");
        try {
            startActivityForResult(call, intent, "chosen");
        } catch (ActivityNotFoundException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri == null) {
            call.resolve();
            return;
        }
        // The file can come from a slow cloud.
        new Thread(() -> {
            try {
                AzanFile.copy(getContext(), uri);
                call.resolve();
            } catch (IOException | RuntimeException error) {
                call.reject(error.getMessage(), new Exception(error));
            }
        }).start();
    }

    @PluginMethod
    public void removeAzan(PluginCall call) {
        AzanFile.remove(getContext());
        call.resolve();
    }
}
