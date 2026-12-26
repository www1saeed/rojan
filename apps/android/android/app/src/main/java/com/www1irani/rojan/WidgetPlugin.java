package com.www1irani.rojan;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;

/** Takes the texts for the widget; see apps/web/src/widget.ts. */
@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        try {
            RojanWidget.store(getContext(), call.getString("content"));
            call.resolve();
        } catch (IOException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** The home screen asks the user where to put it. */
    @PluginMethod
    public void add(PluginCall call) {
        Class<?> widget = "month".equals(call.getString("kind")) ? MonthWidget.class : RojanWidget.class;
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        if (manager.isRequestPinAppWidgetSupported()) {
            manager.requestPinAppWidget(new ComponentName(getContext(), widget), null, null);
        }
        call.resolve();
    }
}
