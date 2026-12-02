package app.spotter.gym;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;

/** Android calls this when you come within about 150 m of one of your gyms, or leave it. */
public class GeoReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String id = i.getStringExtra("gym");
    if (id == null || !i.hasExtra(LocationManager.KEY_PROXIMITY_ENTERING)) return;
    Geo.onAlert(c, id, i.getBooleanExtra(LocationManager.KEY_PROXIMITY_ENTERING, false));
  }
}
