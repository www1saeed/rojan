package com.www1irani.rojan;

import android.content.Context;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** The user's own recording. A copy, so that it plays without the original and before the unlock. */
final class AzanFile {

    private static final String NAME = "azan";
    private static final long MOST = 30 * 1024 * 1024;

    private AzanFile() {}

    static File get(Context context) {
        return new File(context.createDeviceProtectedStorageContext().getFilesDir(), "azan");
    }

    /** The name of the original, or null if there is none. */
    static String name(Context context) {
        return get(context).exists() ? PrayerAlerts.memory(context).getString(NAME, "") : null;
    }

    static void copy(Context context, Uri uri) throws IOException {
        File next = new File(get(context).getPath() + ".new");
        try {
            try (InputStream in = context.getContentResolver().openInputStream(uri); FileOutputStream out = new FileOutputStream(next)) {
                if (in == null) throw new IOException("The file cannot be read");
                byte[] buffer = new byte[65536];
                long size = 0;
                for (int count = in.read(buffer); count >= 0; count = in.read(buffer)) {
                    size += count;
                    if (size > MOST) throw new IOException("The file is too large");
                    out.write(buffer, 0, count);
                }
            }
            check(next);
            if (!next.renameTo(get(context))) throw new IOException("The file cannot be stored");
            PrayerAlerts.memory(context).edit().putString(NAME, original(context, uri)).apply();
        } finally {
            next.delete();
        }
    }

    static void remove(Context context) {
        get(context).delete();
        PrayerAlerts.memory(context).edit().remove(NAME).apply();
    }

    /** Better now than when it should wake somebody. */
    private static void check(File file) throws IOException {
        MediaMetadataRetriever audio = new MediaMetadataRetriever();
        try {
            audio.setDataSource(file.getPath());
            if (audio.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO) == null) throw new IOException("There is no sound");
        } catch (RuntimeException error) {
            throw new IOException("This is not audio", error);
        } finally {
            audio.release();
        }
    }

    private static String original(Context context, Uri uri) {
        String[] columns = { OpenableColumns.DISPLAY_NAME };
        try (Cursor cursor = context.getContentResolver().query(uri, columns, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) return cursor.getString(0);
        } catch (RuntimeException error) {
            // The name is only for display.
        }
        return "";
    }
}
