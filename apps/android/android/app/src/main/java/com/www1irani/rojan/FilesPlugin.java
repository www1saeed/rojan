package com.www1irani.rojan;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Saves, shares and receives files with the dialogs of Android, which need no permission. */
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {

    private static final long KEEP = 24 * 60 * 60 * 1000;

    /** A file from another app that the page has not taken yet. */
    private Uri incoming;

    /** Capacitor also calls this with the intent that has started the app. */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        // Coming back from the list of recent apps repeats the old intent.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        if (Intent.ACTION_SEND.equals(intent.getAction())) uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
        if (uri != null && "https".equals(uri.getScheme())) {
            notifyListeners("link", new JSObject().put("address", uri.toString()), true);
            return;
        }
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return;
        incoming = uri;
        // A page that is not loaded yet hears of it as soon as it listens.
        notifyListeners("incoming", new JSObject(), true);
    }

    /** The file from another app, once: its name and its content in Base64. */
    @PluginMethod
    public void take(PluginCall call) {
        Uri uri = incoming;
        incoming = null;
        if (uri == null) {
            call.resolve();
            return;
        }
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            if (in == null) throw new IOException("The file cannot be read");
            ByteArrayOutputStream content = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            // One byte more than allowed is enough for the page to see that the file is too large.
            int left = call.getInt("most", 0) + 1;
            for (int count = in.read(buffer); count >= 0 && left > 0; count = in.read(buffer)) {
                content.write(buffer, 0, Math.min(count, left));
                left -= count;
            }
            String data = Base64.encodeToString(content.toByteArray(), Base64.NO_WRAP);
            call.resolve(new JSObject().put("name", name(uri)).put("data", data));
        } catch (Exception error) {
            // For example, the other app has withdrawn the permission.
            call.reject(error.getMessage(), error);
        }
    }

    private String name(Uri uri) {
        String[] columns = { OpenableColumns.DISPLAY_NAME };
        try (Cursor cursor = getContext().getContentResolver().query(uri, columns, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) return cursor.getString(0);
        } catch (RuntimeException error) {
            // The name is only for display.
        }
        return ".ics";
    }

    /** Asks where to save the file. "saved" is false if the user cancels. */
    @PluginMethod
    public void save(PluginCall call) {
        try {
            prepare(call);
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType(call.getString("type"))
                .putExtra(Intent.EXTRA_TITLE, call.getString("name"));
            startActivityForResult(call, intent, "saveTo");
        } catch (Exception error) {
            call.reject(error.getMessage(), error);
        }
    }

    @ActivityCallback
    private void saveTo(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri target = result.getData() == null ? null : result.getData().getData();
        boolean chosen = result.getResultCode() == Activity.RESULT_OK && target != null;
        if (!chosen) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        // The place can be slow, so not on the main thread.
        execute(() -> {
            // "wt" also shortens a longer file that is replaced.
            try (
                InputStream in = new FileInputStream(file(call));
                OutputStream out = getContext().getContentResolver().openOutputStream(target, "wt")
            ) {
                if (out == null) throw new IOException("The file cannot be written");
                byte[] buffer = new byte[8192];
                for (int count = in.read(buffer); count >= 0; count = in.read(buffer)) out.write(buffer, 0, count);
            } catch (Exception error) {
                call.reject(error.getMessage(), error);
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        });
    }

    /** Opens the list of apps that can take the file. */
    @PluginMethod
    public void share(PluginCall call) {
        try {
            File file = prepare(call);
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".files", file);
            Intent intent = new Intent(Intent.ACTION_SEND)
                .setType(call.getString("type"))
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri(null, uri));
            String app = call.getString("app");
            if (app == null || !open(intent.setPackage(app))) {
                getActivity().startActivity(Intent.createChooser(intent.setPackage(null), null));
            }
            call.resolve();
        } catch (Exception error) {
            call.reject(error.getMessage(), error);
        }
    }

    /** Asking first whether the app is there would need a permission; trying does not. */
    private boolean open(Intent intent) {
        try {
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException error) {
            return false;
        }
    }

    /** Opens the list of apps that can take a text, such as a link. */
    @PluginMethod
    public void shareText(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text"));
        getActivity().startActivity(Intent.createChooser(intent, null));
        call.resolve();
    }

    /**
     * Writes the text, or the picture in Base64, to the cache and drops it from the call: Android keeps the call while another
     * app is in front, and a large text would be too much for that. Every file has its own folder,
     * because another app may read a shared file much later.
     */
    private File prepare(PluginCall call) throws IOException {
        File[] folders = cache().listFiles();
        if (folders != null) for (File folder : folders) deleteIfOld(folder);
        call.getData().put("folder", UUID.randomUUID().toString());
        File file = file(call);
        if (!file.getParentFile().mkdirs()) throw new IOException("No room for the file");
        try (OutputStream out = new FileOutputStream(file)) {
            String data = call.getString("data");
            out.write(data == null ? call.getString("text").getBytes(StandardCharsets.UTF_8) : Base64.decode(data, Base64.DEFAULT));
        }
        call.getData().remove("text");
        call.getData().remove("data");
        return file;
    }

    private static void deleteIfOld(File folder) {
        if (System.currentTimeMillis() - folder.lastModified() < KEEP) return;
        File[] files = folder.listFiles();
        if (files != null) for (File file : files) file.delete();
        folder.delete();
    }

    private File file(PluginCall call) {
        return new File(new File(cache(), call.getString("folder")), new File(call.getString("name")).getName());
    }

    private File cache() {
        return new File(getContext().getCacheDir(), "files");
    }
}
