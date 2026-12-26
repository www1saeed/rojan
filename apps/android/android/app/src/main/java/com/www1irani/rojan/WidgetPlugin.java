package com.www1irani.rojan;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.lang.ref.WeakReference;

/** Takes the texts for the widget; see apps/web/src/widget.ts. */
@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    /** The one of the running app, if it runs. */
    private static WeakReference<WidgetPlugin> running = new WeakReference<>(null);

    @Override
    public void load() {
        running = new WeakReference<>(this);
    }

    static void onTicked() {
        WidgetPlugin plugin = running.get();
        if (plugin != null) plugin.notifyListeners("ticked", new JSObject());
    }

    /** What was ticked off without the app; see {@link TickedTasks}. */
    @PluginMethod
    public void ticked(PluginCall call) {
        call.resolve(new JSObject().put("ticked", TickedTasks.list(getContext())));
    }

    @PluginMethod
    public void forgetTicked(PluginCall call) {
        TickedTasks.forget(getContext(), call.getArray("ticked"));
        TaskWidget.refresh(getContext());
        call.resolve();
    }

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
        String kind = call.getString("kind");
        Class<?> widget = "month".equals(kind) ? MonthWidget.class : "tasks".equals(kind) ? TaskWidget.class : RojanWidget.class;
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        if (manager.isRequestPinAppWidgetSupported()) {
            manager.requestPinAppWidget(new ComponentName(getContext(), widget), null, null);
        }
        call.resolve();
    }
}
