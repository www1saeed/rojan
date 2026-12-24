package com.www1irani.rojan;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ContentProviderOperation;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Intent;
import android.content.OperationApplicationException;
import android.database.ContentObserver;
import android.database.Cursor;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.RemoteException;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The calendars that other apps keep on the device. Android calculates the occurrences of repeating
 * events; the app that owns a calendar keeps it in step with its server. Rojan changes only its own
 * copies there, and only when the user asks for it.
 */
@CapacitorPlugin(
    name = "DeviceCalendar",
    permissions = {
        @Permission(alias = DeviceCalendarPlugin.READ, strings = Manifest.permission.READ_CALENDAR),
        @Permission(alias = DeviceCalendarPlugin.WRITE, strings = Manifest.permission.WRITE_CALENDAR)
    }
)
public class DeviceCalendarPlugin extends Plugin {

    static final String READ = "read";
    static final String WRITE = "write";
    /** Marks copies of events of Rojan; the ID of the event follows. */
    private static final String LINK = "rojan:";
    /** Android passes one batch on as a whole, up to a megabyte. */
    private static final int BATCH = 50;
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

    private synchronized void observe() {
        if (observer != null || getPermissionState(READ) != PermissionState.GRANTED) return;
        observer = new ContentObserver(handler) {
            @Override
            public void onChange(boolean self) {
                handler.removeCallbacks(changed);
                handler.postDelayed(changed, QUIET);
            }
        };
        getContext().getContentResolver().registerContentObserver(CalendarContract.CONTENT_URI, true, observer);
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
        if (getPermissionState(READ) != PermissionState.GRANTED) {
            call.reject("denied");
            return;
        }
        observe();
        execute(() -> sendList(call));
    }

