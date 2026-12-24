package com.www1irani.rojan;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ContentUris;
import android.content.Intent;
import android.database.ContentObserver;
import android.database.Cursor;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Instances;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.List;
import java.util.stream.Collectors;
import org.json.JSONException;

/**
 * Reads the calendars that other apps keep on the device. Android calculates the occurrences of
 * repeating events; the app that owns a calendar keeps it in step with its server.
 */
@CapacitorPlugin(
    name = "DeviceCalendar",
    permissions = @Permission(alias = DeviceCalendarPlugin.READ, strings = Manifest.permission.READ_CALENDAR)
)
public class DeviceCalendarPlugin extends Plugin {

    static final String READ = "read";
    /** A sync changes many rows one after the other. */
    private static final long QUIET = 500;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable changed = () -> notifyListeners("changed", new JSObject());
    private ContentObserver observer;

    @Override
    public void load() {
        observe();
    }

    @Override
    protected void handleOnDestroy() {
        if (observer != null) getContext().getContentResolver().unregisterContentObserver(observer);
        handler.removeCallbacks(changed);
    }

    /** Returns whether the permission is new. It can also be granted in the settings of Android. */
    private synchronized boolean observe() {
        if (observer != null || getPermissionState(READ) != PermissionState.GRANTED) return false;
        observer = new ContentObserver(handler) {
            @Override
            public void onChange(boolean self) {
                handler.removeCallbacks(changed);
                handler.postDelayed(changed, QUIET);
            }
        };
        getContext().getContentResolver().registerContentObserver(CalendarContract.CONTENT_URI, true, observer);
        return true;
    }

    /** Asks for the permission only if "ask" is set. */
    @PluginMethod
    public void list(PluginCall call) {
        if (getPermissionState(READ) == PermissionState.GRANTED) sendList(call);
        else if (call.getBoolean("ask", false)) requestPermissionForAlias(READ, call, "answered");
        else call.reject("denied");
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        if (getPermissionState(READ) != PermissionState.GRANTED) call.reject("denied");
        else execute(() -> sendList(call));
    }

    private void sendList(PluginCall call) {
        // Events of calendars that were chosen earlier can be read again.
        if (observe()) handler.post(changed);
        String[] columns = { Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME };
        String order = Calendars.ACCOUNT_NAME + ", " + Calendars.IS_PRIMARY + " DESC, " + Calendars.CALENDAR_DISPLAY_NAME;
        JSArray calendars = new JSArray();
        try (Cursor row = getContext().getContentResolver().query(Calendars.CONTENT_URI, columns, null, null, order)) {
            while (row != null && row.moveToNext()) {
                calendars.put(
                    new JSObject().put("id", row.getString(0)).put("name", text(row, 1)).put("account", text(row, 2))
                );
            }
            call.resolve(new JSObject().put("calendars", calendars));
        } catch (RuntimeException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @PluginMethod
    public void events(PluginCall call) {
        if (getPermissionState(READ) != PermissionState.GRANTED) {
            call.reject("denied");
            return;
        }
        observe();
        Uri.Builder uri = Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(uri, call.getLong("from", 0L));
        ContentUris.appendId(uri, call.getLong("to", 0L));
        String[] columns = {
            Instances.EVENT_ID,
            Instances.BEGIN,
            Instances.END,
            Instances.ALL_DAY,
            Instances.TITLE,
            Instances.EVENT_LOCATION,
            Instances.DISPLAY_COLOR
        };
        JSArray events = new JSArray();
        try {
            List<String> calendars = call.getArray("calendars").toList();
            String wanted =
                Instances.CALENDAR_ID +
                " IN (" +
                calendars.stream().map((id) -> "?").collect(Collectors.joining(",")) +
                ") AND " +
                // Both can be empty, and then a comparison is neither true nor false.
                "IFNULL(" + Instances.STATUS + ", -1) != " + Instances.STATUS_CANCELED +
                " AND IFNULL(" + Instances.SELF_ATTENDEE_STATUS + ", -1) != " +
                CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED;
            try (
                Cursor row = getContext()
                    .getContentResolver()
                    .query(uri.build(), columns, wanted, calendars.toArray(new String[0]), null)
            ) {
                while (row != null && row.moveToNext()) {
                    events.put(
                        new JSObject()
                            .put("eventId", row.getString(0))
                            .put("begin", row.getLong(1))
                            .put("end", row.getLong(2))
                            .put("allDay", row.getInt(3) == 1)
                            .put("title", text(row, 4))
                            .put("location", text(row, 5))
                            .put("color", String.format("#%06x", row.getInt(6) & 0xffffff))
                    );
                }
            }
            call.resolve(new JSObject().put("events", events));
        } catch (JSONException | RuntimeException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** Shows the event in the calendar app of the user, where it can be changed. */
    @PluginMethod
    public void open(PluginCall call) {
        Uri event = ContentUris.withAppendedId(
            CalendarContract.Events.CONTENT_URI,
            Long.parseLong(call.getString("eventId", "0"))
        );
        Intent intent = new Intent(Intent.ACTION_VIEW, event)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, call.getLong("begin", 0L))
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, call.getLong("end", 0L));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException error) {
            call.reject("no app", error);
        }
    }

    private static String text(Cursor row, int column) {
        String text = row.getString(column);
        return text == null ? "" : text;
    }
}
