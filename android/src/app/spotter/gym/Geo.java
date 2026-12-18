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
  static void set(Context c, String json) {
    prefs(c).edit().putString("state", json).apply(); registerAll(c);
    String v = visit(c);
    if (!state(c).optBoolean("on")) { if (!v.isEmpty()) { prefs(c).edit().remove("visit").apply(); Notify.nm(c).cancel(N_TIMER); } return; }
    if (!v.isEmpty()) try { String[] a = v.split("\\|"); postTimer(c, a[0], Long.parseLong(a[1]), false); } catch (Exception e) {}
  }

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
    if (entering) { p.edit().putString("last", id + "|" + now).apply(); startVisit(c, id); }
    else { p.edit().putString("left", id + "|" + now).apply(); endVisit(c, true); }
  }

  /* ---------- your gym visit: a welcome and a timer when you arrive, a goodbye when you leave ---------- */
  static final int N_TIMER = 302, N_BYE = 303;
  static final long RESUME = 10 * 60 * 1000L, MIN_VISIT = 10 * 60 * 1000L;
  static String visit(Context c) { return prefs(c).getString("visit", ""); }

  /** Starts a visit at gym `id` (or keeps the one running). Back within 10 minutes of leaving: the same visit goes on. */
  static void startVisit(Context c, String id) {
    SharedPreferences p = prefs(c);
    long now = System.currentTimeMillis(), start = now;
    String v = visit(c);
    if (v.startsWith(id + "|")) { postTimer(c, id, Long.parseLong(v.split("\\|")[1]), false); return; }
    boolean welcome = true;
    String[] last = p.getString("lastVisit", "").split("\\|");
    if (last.length == 3 && last[0].equals(id) && now - Long.parseLong(last[2]) < RESUME) { start = Long.parseLong(last[1]); welcome = false; Notify.nm(c).cancel(N_BYE); }
    p.edit().putString("visit", id + "|" + start).apply();
    postTimer(c, id, start, welcome);
  }

  static void postTimer(Context c, String id, long start, boolean welcome) {
    channel(c);
    JSONObject s = state(c);
    String name = gymName(s, id), next = s.optString("next", "");
    boolean active = s.optBoolean("active");
    try {
      Intent i = new Intent(c, MainActivity.class);
      i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      i.putExtra("geo", "enter:" + id);
      PendingIntent open = PendingIntent.getActivity(c, 40 + N_TIMER, i, PendingIntent.FLAG_UPDATE_CURRENT | Notify.IMMUTABLE);
      Notification.Builder b = Notify.builder(c, CH).setSmallIcon(Notify.icon(c))
        .setContentTitle(welcome ? Txt.t(c, "Welcome to {0}!", name) : Txt.t(c, "At {0}", name))
        .setContentText(active ? Txt.t(c, "Gym timer running. Your workout is open.") : next.isEmpty() ? Txt.t(c, "Gym timer running. Tap to start your workout.") : Txt.t(c, "Gym timer running. Today: {0}.", next))
        .setContentIntent(open).setOngoing(true).setWhen(start).setShowWhen(true).setUsesChronometer(true).setOnlyAlertOnce(true);
      Notify.nm(c).notify(N_TIMER, b.build());
    } catch (Exception e) {}
  }

  /** Ends the visit: the timer goes away and you get a goodbye with how long you were there. */
  static long endVisit(Context c, boolean auto) {
    SharedPreferences p = prefs(c);
    String v = visit(c); if (v.isEmpty()) return 0;
    String[] a = v.split("\\|");
    long now = System.currentTimeMillis(), start = Long.parseLong(a[1]), dur = now - start;
    Notify.nm(c).cancel(N_TIMER);
    JSONArray log; try { log = new JSONArray(p.getString("visits", "[]")); } catch (Exception e) { log = new JSONArray(); }
    try { log.put(new JSONObject().put("gym", a[0]).put("start", start).put("end", now)); } catch (Exception e) {}
    while (log.length() > 60) log.remove(0);
    p.edit().remove("visit").putString("lastVisit", a[0] + "|" + start + "|" + now).putString("visits", log.toString()).apply();
    JSONObject s = state(c);
    String name = gymName(s, a[0]);
    if (s.optBoolean("active")) notify(c, 301, Txt.t(c, "Done at {0}?", name), Txt.t(c, "You were there for {0}. Your workout is still open: tap to finish and save it.", fmt(dur)), "leave:" + a[0]);
    else if (auto && dur >= MIN_VISIT) notify(c, N_BYE, Txt.t(c, "Nice work!"), Txt.t(c, "{0} at {1}. Have a good rest, eat well and sleep well.", fmt(dur), name), "bye:" + a[0]);
    return dur;
  }

  static String fmt(long ms) {
    long m = Math.max(1, Math.round(ms / 60000.0)), h = m / 60;
    return h > 0 ? h + " h " + (m % 60) + " min" : m + " min";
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
