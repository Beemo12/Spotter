package app.spotter.gym;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

/* Health Connect (built into Android 14 and newer): saves each workout as a strength training
   session, so it shows up in Samsung Health, Google Fit, Fitbit and other apps that read it.
   Written with reflection so the app still builds against an older android.jar and runs on
   older phones, where this simply reports "unsupported". Each workout has a fixed id, so
   sending it again updates it instead of making a copy. Spotter only writes, never reads. */
class Health {
  static final String PERM = "android.permission.health.WRITE_EXERCISE";
  static final String STEPS = "android.permission.health.READ_STEPS";

  static Object manager(Context c) throws Exception {
    return c.getSystemService(Class.forName("android.health.connect.HealthConnectManager"));
  }
  static boolean supported(Context c) {
    if (Build.VERSION.SDK_INT < 34) return false;
    try { return manager(c) != null; } catch (Throwable t) { return false; }
  }
  static String status(Context c) {
    if (!supported(c)) return "unsupported";
    return c.checkSelfPermission(PERM) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
  }
  static String stepsStatus(Context c) {
    if (!supported(c)) return "unsupported";
    return c.checkSelfPermission(STEPS) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
  }

  /* Steps per day for the last `days` days (today included), local midnight to midnight.
     Health Connect merges steps from Samsung Health, Google Fit, a watch and so on without
     counting them twice. Answers window.onSteps([{d:"2026-12-03", n:6214}, ...]). */
  static void steps(final MainActivity a, final int days) {
    new Thread(new Runnable() { public void run() {
      try {
        if (!"granted".equals(stepsStatus(a))) { a.js("window.onSteps && onSteps(null)"); return; }
        final Class<?> tirfB = Class.forName("android.health.connect.TimeInstantRangeFilter$Builder");
        final Class<?> trf = Class.forName("android.health.connect.TimeRangeFilter");
        final Class<?> reqB = Class.forName("android.health.connect.AggregateRecordsRequest$Builder");
        final Class<?> aggT = Class.forName("android.health.connect.datatypes.AggregationType");
        final Object total = Class.forName("android.health.connect.datatypes.StepsRecord").getField("STEPS_COUNT_TOTAL").get(null);
        final Class<?> outcome = Class.forName("android.os.OutcomeReceiver");
        final Object mgr = manager(a);
        final Method agg = mgr.getClass().getMethod("aggregate", Class.forName("android.health.connect.AggregateRecordsRequest"), Executor.class, outcome);
        final Executor now = new Executor() { public void execute(Runnable r) { r.run(); } };
        final java.time.ZoneId zone = java.time.ZoneId.systemDefault();
        final java.time.LocalDate today = java.time.LocalDate.now(zone);
        final JSONArray out = new JSONArray();
        final int[] left = {days};
        for (int i = 0; i < days; i++) {
          final java.time.LocalDate day = today.minusDays(i);
          Instant start = day.atStartOfDay(zone).toInstant(), end = day.plusDays(1).atStartOfDay(zone).toInstant();
          Object fb = tirfB.getConstructor().newInstance();
          tirfB.getMethod("setStartTime", Instant.class).invoke(fb, start);
          tirfB.getMethod("setEndTime", Instant.class).invoke(fb, end);
          Object filter = tirfB.getMethod("build").invoke(fb);
          Object rb = reqB.getConstructor(trf).newInstance(filter);
          reqB.getMethod("addAggregationType", aggT).invoke(rb, total);
          Object req = reqB.getMethod("build").invoke(rb);
          Object cb = Proxy.newProxyInstance(outcome.getClassLoader(), new Class<?>[]{outcome}, new InvocationHandler() {
            public Object invoke(Object proxy, Method m, Object[] args) {
              String n = m.getName();
              if ("hashCode".equals(n)) return System.identityHashCode(proxy);
              if ("equals".equals(n)) return args != null && args.length > 0 && proxy == args[0];
              if ("toString".equals(n)) return "SpotterStepsCallback";
              synchronized (out) {
                try {
                  if ("onResult".equals(n) && args != null && args[0] != null) {
                    Object v = args[0].getClass().getMethod("get", aggT).invoke(args[0], total);
                    out.put(new JSONObject().put("d", day.toString()).put("n", v == null ? 0 : ((Number) v).longValue()));
                  }
                } catch (Throwable ignored) {}
                if (--left[0] == 0) a.js("window.onSteps && onSteps(" + out.toString() + ")");
              }
              return null;
            }
          });
          agg.invoke(mgr, req, now, cb);
        }
      } catch (Throwable t) {
        a.js("window.onSteps && onSteps(null)");
      }
    }}).start();
  }

