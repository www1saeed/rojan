package com.www1irani.rojan;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Saves and shares files with the dialogs of Android, which need no permission. */
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {

    private static final long KEEP = 24 * 60 * 60 * 1000;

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
            getActivity().startActivity(Intent.createChooser(intent, null));
            call.resolve();
        } catch (Exception error) {
            call.reject(error.getMessage(), error);
        }
    }

    /**
     * Writes the text to the cache and drops it from the call: Android keeps the call while another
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
            out.write(call.getString("text").getBytes(StandardCharsets.UTF_8));
        }
        call.getData().remove("text");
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
