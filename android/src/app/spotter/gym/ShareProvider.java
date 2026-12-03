package app.spotter.gym;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/* Hands a recap picture from Spotter's private cache to the app you share it with
   (Instagram, WhatsApp, Snapchat...). Read-only, one folder, and only for the app you picked. */
public class ShareProvider extends ContentProvider {
  static final String AUTH = "app.spotter.gym.share";
  static Uri uriFor(String name) { return Uri.parse("content://" + AUTH + "/" + name); }
  static File dir(android.content.Context c) { File d = new File(c.getCacheDir(), "share"); d.mkdirs(); return d; }
  private File file(Uri u) throws FileNotFoundException {
    String n = u.getLastPathSegment();
    if (n == null || n.contains("/") || n.contains("..")) throw new FileNotFoundException();
    File f = new File(dir(getContext()), n);
    if (!f.exists()) throw new FileNotFoundException();
    return f;
  }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return "image/png"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] proj, String sel, String[] args, String sort) {
    try {
      File f = file(u);
      MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
      c.addRow(new Object[]{f.getName(), f.length()});
      return c;
    } catch (FileNotFoundException e) { return null; }
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
