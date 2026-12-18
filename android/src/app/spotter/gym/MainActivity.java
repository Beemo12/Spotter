package app.spotter.gym;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/**
 * Spotter runs as a web app inside a WebView. This activity hosts it and gives it a small
 * native "Android" bridge for things a web page can't do on its own: notifications, vibration,
 * keeping the screen on, blocking screenshots, backups to Downloads and barcode lookups.
 */
public class MainActivity extends Activity {
  static boolean visible = false;
  static final int REQ_FILE = 11, REQ_CAM = 12, REQ_NOTIF = 13, REQ_LOC = 14, REQ_BG = 15, REQ_HC = 16, REQ_STEPS = 17;
  boolean pendingHcPrivacy = false;
  android.widget.FrameLayout root;
  String pendingGeo = null;
  private WebView web;
  private ValueCallback<Uri[]> fileCb;
  private PermissionRequest pendingPerm;
  private boolean askedNotify = false;
  long restEnd = 0; String restText = "";

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    Notify.channels(this);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setAllowFileAccess(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
        if (url.startsWith("file:")) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) {}
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(final PermissionRequest r) {
        runOnUiThread(new Runnable() { public void run() {
          if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
          else { pendingPerm = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM); }
        }});
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (fileCb != null) fileCb.onReceiveValue(null);
        fileCb = cb;
        try { startActivityForResult(p.createIntent(), REQ_FILE); }
        catch (Exception e) { fileCb = null; return false; }
        return true;
      }
    });
    web.addJavascriptInterface(new Bridge(), "Android");
    // Android 15+ draws apps edge to edge: the WebView sits inside a frame that pads it clear of the
    // status bar, navigation bar, notch and keyboard, and the frame's colour shows behind the bars.
    root = new android.widget.FrameLayout(this);
    root.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public android.view.WindowInsets onApplyWindowInsets(View v, android.view.WindowInsets in) {
        v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
        return in.consumeSystemWindowInsets();
      }
    });
    setContentView(root);
    setBars(isDark());
    registerBack();
    pendingGeo = getIntent() != null ? getIntent().getStringExtra("geo") : null;
    pendingHcPrivacy = getIntent() != null && "android.intent.action.VIEW_PERMISSION_USAGE".equals(getIntent().getAction());
    if (state != null) web.restoreState(state); else web.loadUrl("file:///android_asset/index.html");
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i); setIntent(i);
    String g = i.getStringExtra("geo");
    if (g != null) js("window.onGeo && onGeo(" + JSONObject.quote(g) + ")");
    if ("android.intent.action.VIEW_PERMISSION_USAGE".equals(i.getAction())) js("window.onHealthPrivacy && onHealthPrivacy()");
  }

  @Override protected void onResume() { super.onResume(); visible = true; Notify.cancel(this, Notify.ID_ONGOING); }
  @Override protected void onPause() {
    super.onPause(); visible = false;
    if (restEnd > System.currentTimeMillis()) Notify.ongoing(this, restEnd, restText);
  }
  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    super.onActivityResult(req, res, data);
    if (req == REQ_FILE && fileCb != null) { fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); fileCb = null; }
  }

  @Override public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
    if (req == REQ_STEPS) { js("window.onStepsPerm && onStepsPerm('" + Health.stepsStatus(this) + "')"); return; }
    if (req == REQ_HC) { js("window.onHealthPerm && onHealthPerm('" + Health.status(this) + "')"); return; }
    if (req == REQ_LOC || req == REQ_BG) { Geo.registerAll(this); js("window.onGeoPerm && onGeoPerm('" + Geo.status(this) + "')"); return; }
    if (req == REQ_CAM && pendingPerm != null) {
      if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) pendingPerm.grant(pendingPerm.getResources()); else pendingPerm.deny();
      pendingPerm = null;
    }
  }

  @Override public void onConfigurationChanged(Configuration c) {
    super.onConfigurationChanged(c);
    web.evaluateJavascript("window.applyTheme && applyTheme()", null);
  }

  @Override public void onBackPressed() { goBack(); }
  void goBack() {
    web.evaluateJavascript("window.spotterBack ? spotterBack() : false", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
    });
  }
  /* Android 13+ (and always from Android 16): back gestures go to an OnBackInvokedCallback, not onBackPressed.
     Done with reflection so the app still builds against an older android.jar. */
  void registerBack() {
    if (Build.VERSION.SDK_INT < 33) return;
    try {
      Class<?> cbc = Class.forName("android.window.OnBackInvokedCallback");
      Object cb = java.lang.reflect.Proxy.newProxyInstance(cbc.getClassLoader(), new Class<?>[]{cbc}, new java.lang.reflect.InvocationHandler() {
        public Object invoke(Object proxy, java.lang.reflect.Method m, Object[] a) {
          String n = m.getName();
          if ("onBackInvoked".equals(n)) runOnUiThread(new Runnable() { public void run() { goBack(); } });
          else if ("hashCode".equals(n)) return System.identityHashCode(proxy);
          else if ("equals".equals(n)) return a != null && a.length > 0 && proxy == a[0];
          else if ("toString".equals(n)) return "SpotterBack";
          return null;
        }
      });
      Object disp = getClass().getMethod("getOnBackInvokedDispatcher").invoke(this);
      disp.getClass().getMethod("registerOnBackInvokedCallback", int.class, cbc).invoke(disp, 0, cb);
    } catch (Throwable t) {}
  }

  boolean isDark() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }

  void setBars(boolean dark) { paintBars(dark ? 0xFF0B0C0E : 0xFFF3F4F0, dark); }
  /** Bar colour (Android 14 and older) and the frame behind the see-through bars (Android 15+), with dark or light icons. */
  void paintBars(int c, boolean dark) {
    if (root != null) root.setBackgroundColor(c);
    getWindow().setStatusBarColor(c);
    getWindow().setNavigationBarColor(c);
    getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : (View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10));
    if (Build.VERSION.SDK_INT >= 30) try {
      Object ic = getWindow().getClass().getMethod("getInsetsController").invoke(getWindow());
      int light = 8 | 16; // APPEARANCE_LIGHT_STATUS_BARS | APPEARANCE_LIGHT_NAVIGATION_BARS
      ic.getClass().getMethod("setSystemBarsAppearance", int.class, int.class).invoke(ic, dark ? 0 : light, light);
    } catch (Throwable t) {}
  }

  void js(final String code) { runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(code, null); } }); }

  /** Methods the web app can call as window.Android.methodName(...). */
  class Bridge {
    @JavascriptInterface public void vibrate(int ms) {
      try { Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE); if (v != null) v.vibrate(ms); } catch (Exception e) {}
    }
    @JavascriptInterface public void keepAwake(final boolean on) {
      runOnUiThread(new Runnable() { public void run() {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      }});
    }
    @JavascriptInterface public void setSecure(final boolean on) {
      runOnUiThread(new Runnable() { public void run() {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
      }});
    }
    @JavascriptInterface public void setTexts(String json) { Txt.set(MainActivity.this, json); }
    @JavascriptInterface public boolean isDark() { return MainActivity.this.isDark(); }
    @JavascriptInterface public void setBars(final boolean dark) {
      runOnUiThread(new Runnable() { public void run() { MainActivity.this.setBars(dark); } });
    }
    @JavascriptInterface public void copy(String text) {
      ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
      if (c != null) c.setPrimaryClip(ClipData.newPlainText("Spotter", text));
    }
    @JavascriptInterface public void askNotify() {
      if (askedNotify || Build.VERSION.SDK_INT < 33) return;
      askedNotify = true;
      if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
    }
    @JavascriptInterface public String hcStatus() { return Health.status(MainActivity.this); }
    @JavascriptInterface public void hcAsk() {
      if (Health.supported(MainActivity.this)) requestPermissions(new String[]{Health.PERM}, REQ_HC);
      else js("window.onHealthPerm && onHealthPerm('unsupported')");
    }
    @JavascriptInterface public String stepsStatus() { return Health.stepsStatus(MainActivity.this); }
    @JavascriptInterface public void stepsAsk() {
      if (Health.supported(MainActivity.this)) requestPermissions(new String[]{Health.STEPS}, REQ_STEPS);
      else js("window.onStepsPerm && onStepsPerm('unsupported')");
    }
    @JavascriptInterface public void stepsRead(int days) { Health.steps(MainActivity.this, Math.max(1, Math.min(31, days))); }
    @JavascriptInterface public void hcOpen() { Health.openSettings(MainActivity.this); }
    @JavascriptInterface public void hcWrite(String json) { Health.write(MainActivity.this, json); }
    @JavascriptInterface public boolean hcPrivacyTake() { boolean b = pendingHcPrivacy; pendingHcPrivacy = false; return b; }
    @JavascriptInterface public String geoVisit() { return Geo.visit(MainActivity.this); }
    @JavascriptInterface public void geoVisitStart(String id) { Geo.startVisit(MainActivity.this, id); }
    @JavascriptInterface public String geoVisitEnd() { return String.valueOf(Geo.endVisit(MainActivity.this, false)); }
    @JavascriptInterface public String geoVisits() { return Geo.prefs(MainActivity.this).getString("visits", "[]"); }
    @JavascriptInterface public void geoSet(String json) { Geo.set(MainActivity.this, json); }
    @JavascriptInterface public String geoStatus() { return Geo.status(MainActivity.this); }
    @JavascriptInterface public void geoAsk() {
      if (Geo.hasFine(MainActivity.this)) { js("window.onGeoPerm && onGeoPerm('" + Geo.status(MainActivity.this) + "')"); return; }
      requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, REQ_LOC);
    }
    @JavascriptInterface public void geoAskBackground() {
      if (Build.VERSION.SDK_INT < 29 || Geo.hasBackground(MainActivity.this)) { js("window.onGeoPerm && onGeoPerm('" + Geo.status(MainActivity.this) + "')"); return; }
      requestPermissions(new String[]{"android.permission.ACCESS_BACKGROUND_LOCATION"}, REQ_BG);
    }
    @JavascriptInterface public void geoHere() { runOnUiThread(new Runnable() { public void run() { Geo.here(MainActivity.this); } }); }
    @JavascriptInterface public String geoLast() { return Geo.prefs(MainActivity.this).getString("last", ""); }
    @JavascriptInterface public String geoTake() { String g = pendingGeo; pendingGeo = null; return g == null ? "" : g; }
    @JavascriptInterface public void scheduleRest(String end, String text) {
      try { restEnd = Long.parseLong(end); } catch (Exception e) { return; }
      restText = text == null ? "" : text;
      Notify.schedule(MainActivity.this, restEnd, restText);
    }
    @JavascriptInterface public void scheduleDaily(int id, String supp, int hour, int minute, int days, String title, String text) {
      Reminders.save(MainActivity.this, id, supp, hour, minute, days, title, text);
    }
    @JavascriptInterface public void cancelDaily(int id) { Reminders.remove(MainActivity.this, id); }
    @JavascriptInterface public void suppTaken(String supp, String date) { Reminders.taken(MainActivity.this, supp, date); }
    /** Colours the status and navigation bars to match the theme the user picked. */
    @JavascriptInterface public void setBarColor(final String hex, final boolean dark) {
      runOnUiThread(new Runnable() { public void run() {
        try {
          paintBars(android.graphics.Color.parseColor(hex), dark);
        } catch (Exception e) {}
      } });
    }
    @JavascriptInterface public void cancelRest() {
      restEnd = 0;
      Notify.cancelAlarm(MainActivity.this);
      Notify.cancel(MainActivity.this, Notify.ID_ONGOING);
    }
    /* Share a recap picture (PNG as base64) through Android's share sheet: Instagram story, WhatsApp, Snapchat... */
    @JavascriptInterface public void shareImage(final String b64, final String text) {
      new Thread(new Runnable() { public void run() {
        try {
          java.io.File dir = ShareProvider.dir(MainActivity.this);
          java.io.File[] old = dir.listFiles(); if (old != null) for (java.io.File f : old) f.delete();
          String name = "spotter-recap-" + System.currentTimeMillis() + ".png";
          java.io.FileOutputStream out = new java.io.FileOutputStream(new java.io.File(dir, name));
          out.write(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); out.close();
          final android.net.Uri uri = ShareProvider.uriFor(name);
          runOnUiThread(new Runnable() { public void run() {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("image/png");
            i.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && text.length() > 0) i.putExtra(Intent.EXTRA_TEXT, text);
            i.setClipData(android.content.ClipData.newRawUri("Spotter recap", uri));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(i, "Share your recap");
            ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(ch);
          }});
        } catch (Throwable t) { js("window.toast && toast('Couldn’t share the picture.')"); }
      }}).start();
    }
    @JavascriptInterface public void saveBackup(final String json, final String name) {
      new Thread(new Runnable() { public void run() {
        boolean ok = Backup.save(MainActivity.this, name, json);
        js("window.onBackupSaved && onBackupSaved(" + ok + "," + JSONObject.quote(name) + ")");
      }}).start();
    }
    @JavascriptInterface public void lookupBarcode(final String raw) {
      final String code = raw == null ? "" : raw.replaceAll("[^0-9]", "");
      new Thread(new Runnable() { public void run() {
        String body = "";
        try {
          URL u = new URL("https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=product_name,brands,nutriments,serving_quantity");
          HttpURLConnection c = (HttpURLConnection) u.openConnection();
          c.setConnectTimeout(10000); c.setReadTimeout(10000);
          c.setRequestProperty("User-Agent", "Spotter/2.0 (Android; personal gym app)");
          BufferedReader r = new BufferedReader(new InputStreamReader(c.getResponseCode() < 400 ? c.getInputStream() : c.getErrorStream(), "UTF-8"));
          StringBuilder sb = new StringBuilder(); String line;
          while ((line = r.readLine()) != null) sb.append(line);
          r.close(); body = sb.toString();
        } catch (Exception e) { body = ""; }
        js("window.onBarcode && onBarcode(" + JSONObject.quote(code) + "," + JSONObject.quote(body) + ")");
      }}).start();
    }
  }
}
