import React, { useEffect, useMemo, useState } from 'react';
import { Download, Monitor, Smartphone } from 'lucide-react';

// Smart app-install block (same system as OfficeMate/CAFE-UAV): Android
// visitors get the APK, desktop visitors get the real Windows installer,
// iPhone visitors get the Add-to-Home-Screen hint. Shown in the browser
// tab and inside the installed PWA alike; hidden only inside the native
// Android app, the Windows (Wails) app, and on devices where the Android
// app is already installed (getInstalledRelatedApps, verified through
// /.well-known/assetlinks.json) — user rule 2026-12-15.
// Fallback for getInstalledRelatedApps silently failing (old cached PWA
// manifest / non-Chrome): once Install is tapped in this browser/PWA, the
// button hides immediately and on every later open (CAFE-UAV pattern).
// Refinement 2026-12-15: localStorage alone didn't stick on the user's
// device (CAFE-UAV reinstall), so the flag is also kept in a 1-year
// cookie and either store hides the button; a small manual hide link
// covers devices where the app was installed without tapping here.
const INSTALL_TAPPED_KEY = 'ma_motors_install_tapped_v1';

export const AppDownloadBlock: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [appInstalled, setAppInstalled] = useState(false);
  const [installTapped, setInstallTapped] = useState<boolean>(() => {
    try {
      return (
        window.localStorage.getItem(INSTALL_TAPPED_KEY) === '1' ||
        document.cookie.includes(`${INSTALL_TAPPED_KEY}=1`)
      );
    } catch {
      return false;
    }
  });
  const markInstallTapped = () => {
    try {
      window.localStorage.setItem(INSTALL_TAPPED_KEY, '1');
      document.cookie = `${INSTALL_TAPPED_KEY}=1; max-age=31536000; path=/; SameSite=Lax`;
    } catch {}
    setInstallTapped(true);
  };
  const [downloadHint, setDownloadHint] = useState('');
  const [appVersionLabel, setAppVersionLabel] = useState('');

  useEffect(() => {
    const onInstalled = () => setAppInstalled(true);
    window.addEventListener('mm-app-installed', onInstalled);
    return () => window.removeEventListener('mm-app-installed', onInstalled);
  }, []);

  useEffect(() => {
    const nav = navigator as unknown as {
      getInstalledRelatedApps?: () => Promise<Array<{ id?: string }>>;
    };
    if (typeof nav.getInstalledRelatedApps !== 'function') return;
    void nav
      .getInstalledRelatedApps()
      .then((apps) => {
        if (apps?.some((a) => a.id === 'baf.mamotors.app')) {
          setAppInstalled(true);
        }
      })
      .catch(() => {});
  }, []);

  // Version label: inside the Android app show the installed version (from
  // the native bridge); on the web show the latest published version.
  useEffect(() => {
    const bridge = (
      window as unknown as {
        MaMotorsDownloader?: {
          getVersionName?: () => string;
          getVersionCode?: () => number;
        };
      }
    ).MaMotorsDownloader;
    try {
      const name = bridge?.getVersionName?.();
      if (name) {
        setAppVersionLabel(`App Version ${name}`);
        return;
      }
      const code = bridge?.getVersionCode?.();
      if (code) {
        setAppVersionLabel(`App Version ${code}`);
        return;
      }
    } catch {
      // fall through to the published version
    }
    void fetch(`/app-version.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((info: { versionName?: string } | null) => {
        if (info?.versionName) setAppVersionLabel(`Version ${info.versionName}`);
      })
      .catch(() => {});
  }, []);

  const downloadPlatform = useMemo<'android' | 'ios' | 'desktop'>(() => {
    if (typeof navigator === 'undefined') return 'desktop';
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    return 'desktop';
  }, []);

  const isWailsShell =
    typeof window !== 'undefined' &&
    ('wails' in window ||
      'go' in window ||
      !!(window as unknown as { chrome?: { webview?: unknown } }).chrome
        ?.webview);
  // NOTE: never test `'Capacitor' in window` — if the web bundle ever
  // imports @capacitor/core it sets window.Capacitor on the plain web
  // too and would hide the button everywhere (CAFE-UAV lesson
  // 2026-12-15). Only the native bridge / a true native platform counts.
  const capacitorGlobal =
    typeof window !== 'undefined'
      ? (window as unknown as {
          Capacitor?: { isNativePlatform?: () => boolean; isNative?: boolean };
          MaMotorsDownloader?: unknown;
        })
      : undefined;
  const isNativeShell =
    typeof window !== 'undefined' &&
    (!!capacitorGlobal?.MaMotorsDownloader ||
      capacitorGlobal?.Capacitor?.isNativePlatform?.() === true ||
      capacitorGlobal?.Capacitor?.isNative === true);

  const showBlock = !isNativeShell && !isWailsShell && !appInstalled && !installTapped;
  // Manual hide link only inside the installed PWA — in a browser tab
  // auto-detect works, so no manual option there (user rule 2026-12-15).
  const isStandalonePwa =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches === true ||
      (navigator as unknown as { standalone?: boolean }).standalone === true);

  const btnClass =
    'w-full py-3 px-4 rounded-xl bg-slate-900 border border-cyan-500/35 hover:bg-cyan-500/10 text-cyan-300 font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-colors';

  return (
    <div className={compact ? 'space-y-2' : 'mt-7 pt-5 border-t border-slate-800/80 space-y-2'}>
      {showBlock ? (
        <>
          {downloadPlatform === 'android' ? (
            <a href="/MaMotors.apk" download onClick={markInstallTapped} className={btnClass}>
              <Smartphone className="w-4 h-4" />
              <span>Install Android App</span>
              <Download className="w-4 h-4" />
            </a>
          ) : downloadPlatform === 'ios' ? (
            <button
              type="button"
              onClick={() =>
                setDownloadHint(
                  'In Safari, tap the Share button, then "Add to Home Screen" — Ma Motors will appear on your phone like an app.',
                )
              }
              className={`${btnClass} cursor-pointer`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Install iPhone App</span>
              <Download className="w-4 h-4" />
            </button>
          ) : (
            <a href="/MaMotors-Setup.exe" download onClick={markInstallTapped} className={btnClass}>
              <Monitor className="w-4 h-4" />
              <span>Install PC App</span>
              <Download className="w-4 h-4" />
            </a>
          )}
          <p className="text-center text-[11px] text-slate-500">
            {downloadHint ||
              (downloadPlatform === 'desktop'
                ? 'Tap Install — the setup will download; open it to install Ma Motors with a desktop shortcut. Same account.'
                : 'Tap Install — the app will download; when it finishes, tap the download notification to install. Same account.')}
          </p>
          {isStandalonePwa ? (
            <button
              type="button"
              onClick={markInstallTapped}
              className="w-full text-center text-[11px] text-slate-500 underline underline-offset-2 cursor-pointer"
            >
              Already installed the app? Tap to hide this option
            </button>
          ) : null}
        </>
      ) : null}
      {appVersionLabel ? (
        <p className="text-center text-[11px] tracking-widest text-slate-500 uppercase">
          {appVersionLabel}
        </p>
      ) : null}
    </div>
  );
};
