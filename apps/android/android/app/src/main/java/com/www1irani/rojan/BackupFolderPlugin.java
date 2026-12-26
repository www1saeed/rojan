package com.www1irani.rojan;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONException;

/** Writes backups to a folder that the user has chosen. Android remembers the choice as a permission for this folder only. */
@CapacitorPlugin(name = "BackupFolder")
public class BackupFolderPlugin extends Plugin {

    /** Other files in the folder are never read, changed or deleted. */
    private static final String PREFIX = "rojan-auto-";
    private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    /** Resolves with the name of the folder, or without one if the user cancels. */
    @PluginMethod
    public void choose(PluginCall call) {
        try {
            startActivityForResult(call, new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), "chosen");
        } catch (ActivityNotFoundException error) {
            call.reject(error.getMessage(), error);
        }
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri tree = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (tree == null) {
            call.resolve();
            return;
        }
        execute(() -> {
            try {
                resolver().takePersistableUriPermission(tree, ACCESS);
                release(tree);
                call.resolve(new JSObject().put("folder", nameOf(folder(tree))));
            } catch (RuntimeException error) {
                call.reject(error.getMessage(), error);
            }
        });
    }

    /** Always a new file, so that a failure leaves the older ones as they are. Resolves with its name and the names of all. */
    @PluginMethod
    public void write(PluginCall call) {
        try {
            Uri tree = tree();
            Uri file = DocumentsContract.createDocument(resolver(), folder(tree), "application/json", checked(call.getString("name")));
            if (file == null) throw new IOException("The file cannot be created");
            try (OutputStream out = resolver().openOutputStream(file, "w")) {
                if (out == null) throw new IOException("The file cannot be written");
                out.write(call.getString("text").getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException error) {
                try {
                    DocumentsContract.deleteDocument(resolver(), file);
                } catch (IOException | RuntimeException ignored) {
                    // The first error says more.
                }
                throw error;
            }
            JSArray names = new JSArray();
            for (String name : files(tree).keySet()) names.put(name);
            // Some apps store a file under another name.
            call.resolve(new JSObject().put("names", names).put("written", nameOf(file)));
        } catch (IOException | RuntimeException error) {
            call.reject(error.getMessage(), new Exception(error));
        }
    }

    @PluginMethod
    public void remove(PluginCall call) throws JSONException {
        Set<String> names = new HashSet<>(call.getArray("names", new JSArray()).<String>toList());
        try {
            for (Map.Entry<String, Uri> file : files(tree()).entrySet()) {
                if (names.contains(file.getKey())) DocumentsContract.deleteDocument(resolver(), file.getValue());
            }
            call.resolve();
        } catch (IOException | RuntimeException error) {
            call.reject(error.getMessage(), new Exception(error));
        }
    }

    /** Gives the permission back. The files stay. */
    @PluginMethod
    public void forget(PluginCall call) {
        release(null);
        call.resolve();
    }

    private ContentResolver resolver() {
        return getContext().getContentResolver();
    }

    private Uri tree() throws IOException {
        for (UriPermission permission : resolver().getPersistedUriPermissions()) {
            if (permission.isWritePermission() && DocumentsContract.isTreeUri(permission.getUri())) return permission.getUri();
        }
        throw new FileNotFoundException("No folder");
    }

    private void release(Uri except) {
        for (UriPermission permission : resolver().getPersistedUriPermissions()) {
            if (!permission.getUri().equals(except)) resolver().releasePersistableUriPermission(permission.getUri(), ACCESS);
        }
    }

    private static Uri folder(Uri tree) {
        return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
    }

    private static String checked(String name) {
        if (name == null || !name.startsWith(PREFIX)) throw new IllegalArgumentException("Not the name of a backup");
        return name;
    }

    private String nameOf(Uri document) {
        String[] columns = { Document.COLUMN_DISPLAY_NAME };
        try (Cursor cursor = resolver().query(document, columns, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) return cursor.getString(0);
        } catch (RuntimeException error) {
            // It works without the name.
        }
        return "";
    }

    private Map<String, Uri> files(Uri tree) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        String[] columns = { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME };
        Map<String, Uri> files = new HashMap<>();
        try (Cursor cursor = resolver().query(children, columns, null, null, null)) {
            while (cursor != null && cursor.moveToNext()) {
                String name = cursor.getString(1);
                if (name != null && name.startsWith(PREFIX)) {
                    files.put(name, DocumentsContract.buildDocumentUriUsingTree(tree, cursor.getString(0)));
                }
            }
        }
        return files;
    }
}
