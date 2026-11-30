#!/usr/bin/env python3
"""
Creates a platform build of Spotter from the single source file app/index.html.

    python3 tools/platform_patch.py android android/build/assets/index.html
    python3 tools/platform_patch.py ios     ios/Spotter/web/index.html
    python3 tools/platform_patch.py pwa     dist/index.html

The web app is the same everywhere. These small patches only connect it to each platform:
  android  native bridge (vibration, keep-awake, clipboard), back button, barcode library
  ios      the same bridge (window.Android is provided by the Swift app), Files app wording
  pwa      install-to-home-screen manifest and offline service worker for GitHub Pages
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'app', 'index.html')


def patch(html, mode):
    def rep(old, new):
        nonlocal html
        if html.count(old) != 1:
            sys.exit(f'Patch target not found exactly once ({html.count(old)}x): {old[:70]!r}')
        html = html.replace(old, new)

    if mode in ('android', 'ios'):
        rep("function applyTheme(){ const r = document.documentElement; if (S.settings.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.settings.theme); }",
            """function applyTheme(){
  const r = document.documentElement; let t = S.settings.theme;
  if (t === 'auto' && window.Android) t = Android.isDark() ? 'dark' : 'light';
  if (t === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
  if (window.Android) try { Android.setBars(t === 'dark'); } catch(e) {}
}
window.spotterBack = function(){
  if (UI.story){ closeStory(); return true; }
  if (UI.sheet){ closeSheet(); render(); return true; }
  if (UI.wiz && UI.wiz.i > (UI.wiz.edit ? 1 : 0)){ ACT.wzback(); return true; }
  if (UI.wiz && UI.wiz.edit){ UI.wiz = null; render(); return true; }
  if (UI.tab === 'photos'){ lockVault(); UI.tab = 'progress'; render(); window.scrollTo(0, 0); return true; }
  if (UI.tab === 'review'){ UI.tab = 'profile'; render(); window.scrollTo(0, 0); return true; }
  if (UI.tab === 'checkin'){ UI.tab = UI.ckFrom === 'review' ? 'review' : 'today'; render(); window.scrollTo(0, 0); return true; }
  if (UI.tab === 'profileedit'){ UI.tab = UI.peFrom === 'profile' ? 'profile' : 'settings'; render(); window.scrollTo(0, 0); return true; }
  if (['lib','settings','notes','learn','supps'].includes(UI.tab)){ UI.tab = 'more'; render(); window.scrollTo(0, 0); return true; }
  if (!UI.wiz && UI.tab !== 'today'){ UI.tab = 'today'; render(); window.scrollTo(0, 0); return true; }
  return false;
};""")
        rep("function restDone(){ if (S.settings.vibrate && navigator.vibrate)",
            "function restDone(){ if (S.settings.vibrate && window.Android){ try { Android.vibrate(450); } catch(e) {} return; } if (S.settings.vibrate && navigator.vibrate)")
        rep("async function requestWake(){ try {",
            "async function requestWake(){ if (window.Android){ if (S.active) Android.keepAwake(true); return; } try {")
        rep("function releaseWake(){ try {",
            "function releaseWake(){ if (window.Android){ Android.keepAwake(false); return; } try {")
        rep("    const box = $('#exbox');\n",
            "    const box = $('#exbox');\n    if (window.Android){ Android.copy(box.value); toast('Backup copied'); return; }\n")
        rep("Everything is saved only in this browser on this phone. Clearing your browser data deletes it, so make a backup now and then.",
            "Everything is saved only on this phone. Uninstalling Spotter deletes it, so make a backup now and then.")

    if mode == 'android':
        rep("<script>\n'use strict';", "<script src=\"zxing.min.js\"></script>\n<script>\n'use strict';")

    if mode == 'ios':
        rep("Spotter saves a backup to <b>Downloads/Spotter</b> once a day",
            "Spotter saves a backup in the <b>Files app, under On My iPhone › Spotter › Backups</b>, once a day")
        rep("toast(ok ? `Saved to Downloads/Spotter`", "toast(ok ? `Saved to Files › Spotter`")

    if mode == 'pwa':
        rep("<title>Spotter</title>", """<meta name="theme-color" content="#1F4FD1">
<meta name="description" content="A private, offline gym coach: plans your week, progresses every set, tracks food, sleep and strength. No account, no ads.">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Spotter">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<title>Spotter</title>""")
        rep("</body>", """<script>
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
</script>
</body>""")
    return html


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in ('android', 'ios', 'pwa'):
        sys.exit(__doc__)
    mode, dst = sys.argv[1], sys.argv[2]
    html = patch(open(SRC, encoding='utf-8').read(), mode)
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    open(dst, 'w', encoding='utf-8').write(html)
    print(f'{mode}: wrote {dst}')


if __name__ == '__main__':
    main()
