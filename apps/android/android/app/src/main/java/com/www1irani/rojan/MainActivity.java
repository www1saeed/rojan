package com.www1irani.rojan;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Android creates the activity again after it has ended the process. What had started it, such as
        // a calendar file or a tapped reminder, is done by then.
        if (savedInstanceState != null) setIntent(new Intent(Intent.ACTION_MAIN));
        registerPlugin(BackupFolderPlugin.class);
        registerPlugin(BarsPlugin.class);
        registerPlugin(DatabasePlugin.class);
        registerPlugin(DeviceCalendarPlugin.class);
        registerPlugin(FilesPlugin.class);
        registerPlugin(LocationPlugin.class);
        registerPlugin(PrayerAlertsPlugin.class);
        registerPlugin(PrinterPlugin.class);
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
