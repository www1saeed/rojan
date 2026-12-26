package com.www1irani.rojan;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Opens the print window of Android, which can also save a PDF. The page itself cannot do that in a web view. */
@CapacitorPlugin(name = "Printer")
public class PrinterPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        String name = call.getString("name", "Rojan");
        getActivity().runOnUiThread(() -> {
            // Only an activity may open the window, not the application.
            PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            if (manager == null) {
                call.reject("no printing");
                return;
            }
            try {
                PrintAttributes attributes = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                manager.print(name, getBridge().getWebView().createPrintDocumentAdapter(name), attributes);
                call.resolve();
            } catch (RuntimeException error) {
                call.reject(error.getMessage(), error);
            }
        });
    }
}