    private void sendList(PluginCall call) {
        String[] columns = { Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME, Calendars.CALENDAR_ACCESS_LEVEL };
        String order = Calendars.ACCOUNT_NAME + ", " + Calendars.IS_PRIMARY + " DESC, " + Calendars.CALENDAR_DISPLAY_NAME;
        JSArray calendars = new JSArray();
        try (Cursor row = getContext().getContentResolver().query(Calendars.CONTENT_URI, columns, null, null, order)) {
            while (row != null && row.moveToNext()) {
                calendars.put(
                    new JSObject()
                        .put("id", row.getString(0))
                        .put("name", text(row, 1))
                        .put("account", text(row, 2))
                        .put("writable", row.getInt(3) >= Calendars.CAL_ACCESS_CONTRIBUTOR)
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
            Instances.DISPLAY_COLOR,
            Instances.CUSTOM_APP_PACKAGE,
            Instances.CUSTOM_APP_URI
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
                            .put("link", link(text(row, 7), text(row, 8)))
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

    /** The copies are marked in the calendar itself, so there is no list that could be outdated. */
    @PluginMethod
    public void copies(PluginCall call) {
        if (getPermissionState(READ) != PermissionState.GRANTED) {
            call.reject("denied");
            return;
        }
        String[] columns = { Events.CUSTOM_APP_URI, Events.CALENDAR_ID, Events.CALENDAR_DISPLAY_NAME };
        String wanted = Events.CUSTOM_APP_PACKAGE + " = ? AND " + Events.DELETED + " = 0";
        String[] values = { getContext().getPackageName() };
        Map<String, JSObject> copies = new HashMap<>();
        try (Cursor row = getContext().getContentResolver().query(Events.CONTENT_URI, columns, wanted, values, null)) {
            while (row != null && row.moveToNext()) {
                String link = link(values[0], text(row, 0));
                copies.put(
                    link,
                    new JSObject().put("link", link).put("calendarId", row.getString(1)).put("calendar", text(row, 2))
                );
            }
            call.resolve(new JSObject().put("copies", new JSArray(copies.values())));
        } catch (RuntimeException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** Changes the rows of an existing copy, so that what was added in the other calendar stays. */
    @PluginMethod
    public void write(PluginCall call) {
        if (!allowed(call, "write")) return;
        try {
            String link = call.getString("link");
            List<Long> known = rowsOf(link);
            JSArray rows = call.getArray("rows");
            ArrayList<ContentProviderOperation> changes = new ArrayList<>();
            for (int i = 0; i < rows.length(); i++) {
                ContentValues values = values(rows.getJSONObject(i));
                if (i < known.size()) {
                    changes.add(ContentProviderOperation.newUpdate(event(known.get(i))).withValues(values).build());
                    continue;
                }
                values.put(Events.CALENDAR_ID, Long.parseLong(call.getString("calendar")));
                values.put(Events.CUSTOM_APP_PACKAGE, getContext().getPackageName());
                values.put(Events.CUSTOM_APP_URI, LINK + link);
                changes.add(ContentProviderOperation.newInsert(Events.CONTENT_URI).withValues(values).build());
            }
            for (int i = rows.length(); i < known.size(); i++) {
                changes.add(ContentProviderOperation.newDelete(event(known.get(i))).build());
            }
            apply(changes);
            call.resolve();
        } catch (JSONException | OperationApplicationException | RemoteException | RuntimeException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        if (!allowed(call, "remove")) return;
        try {
            ArrayList<ContentProviderOperation> changes = new ArrayList<>();
            for (Object link : call.getArray("links").toList()) {
                for (long id : rowsOf((String) link)) changes.add(ContentProviderOperation.newDelete(event(id)).build());
            }
            apply(changes);
            call.resolve();
        } catch (JSONException | OperationApplicationException | RemoteException | RuntimeException error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** Android grants reading and writing one by one, usually without asking again. */
    private boolean allowed(PluginCall call, String method) {
        if (getPermissionState(WRITE) == PermissionState.GRANTED && getPermissionState(READ) == PermissionState.GRANTED) {
            return true;
        }
        if (call.getData().optBoolean("asked")) {
            call.reject("denied");
            return false;
        }
        call.getData().put("asked", true);
        requestPermissionForAliases(new String[] { READ, WRITE }, call, method.equals("write") ? "mayWrite" : "mayRemove");
        return false;
    }

    @PermissionCallback
    private void mayWrite(PluginCall call) {
        observe();
        execute(() -> write(call));
    }

    @PermissionCallback
    private void mayRemove(PluginCall call) {
        observe();
        execute(() -> remove(call));
    }

    private void apply(ArrayList<ContentProviderOperation> changes)
        throws OperationApplicationException, RemoteException {
        for (int i = 0; i < changes.size(); i += BATCH) {
            ArrayList<ContentProviderOperation> part = new ArrayList<>(
                changes.subList(i, Math.min(changes.size(), i + BATCH))
            );
            getContext().getContentResolver().applyBatch(CalendarContract.AUTHORITY, part);
        }
    }

    private List<Long> rowsOf(String link) {
        String wanted =
            Events.CUSTOM_APP_PACKAGE + " = ? AND " + Events.CUSTOM_APP_URI + " = ? AND " + Events.DELETED + " = 0";
        String[] values = { getContext().getPackageName(), LINK + link };
        List<Long> ids = new ArrayList<>();
        try (
            Cursor row = getContext()
                .getContentResolver()
                .query(Events.CONTENT_URI, new String[] { Events._ID }, wanted, values, Events.DTSTART)
        ) {
            while (row != null && row.moveToNext()) ids.add(row.getLong(0));
        }
        return ids;
    }

    /** See rows.ts. Android wants either an end or a length, and the other one empty. */
    private static ContentValues values(JSONObject row) throws JSONException {
        ContentValues values = new ContentValues();
        values.put(Events.TITLE, row.getString("title"));
        values.put(Events.EVENT_LOCATION, row.getString("location"));
        values.put(Events.DESCRIPTION, row.getString("description"));
        values.put(Events.ALL_DAY, row.getBoolean("allDay") ? 1 : 0);
        values.put(Events.EVENT_TIMEZONE, row.getString("zone"));
        values.put(Events.DTSTART, row.getLong("start"));
        values.put(Events.DTEND, row.has("end") ? row.getLong("end") : null);
        values.put(Events.DURATION, row.has("duration") ? row.getString("duration") : null);
        values.put(Events.RRULE, row.has("rule") ? row.getString("rule") : null);
        values.put(Events.EXDATE, row.has("removed") ? row.getString("removed") : null);
        return values;
    }

    private static Uri event(long id) {
        return ContentUris.withAppendedId(Events.CONTENT_URI, id);
    }

    private String link(String app, String uri) {
        return app.equals(getContext().getPackageName()) && uri.startsWith(LINK) ? uri.substring(LINK.length()) : "";
    }

    private static String text(Cursor row, int column) {
        String text = row.getString(column);
        return text == null ? "" : text;
    }
}
