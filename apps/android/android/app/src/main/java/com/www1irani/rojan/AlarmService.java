package com.www1irani.rojan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.io.File;
import java.io.IOException;
import org.json.JSONException;
import org.json.JSONObject;

/** Rings for a prayer time until the user stops it. The sound is loud even if the phone is silent. */
public class AlarmService extends Service {

    private static final String TAG = "AlarmService";
    private static final String CHANNEL = "prayer-alarm";
    private static final int ID = 3;
    private static final String STOP = "stop";
    private static final String LATER = "later";
    private static final String ALERT = "alert";
    private static final String PLAN = "plan";
    private static final long MINUTE = 60_000;
    private static final long LONGEST_ALARM = 5 * MINUTE;
    private static final long LONGEST_AZAN = 15 * MINUTE;
    private static final long PAUSE = 10 * MINUTE;
    private static final long CALL_CHECK = 3_000;
    private static final AudioAttributes SOUND = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build();

    /** The full screen, if it is open; it closes together with the alarm. */
    static AlarmActivity screen;
    static boolean ringing;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeOut = () -> finish(true);
    private final Runnable afterCall = this::makeNoise;
    private JSONObject alert;
    private JSONObject plan;
    private MediaPlayer player;
    private ToneGenerator tone;
    private AudioFocusRequest focus;
    private PowerManager.WakeLock awake;