  static void openSettings(Context c) {
    try {
      Intent i = new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS");
      i.putExtra("android.intent.extra.PACKAGE_NAME", c.getPackageName());
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      c.startActivity(i);
    } catch (Throwable t) {
      try { Intent i = new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(i); } catch (Throwable ignored) {}
    }
  }

  /* json: [{id, start, end, title, notes}] with times in milliseconds */
  static void write(final MainActivity a, final String json) {
    new Thread(new Runnable() { public void run() {
      try {
        if (!"granted".equals(status(a))) { a.js("window.onHealth && onHealth('denied', 0)"); return; }
        JSONArray arr = new JSONArray(json);
        Class<?> metaB = Class.forName("android.health.connect.datatypes.Metadata$Builder");
        Class<?> metaC = Class.forName("android.health.connect.datatypes.Metadata");
        Class<?> recB = Class.forName("android.health.connect.datatypes.ExerciseSessionRecord$Builder");
        int strength = Class.forName("android.health.connect.datatypes.ExerciseSessionType").getField("EXERCISE_SESSION_TYPE_STRENGTH_TRAINING").getInt(null);
        final List<Object> recs = new ArrayList<Object>();
        for (int i = 0; i < arr.length(); i++) {
          JSONObject o = arr.getJSONObject(i);
          long start = o.getLong("start"), end = Math.max(o.getLong("end"), start + 60000);
          Object mb = metaB.getConstructor().newInstance();
          metaB.getMethod("setClientRecordId", String.class).invoke(mb, "spotter-" + o.getString("id"));
          Object meta = metaB.getMethod("build").invoke(mb);
          Object rb = recB.getConstructor(metaC, Instant.class, Instant.class, int.class).newInstance(meta, Instant.ofEpochMilli(start), Instant.ofEpochMilli(end), strength);
          recB.getMethod("setTitle", CharSequence.class).invoke(rb, o.optString("title", "Strength training"));
          String notes = o.optString("notes", "");
          if (notes.length() > 0) recB.getMethod("setNotes", CharSequence.class).invoke(rb, notes);
          recs.add(recB.getMethod("build").invoke(rb));
        }
        if (recs.isEmpty()) return;
        Class<?> outcome = Class.forName("android.os.OutcomeReceiver");
        Object cb = Proxy.newProxyInstance(outcome.getClassLoader(), new Class<?>[]{outcome}, new InvocationHandler() {
          public Object invoke(Object proxy, Method m, Object[] args) {
            String n = m.getName();
            if ("onResult".equals(n)) a.js("window.onHealth && onHealth('ok', " + recs.size() + ")");
            else if ("onError".equals(n)) a.js("window.onHealth && onHealth('error', 0, " + JSONObject.quote(String.valueOf(args != null && args.length > 0 ? args[0] : "")) + ")");
            else if ("hashCode".equals(n)) return System.identityHashCode(proxy);
            else if ("equals".equals(n)) return args != null && args.length > 0 && proxy == args[0];
            else if ("toString".equals(n)) return "SpotterHealthCallback";
            return null;
          }
        });
        Executor now = new Executor() { public void execute(Runnable r) { r.run(); } };
        Object mgr = manager(a);
        mgr.getClass().getMethod("insertRecords", List.class, Executor.class, outcome).invoke(mgr, recs, now, cb);
      } catch (Throwable t) {
        Throwable c = t.getCause() != null ? t.getCause() : t;
        a.js("window.onHealth && onHealth('error', 0, " + JSONObject.quote(String.valueOf(c)) + ")");
      }
    }}).start();
  }
}
