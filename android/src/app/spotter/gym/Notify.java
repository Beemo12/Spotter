package app.spotter.gym;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import java.lang.reflect.Constructor;
import java.lang.reflect.Method;

/**
 * Rest timer notifications. Android 8+ APIs (channels, count-down chronometer) are called
 * through reflection, so the app also builds against an older android.jar.
 */
class Notify {
  static final String CH_DONE = "rest_done", CH_TIMER = "rest_timer";
  static final int ID_DONE = 1, ID_ONGOING = 2;
  static final int IMMUTABLE = 0x04000000; // PendingIntent.FLAG_IMMUTABLE

  static NotificationManager nm(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }
  static int icon(Context c) { int id = c.getResources().getIdentifier("ic_stat", "drawable", c.getPackageName()); return id != 0 ? id : android.R.drawable.ic_lock_idle_alarm; }

  static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    try {
      Class<?> ch = Class.forName("android.app.NotificationChannel");
      Constructor<?> k = ch.getConstructor(String.class, CharSequence.class, int.class);
      Object done = k.newInstance(CH_DONE, "Rest timer finished", 4);
      ch.getMethod("setSound", Uri.class, AudioAttributes.class).invoke(done, null, null);
      ch.getMethod("enableVibration", boolean.class).invoke(done, true);
      ch.getMethod("setVibrationPattern", long[].class).invoke(done, new long[]{0, 300, 150, 300});
      Object timer = k.newInstance(CH_TIMER, "Rest countdown", 2);
      ch.getMethod("setSound", Uri.class, AudioAttributes.class).invoke(timer, null, null);
      Method create = NotificationManager.class.getMethod("createNotificationChannel", ch);
      create.invoke(nm(c), done); create.invoke(nm(c), timer);
    } catch (Exception e) {}
  }

  static Notification.Builder builder(Context c, String channel) {
    if (Build.VERSION.SDK_INT >= 26) {
      try { return Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, channel); } catch (Exception e) {}
    }
    return new Notification.Builder(c);
  }

  static PendingIntent open(Context c) {
    Intent i = new Intent(c, MainActivity.class);
    i.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
  }

  static PendingIntent alarmIntent(Context c, String text) {
    Intent i = new Intent(c, RestReceiver.class);
    if (text != null) i.putExtra("text", text);
    return PendingIntent.getBroadcast(c, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
  }

  /** "Rest is over" alert: vibrates, no sound. */
  static void done(Context c, String text) {
    try {
      Notification.Builder b = builder(c, CH_DONE).setSmallIcon(icon(c)).setContentTitle(Txt.t(c, "Rest is over"))
        .setContentText(text == null || text.isEmpty() ? Txt.t(c, "Start your next set") : text).setContentIntent(open(c)).setAutoCancel(true)
        .setCategory(Notification.CATEGORY_ALARM).setPriority(Notification.PRIORITY_HIGH).setVibrate(new long[]{0, 300, 150, 300}).setDefaults(0);
      nm(c).notify(ID_DONE, b.build());
    } catch (Exception e) {}
  }

  /** Silent "Resting" notification with a live countdown while the app is in the background. */
  static void ongoing(Context c, long end, String text) {
    try {
      Notification.Builder b = builder(c, CH_TIMER).setSmallIcon(icon(c)).setContentTitle(Txt.t(c, "Resting"))
        .setContentText(text == null ? "" : text.replace(Txt.t(c, "Start next set:"), Txt.t(c, "Next:"))).setUsesChronometer(true).setWhen(end)
        .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open(c)).setPriority(Notification.PRIORITY_LOW);
      try { Notification.Builder.class.getMethod("setChronometerCountDown", boolean.class).invoke(b, true); } catch (Exception e) {}
      nm(c).notify(ID_ONGOING, b.build());
    } catch (Exception e) {}
  }

  static void schedule(Context c, long end, String text) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    PendingIntent pi = alarmIntent(c, text);
    try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, pi); }
    catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, pi); }
  }

  static void cancelAlarm(Context c) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    am.cancel(alarmIntent(c, null));
  }

  static void cancel(Context c, int id) { try { nm(c).cancel(id); } catch (Exception e) {} }
}
