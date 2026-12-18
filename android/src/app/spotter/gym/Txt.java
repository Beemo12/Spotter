package app.spotter.gym;

import android.content.Context;
import org.json.JSONObject;

/** Notification texts in the app's language. The app sends a small table of
 *  English text -> translation when it starts (see i18n.js, NATIVE_TXT);
 *  anything missing stays English. {0}, {1}… are filled in here. */
final class Txt {
  private static final String PREFS = "spotter_txt";

  static void set(Context c, String json) {
    c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("map", json == null ? "{}" : json).apply();
  }

  static String t(Context c, String en, Object... args) {
    String s = en;
    try { s = new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("map", "{}")).optString(en, en); } catch (Exception e) {}
    for (int i = 0; i < args.length; i++) s = s.replace("{" + i + "}", String.valueOf(args[i]));
    return s;
  }
}
