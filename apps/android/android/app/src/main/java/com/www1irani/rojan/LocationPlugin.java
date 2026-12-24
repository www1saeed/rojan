package com.www1irani.rojan;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.CancellationSignal;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * The approximate location. The page cannot ask for it by itself, because the web view wants the
 * exact one before Android 12.
 */
@CapacitorPlugin(
    name = "Location",
    permissions = @Permission(alias = LocationPlugin.COARSE, strings = Manifest.permission.ACCESS_COARSE_LOCATION)
)
public class LocationPlugin extends Plugin {

    static final String COARSE = "coarse";

    @PluginMethod
    public void locate(PluginCall call) {
        if (getPermissionState(COARSE) == PermissionState.GRANTED) find(call);
        else requestPermissionForAlias(COARSE, call, "answered");
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        if (getPermissionState(COARSE) == PermissionState.GRANTED) find(call);
        else call.reject("denied");
    }

    @SuppressLint("MissingPermission")
    private void find(PluginCall call) {
        LocationManager manager = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        String provider = provider(manager);
        if (provider == null) {
            call.reject("off");
            return;
        }
        // Without an answer, Android gives up after 30 seconds and calls back with null.
        LocationManagerCompat.getCurrentLocation(
            manager,
            provider,
            (CancellationSignal) null,
            ContextCompat.getMainExecutor(getContext()),
            (location) -> {
                Location found = location != null ? location : manager.getLastKnownLocation(provider);
                if (found == null) call.reject("unknown");
                else call.resolve(new JSObject().put("latitude", found.getLatitude()).put("longitude", found.getLongitude()));
            }
        );
    }

    /** Before Android 12, only the network gives an approximate location. */
    private static String provider(LocationManager manager) {
        boolean modern = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        String[] providers = modern
            ? new String[] { LocationManager.FUSED_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER }
            : new String[] { LocationManager.NETWORK_PROVIDER };
        for (String provider : providers) {
            if (manager.getAllProviders().contains(provider) && manager.isProviderEnabled(provider)) return provider;
        }
        return null;
    }
}
