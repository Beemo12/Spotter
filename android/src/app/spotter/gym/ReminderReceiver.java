package app.spotter.gym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Shows a supplement reminder and schedules the next one. */
public class ReminderReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Reminders.fire(c, i.getIntExtra("id", -1)); }
}
