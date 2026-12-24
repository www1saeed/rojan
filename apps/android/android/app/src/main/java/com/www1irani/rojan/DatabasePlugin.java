package com.www1irani.rojan;

import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The SQLite database of Android, as little as the app needs of it. Tables and statements are in
 * apps/web/src/storage/sqlite.ts, where the tests can run them. Capacitor calls all methods on one
 * background thread, one after the other.
 */
@CapacitorPlugin(name = "Database")
public class DatabasePlugin extends Plugin {

    private SQLiteDatabase database;

    /**
     * Opens the database. Entry n of "upgrades" leads from version n to n + 1. If one fails, the
     * database stays at its old version with all data.
     */
    @PluginMethod
    public void open(PluginCall call) {
        run(call, () -> {
            if (database != null) return null;
            JSArray upgrades = call.getArray("upgrades");
            // By default, Android deletes a damaged database. Keep it: it may be possible to save it.
            SQLiteDatabase opened = getContext().openOrCreateDatabase(call.getString("name"), 0, null, (damaged) -> {});
            try {
                int version = opened.getVersion();
                if (version > upgrades.length()) throw new IllegalStateException("The database is from a newer version of the app");
                opened.beginTransaction();
                try {
                    for (int step = version; step < upgrades.length(); step++) {
                        JSONArray statements = upgrades.getJSONArray(step);
                        for (int i = 0; i < statements.length(); i++) opened.execSQL(statements.getString(i));
                    }
                    opened.setVersion(upgrades.length());
                    opened.setTransactionSuccessful();
                } finally {
                    opened.endTransaction();
                }
            } catch (Exception error) {
                opened.close();
                throw error;
            }
            database = opened;
            return null;
        });
    }

    /** Runs all statements or none. Resolves when the data is stored. */
    @PluginMethod
    public void write(PluginCall call) {
        run(call, () -> {
            JSArray statements = call.getArray("statements");
            database.beginTransaction();
            try {
                for (int i = 0; i < statements.length(); i++) {
                    JSONObject statement = statements.getJSONObject(i);
                    database.execSQL(statement.getString("sql"), texts(statement.getJSONArray("values")));
                }
                database.setTransactionSuccessful();
            } finally {
                database.endTransaction();
            }
            return null;
        });
    }

    /** Returns the first column of every row, as text. */
    @PluginMethod
    public void read(PluginCall call) {
        run(call, () -> {
            JSArray rows = new JSArray();
            try (Cursor cursor = database.rawQuery(call.getString("sql"), null)) {
                while (cursor.moveToNext()) rows.put(cursor.getString(0));
            }
            return new JSObject().put("rows", rows);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (database != null) database.close();
        database = null;
    }

    private static Object[] texts(JSONArray values) throws JSONException {
        Object[] texts = new Object[values.length()];
        for (int i = 0; i < texts.length; i++) texts[i] = values.getString(i);
        return texts;
    }

    private interface Task {
        JSObject run() throws Exception;
    }

    private static void run(PluginCall call, Task task) {
        JSObject result;
        try {
            result = task.run();
        } catch (Exception error) {
            call.reject(error.getMessage(), error);
            return;
        }
        call.resolve(result == null ? new JSObject() : result);
    }
}
