package app.spotter.gym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires when the rest timer ends while Spotter is in the background or the screen is off. */
public class RestReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    Notify.cancel(c, Notify.ID_ONGOING);
    if (MainActivity.visible) return; // the app shows "Start next set" itself
    Notify.done(c, i.getStringExtra("text"));
  }
}