    /** False if the user could not see and stop it, or Android does not allow it now. */
    static boolean ring(Context context, JSONObject plan, JSONObject alert) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL, plan.optString("alarmChannel"), NotificationManager.IMPORTANCE_HIGH);
        // The service makes the sound, so that it goes on.
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
        boolean visible = manager.getNotificationChannel(CHANNEL).getImportance() != NotificationManager.IMPORTANCE_NONE;
        if (!manager.areNotificationsEnabled() || !visible) return false;
        try {
            // The plan itself is too large for an intent.
            JSONObject texts = new JSONObject();
            for (String name : new String[] { "channel", "alarmChannel", "stop", "later", "azan" }) texts.put(name, plan.optString(name));
            context.startForegroundService(
                new Intent(context, AlarmService.class).putExtra(ALERT, alert.toString()).putExtra(PLAN, texts.toString())
            );
            return true;
        } catch (JSONException | RuntimeException error) {
            Log.w(TAG, "No alarm", error);
            return false;
        }
    }

    static Intent stop(Context context) {
        return new Intent(context, AlarmService.class).setAction(STOP);
    }

    static Intent later(Context context) {
        return new Intent(context, AlarmService.class).setAction(LATER);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? STOP : intent.getAction();
        if (action != null) {
            if (LATER.equals(action) && alert != null) putOff();
            finish(false);
            return START_NOT_STICKY;
        }
        silence();
        try {
            alert = new JSONObject(intent.getStringExtra(ALERT));
            plan = new JSONObject(intent.getStringExtra(PLAN));
        } catch (JSONException error) {
            throw new IllegalStateException(error);
        }
        Notification notification = notification();
        // The notice before the prayer.
        getSystemService(NotificationManager.class).cancel("prayer", alert.optInt("id"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
        } else startForeground(ID, notification);
        ringing = true;
        boolean azan = "azan".equals(alert.optString("kind"));
        long longest = azan ? LONGEST_AZAN : LONGEST_ALARM;
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "rojan:alarm");
        awake.acquire(longest + MINUTE);
        handler.postDelayed(timeOut, longest);
        makeNoise();
        return START_NOT_STICKY;
    }

    private void makeNoise() {
        boolean azan = "azan".equals(alert.optString("kind"));
        AudioManager audio = getSystemService(AudioManager.class);
        boolean calling = audio.getMode() != AudioManager.MODE_NORMAL;
        if (!azan || calling) vibrate();
        else getSystemService(Vibrator.class).cancel();
        // Not into a phone call, but after it.
        if (calling) {
            handler.postDelayed(afterCall, CALL_CHECK);
            return;
        }
        if (focus != null) audio.abandonAudioFocusRequest(focus);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(SOUND)
            .setOnAudioFocusChangeListener(this::onFocus, handler)
            .build();
        audio.requestAudioFocus(focus);
        if (player != null) {
            player.start();
            return;
        }
        File file = AzanFile.get(this);
        if (azan && file.exists() && play(Uri.fromFile(file), false)) return;
        // The one of the app, if the user has no other or it is broken.
        int recording = "sunni".equals(plan.optString("azan")) ? R.raw.azan_sunni : R.raw.azan_shia;
        if (azan && play(Uri.parse("android.resource://" + getPackageName() + "/" + recording), false)) return;
        Uri uri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM);
        if (uri != null && play(uri, true)) return;
        // The user has none, or it cannot be read before the device is unlocked.
        if (tone == null) tone = new ToneGenerator(AudioManager.STREAM_ALARM, ToneGenerator.MAX_VOLUME);
        tone.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD);
    }

    private boolean play(Uri uri, boolean again) {
        MediaPlayer next = new MediaPlayer();
        try {
            next.setAudioAttributes(SOUND);
            next.setDataSource(this, uri);
            next.setLooping(again);
            next.setOnCompletionListener((done) -> finish(true));
            next.prepare();
            next.start();
            player = next;
            return true;
        } catch (IOException | RuntimeException error) {
            Log.w(TAG, "Cannot play " + uri, error);
            next.release();
            return false;
        }
    }

    /** Another app needs the speaker. Only a phone call can keep it; others have to wait. */
    private void onFocus(int change) {
        if (change != AudioManager.AUDIOFOCUS_LOSS && change != AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) return;
        if (player != null && player.isPlaying()) player.pause();
        if (tone != null) tone.stopTone();
        handler.removeCallbacks(afterCall);
        handler.postDelayed(afterCall, CALL_CHECK);
    }

    private void vibrate() {
        VibrationEffect effect = VibrationEffect.createWaveform(new long[] { 0, 600, 900 }, 0);
        getSystemService(Vibrator.class).vibrate(effect, SOUND);
    }

    private void putOff() {
        try {
            PrayerAlerts.later(this, alert, System.currentTimeMillis() + PAUSE);
        } catch (JSONException error) {
            Log.w(TAG, "Not put off", error);
        }
    }

    /** "missed": nobody has stopped it, so a notification stays. */
    private void finish(boolean missed) {
        silence();
        if (missed && alert != null) PrayerAlerts.show(this, plan, alert);
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void silence() {
        ringing = false;
        handler.removeCallbacks(timeOut);
        handler.removeCallbacks(afterCall);
        getSystemService(Vibrator.class).cancel();
        if (player != null) player.release();
        if (tone != null) tone.release();
        if (focus != null) getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
        if (awake != null && awake.isHeld()) awake.release();
        player = null;
        tone = null;
        focus = null;
        awake = null;
    }

    @Override
    public void onDestroy() {
        silence();
        if (screen != null) screen.finish();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification notification() {
        PendingIntent stop = service(1, stop(this));
        Intent full = new Intent(this, AlarmActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            .putExtra("title", alert.optString("title"))
            .putExtra("body", alert.optString("body"))
            .putExtra("stop", plan.optString("stop"))
            .putExtra("later", plan.optString("later"));
        PendingIntent open = PendingIntent.getActivity(this, 1, full, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(alert.optString("title"))
            .setContentText(alert.optString("body"))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setOngoing(true)
            .setContentIntent(open)
            .setFullScreenIntent(open, true)
            // Android 14 and later let the user swipe it away.
            .setDeleteIntent(stop)
            .addAction(0, plan.optString("stop"), stop)
            .addAction(0, plan.optString("later"), service(2, later(this)))
            .build();
    }

    private PendingIntent service(int code, Intent intent) {
        return PendingIntent.getService(this, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
