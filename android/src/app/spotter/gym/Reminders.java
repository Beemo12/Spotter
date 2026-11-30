package app.spotter.gym;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.lang.reflect.Constructor;
import java.util.Calendar;
import java.util.Locale;

/**
 * Daily supplement reminders. Each reminder is saved, so it can be scheduled again after a
 * reboot or an app update, and every time one fires the next one is scheduled.
 */
class Reminders {
  static final String CH = "reminders", PREFS = "spotter_reminders", SEP = "\u001f";

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
  static AlarmManager am(Context c) { return (AlarmManager) c.getSystemService(Context.ALARM_SERVICE); }

  static void channel(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    try {
      Class<?> ch = Class.forName("android.app.NotificationChannel");
      Constructor<?> k = ch.getConstructor(String.class, CharSequence.class, int.class);
      Object o = k.newInstance(CH, "Supplement reminders", 3);
      NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(Notify.nm(c), o);
    } catch (Exception e) {}
  }

  static PendingIntent pi(Context c, int id) {
    Intent i = new Intent(c, ReminderReceiver.class);
    i.putExtra("id", id);
    return PendingIntent.getBroadcast(c, 1000 + id, i, PendingIntent.FLAG_UPDATE_CURRENT | Notify.IMMUTABLE);
  }

  /** Saved as supplement id, hour, minute, days (bit 0 = Sunday), title, text. */
  static void save(Context c, int id, String supp, int hour, int minute, int days, String title, String text) {
    prefs(c).edit().putString("r" + id, supp + SEP + hour + SEP + minute + SEP + days + SEP + title + SEP + text).apply();
    schedule(c, id);
  }

  static void remove(Context c, int id) {
    prefs(c).edit().remove("r" + id).apply();
    am(c).cancel(pi(c, id));
  }

  static String[] get(Context c, int id) {
    String s = prefs(c).getString("r" + id, null);
    return s == null ? null : s.split(SEP, -1);
  }

  static void schedule(Context c, int id) {
    String[] r = get(c, id);
    if (r == null || r.length < 6) return;
    int hour, minute, days;
    try { hour = Integer.parseInt(r[1]); minute = Integer.parseInt(r[2]); days = Integer.parseInt(r[3]); } catch (Exception e) { return; }
    if (days == 0) return;
    Calendar cal = Calendar.getInstance();
    cal.set(Calendar.HOUR_OF_DAY, hour); cal.set(Calendar.MINUTE, minute); cal.set(Calendar.SECOND, 0); cal.set(Calendar.MILLISECOND, 0);
    if (cal.getTimeInMillis() <= System.currentTimeMillis() + 1000) cal.add(Calendar.DAY_OF_YEAR, 1);
    for (int k = 0; k < 7; k++) {
      if ((days & (1 << (cal.get(Calendar.DAY_OF_WEEK) - 1))) != 0) break;
      cal.add(Calendar.DAY_OF_YEAR, 1);
    }
    long t = cal.getTimeInMillis();
    try { am(c).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi(c, id)); }
    catch (SecurityException e) { am(c).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi(c, id)); }
  }

  static void scheduleAll(Context c) {
    for (String k : prefs(c).getAll().keySet()) {
      if (!k.startsWith("r")) continue;
      try { schedule(c, Integer.parseInt(k.substring(1))); } catch (Exception e) {}
    }
  }

  static String today() {
    Calendar cal = Calendar.getInstance();
    return String.format(Locale.US, "%04d-%02d-%02d", cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH));
  }

  /** Remembers that a supplement was ticked off today, so its reminder stays quiet. */
  static void taken(Context c, String supp, String date) { prefs(c).edit().putString("t_" + supp, date == null ? "" : date).apply(); }

  static void fire(Context c, int id) {
    String[] r = get(c, id);
    if (r == null || r.length < 6) return;
    schedule(c, id); // next one
    if (today().equals(prefs(c).getString("t_" + r[0], ""))) return; // already taken today
    channel(c);
    try {
      Notification.Builder b = Notify.builder(c, CH).setSmallIcon(Notify.icon(c)).setContentTitle(r[4]).setContentText(r[5])
        .setContentIntent(Notify.open(c)).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER);
      Notify.nm(c).notify(100 + id, b.build());
    } catch (Exception e) {}
  }
}
