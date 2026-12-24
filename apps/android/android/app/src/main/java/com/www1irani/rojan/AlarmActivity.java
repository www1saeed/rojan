package com.www1irani.rojan;

import android.app.Activity;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.TextView;

/** The alarm on the whole screen, also when the device is locked. */
public class AlarmActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Opened after the alarm has ended.
        if (!AlarmService.ringing) {
            finish();
            return;
        }
        AlarmService.screen = this;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_ALARM);
        setContentView(R.layout.alarm);
        fill();
    }

    /** A second alarm while the first one is still on the screen. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        fill();
    }

    private void fill() {
        ((TextView) findViewById(R.id.alarm_title)).setText(getIntent().getStringExtra("title"));
        ((TextView) findViewById(R.id.alarm_body)).setText(getIntent().getStringExtra("body"));
        button(R.id.alarm_stop, "stop", AlarmService.stop(this));
        button(R.id.alarm_later, "later", AlarmService.later(this));
    }

    private void button(int id, String text, Intent intent) {
        Button button = findViewById(id);
        button.setText(getIntent().getStringExtra(text));
        button.setOnClickListener((view) -> {
            startService(intent);
            finish();
        });
    }

    @Override
    protected void onDestroy() {
        if (AlarmService.screen == this) AlarmService.screen = null;
        super.onDestroy();
    }
}
