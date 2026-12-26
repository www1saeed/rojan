package com.www1irani.rojan;

import android.content.res.Configuration;
import android.graphics.Color;
import android.util.TypedValue;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Gives the bars of Android above and below the page the color of the page, and icons that can be seen on it. */
@CapacitorPlugin(name = "Bars")
public class BarsPlugin extends Plugin {

    /** For light and dark screens, or null for the color of the app. */
    private int[] colors;

    @PluginMethod
    public void color(PluginCall call) {
        String light = call.getString("light");
        String dark = call.getString("dark");
        int[] wanted;
        try {
            wanted = light == null || dark == null ? null : new int[] { Color.parseColor(light), Color.parseColor(dark) };
        } catch (IllegalArgumentException error) {
            call.reject(error.getMessage(), error);
            return;
        }
        getActivity().runOnUiThread(() -> {
            colors = wanted;
            paint();
            call.resolve();
        });
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        // Capacitor sets its own colors now, in any order.
        if (colors != null) getActivity().getWindow().getDecorView().post(this::paint);
    }

    private void paint() {
        Window window = getActivity().getWindow();
        View view = window.getDecorView();
        int color = colors == null ? background() : colors[isNight() ? 1 : 0];
        view.setBackgroundColor(color);
        boolean light = ColorUtils.calculateLuminance(color) > 0.5;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, view);
        bars.setAppearanceLightStatusBars(light);
        bars.setAppearanceLightNavigationBars(light);
    }

    private boolean isNight() {
        int mode = getActivity().getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private int background() {
        TypedValue value = new TypedValue();
        getActivity().getTheme().resolveAttribute(android.R.attr.windowBackground, value, true);
        return value.data;
    }
}
