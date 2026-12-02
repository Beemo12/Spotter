package app.spotter.gym;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Writes backups to Downloads/Spotter (Android 10+) and keeps the newest 7. */
class Backup {
  static boolean save(Context c, String name, String json) {
    try {
      byte[] data = json.getBytes("UTF-8");
      if (Build.VERSION.SDK_INT >= 29) {
        ContentResolver cr = c.getContentResolver();
        Uri coll = Uri.parse("content://media/external/downloads");
        String rel = "Download/Spotter/";
        Uri target = null;
        Cursor q = cr.query(coll, new String[]{"_id"}, "_display_name=? AND relative_path=?", new String[]{name, rel}, null);
        if (q != null) { if (q.moveToFirst()) target = ContentUris.withAppendedId(coll, q.getLong(0)); q.close(); }
        if (target == null) {
          ContentValues v = new ContentValues();
          v.put("_display_name", name); v.put("mime_type", name.endsWith(".csv") ? "text/csv" : "application/json"); v.put("relative_path", rel);
          target = cr.insert(coll, v);
        }
        if (target == null) return false;
        OutputStream os = cr.openOutputStream(target, "wt");
        os.write(data); os.close();
        Cursor all = cr.query(coll, new String[]{"_id"}, "relative_path=? AND _display_name LIKE ?", new String[]{rel, "spotter-backup-%"}, "_display_name DESC");
        if (all != null) { int n = 0; while (all.moveToNext()) { if (++n > 7) cr.delete(ContentUris.withAppendedId(coll, all.getLong(0)), null, null); } all.close(); }
        return true;
      }
      File dir = new File(c.getExternalFilesDir(null), "backups"); dir.mkdirs();
      FileOutputStream f = new FileOutputStream(new File(dir, name)); f.write(data); f.close();
      return true;
    } catch (Exception e) { return false; }
  }
}
