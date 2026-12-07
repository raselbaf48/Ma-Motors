import React, { useEffect, useMemo, useState } from 'react';
import { Download, Monitor, Smartphone } from 'lucide-react';

// Smart app-download block (same system as OfficeMate): Android visitors
// get the APK, desktop visitors get the real Windows installer, iPhone
// visitors get the Add-to-Home-Screen hint. Hidden inside the native
// Android app, the Windows (Wails) app, an installed PWA, and on devices
// where the Android app is already installed (getInstalledRelatedApps,
// verified through /.well-known/assetlinks.json).
export const AppDownloadBlock: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [appInstalled, setAppInstalled] = useState(false);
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

  const isStandalonePwa =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as unknown as Record<string, unknown>).standalone === true);
  const isWailsShell =
    typeof window !== 'undefined' &&
    ('wails' in window ||
      'go' in window ||
      !!(window as unknown as { chrome?: { webview?: unknown } }).chrome
        ?.webview);
  const isNativeShell =
    typeof window !== 'undefined' && 'Capacitor' in window;

  const showBlock = !isNativeShell && !isWailsShell && !isStandalonePwa && !appInstalled;

  const btnClass =
    'w-full py-3 px-4 rounded-xl bg-slate-900 border border-cyan-500/35 hover:bg-cyan-500/10 text-cyan-300 font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-colors';

  return (
    <div className={compact ? 'space-y-2' : 'mt-7 pt-5 border-t border-slate-800/80 space-y-2'}>
      {showBlock ? (
        <>
          {downloadPlatform === 'android' ? (
            <a href="/MaMotors.apk" download className={btnClass}>
              <Smartphone className="w-4 h-4" />
              <span>Download Android App</span>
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
              <span>Get the iPhone App</span>
              <Download className="w-4 h-4" />
            </button>
          ) : (
            <a href="/MaMotors-Setup.exe" download className={btnClass}>
              <Monitor className="w-4 h-4" />
              <span>Download PC App</span>
              <Download className="w-4 h-4" />
            </a>
          )}
          <p className="text-center text-[11px] text-slate-500">
            {downloadHint ||
              (downloadPlatform === 'desktop'
                ? 'Get the Ma Motors program for this computer — it installs with a desktop shortcut.'
                : 'Get Ma Motors on your phone — same account, same showroom data.')}
          </p>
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
