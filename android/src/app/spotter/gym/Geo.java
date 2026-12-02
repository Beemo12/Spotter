package app.spotter.gym;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import java.lang.reflect.Constructor;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Knows when you arrive at or leave one of your gyms, using Android's built-in proximity alerts
 * (no Google services, very little battery). Your gyms' locations are saved only on this phone.
 */
class Geo {
  static final String CH = "gym_arrive", PREFS = "spotter_geo";
  static final int MUTABLE = 0x02000000; // PendingIntent.FLAG_MUTABLE: the system adds "entering" to the intent
  static final float RADIUS = 150f;      // metres
  static final long QUIET = 3 * 3600 * 1000L; // one arrival note per gym per 3 hours

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
  static LocationManager lm(Context c) { return (LocationManager) c.getSystemService(Context.LOCATION_SERVICE); }

  static boolean hasFine(Context c) { return c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == PackageManager.PERMISSION_GRANTED; }
  static boolean hasBackground(Context c) {
    if (Build.VERSION.SDK_INT < 29) return hasFine(c);
    return c.checkSelfPermission("android.permission.ACCESS_BACKGROUND_LOCATION") == PackageManager.PERMISSION_GRANTED;
  }
  static String status(Context c) { return !hasFine(c) ? "none" : hasBackground(c) ? "bg" : "fg"; }

  static void channel(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    try {
      Class<?> ch = Class.forName("android.app.NotificationChannel");
      Constructor<?> k = ch.getConstructor(String.class, CharSequence.class, int.class);
      Object o = k.newInstance(CH, "At the gym", 3);
      NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(Notify.nm(c), o);
    } catch (Exception e) {}
  }

  static PendingIntent alertIntent(Context c, int n, String id) {
    Intent i = new Intent(c, GeoReceiver.class);
    i.setAction("app.spotter.gym.GEO." + id);
    i.putExtra("gym", id);
    return PendingIntent.getBroadcast(c, 3000 + n, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? MUTABLE : 0));
  }

  /** Saves what the app sent (gyms, next workout, whether a workout is open) and sets the alerts again. */
  static void set(Context c, String json) { prefs(c).edit().putString("state", json).apply(); registerAll(c); }

  static JSONObject state(Context c) {
    try { return new JSONObject(prefs(c).getString("state", "{}")); } catch (Exception e) { return new JSONObject(); }
  }

  static void registerAll(Context c) {
    LocationManager m = lm(c); if (m == null) return;
    SharedPreferences p = prefs(c);
    int old = p.getInt("count", 0);
    for (int n = 0; n < old; n++) {
      String id = p.getString("id" + n, null);
      if (id != null) try { m.removeProximityAlert(alertIntent(c, n, id)); } catch (Exception e) {}
    }
    JSONObject s = state(c);
    JSONArray gyms = s.optJSONArray("gyms");
    SharedPreferences.Editor ed = p.edit();
    int count = 0;
    if (s.optBoolean("on") && gyms != null && hasFine(c)) {
      for (int k = 0; k < gyms.length(); k++) {
        JSONObject g = gyms.optJSONObject(k); if (g == null || !g.has("lat")) continue;
        String id = g.optString("id");
        try {
          m.addProximityAlert(g.optDouble("lat"), g.optDouble("lng"), RADIUS, -1, alertIntent(c, count, id));
          ed.putString("id" + count, id); count++;
        } catch (SecurityException e) {}
      }
    }
    ed.putInt("count", count).apply();
  }

  static String gymName(JSONObject s, String id) {
    JSONArray gyms = s.optJSONArray("gyms");
    if (gyms != null) for (int k = 0; k < gyms.length(); k++) { JSONObject g = gyms.optJSONObject(k); if (g != null && id.equals(g.optString("id"))) return g.optString("name", "the gym"); }
    return "the gym";
  }

  static void onAlert(Context c, String id, boolean entering) {
    JSONObject s = state(c);
    if (!s.optBoolean("on")) return;
    SharedPreferences p = prefs(c);
    long now = System.currentTimeMillis();
    String name = gymName(s, id);
    if (entering) {
      p.edit().putString("last", id + "|" + now).apply();
      if (now - p.getLong("note_" + id, 0) < QUIET || s.optBoolean("active")) return;
      p.edit().putLong("note_" + id, now).apply();
      String next = s.optString("next", "");
      notify(c, 300, "At " + name + "?", next.isEmpty() ? "Tap to start your workout." : "Tap to start " + next + ".", "enter:" + id);
    } else {
      p.edit().putString("left", id + "|" + now).apply();
      if (s.optBoolean("active")) notify(c, 301, "Done at " + name + "?", "Your workout is still open. Tap to finish and save it.", "leave:" + id);
    }
  }

  static void notify(Context c, int nid, String title, String text, String action) {
    channel(c);
    try {
      Intent i = new Intent(c, MainActivity.class);
      i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      i.putExtra("geo", action);
      PendingIntent open = PendingIntent.getActivity(c, 40 + nid, i, PendingIntent.FLAG_UPDATE_CURRENT | Notify.IMMUTABLE);
      Notification.Builder b = Notify.builder(c, CH).setSmallIcon(Notify.icon(c)).setContentTitle(title).setContentText(text)
        .setContentIntent(open).setAutoCancel(true);
      Notify.nm(c).notify(nid, b.build());
    } catch (Exception e) {}
  }

  /** One location fix for "Set location here". Calls back window.onGeoHere(lat, lng, accuracy) or onGeoHere(null, null, reason). */
  static void here(final MainActivity a) {
    if (!hasFine(a)) { a.js("window.onGeoHere && onGeoHere(null,null,'permission')"); return; }
    final LocationManager m = lm(a);
    try {
      Location best = null;
      for (String pr : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
        Location l = m.getLastKnownLocation(pr);
        if (l != null && System.currentTimeMillis() - l.getTime() < 2 * 60 * 1000 && (best == null || l.getAccuracy() < best.getAccuracy())) best = l;
      }
      if (best != null) { send(a, best); return; }
      String pr = m.isProviderEnabled(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER : LocationManager.NETWORK_PROVIDER;
      m.requestSingleUpdate(pr, new android.location.LocationListener() {
        public void onLocationChanged(Location l) { send(a, l); }
        public void onStatusChanged(String p, int s, android.os.Bundle b) {}
        public void onProviderEnabled(String p) {}
        public void onProviderDisabled(String p) { a.js("window.onGeoHere && onGeoHere(null,null,'off')"); }
      }, a.getMainLooper());
    } catch (Exception e) { a.js("window.onGeoHere && onGeoHere(null,null,'error')"); }
  }
  static void send(MainActivity a, Location l) { a.js("window.onGeoHere && onGeoHere(" + l.getLatitude() + "," + l.getLongitude() + "," + Math.round(l.getAccuracy()) + ")"); }
}
