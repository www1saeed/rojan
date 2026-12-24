package com.www1irani.rojan;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import org.json.JSONException;

/** Takes the alerts for prayer times; see apps/web/src/prayer-alerts.ts. */
@CapacitorPlugin(name = "PrayerAlerts")
public class PrayerAlertsPlugin extends Plugin {

    @PluginMethod
    public void plan(PluginCall call) {
        try {
            PrayerAlerts.plan(getContext(), call.getString("plan", ""));
            call.resolve();
        } catch (IOException | JSONException error) {
            call.reject(error.getMessage(), error);
        }
    }
}
