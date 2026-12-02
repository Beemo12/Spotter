package app.spotter.gym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarms are cleared when the phone restarts or the app updates, so reminders are scheduled again. */
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Reminders.scheduleAll(c); Geo.registerAll(c); }
}
