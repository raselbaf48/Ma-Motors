// File export helper — every export/download in the app must go through
// triggerFileDownload. Inside the Ma Motors Android app the WebView cannot
// save blob: downloads at all, so the file is handed to the native bridge
// (window.MaMotorsDownloader), which writes it to the phone's Downloads
// folder and shows a notification. A plain anchor download would silently
// fail in-app.

interface NativeDownloaderBridge {
  saveBase64File: (base64: string, filename: string, mimeType: string) => void;
}

function getNativeDownloader(): NativeDownloaderBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { MaMotorsDownloader?: NativeDownloaderBridge };
  return typeof w.MaMotorsDownloader?.saveBase64File === 'function'
    ? w.MaMotorsDownloader
    : null;
}

function isNativeAppShell(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  try {
    return w.Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function anchorDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// Keep a lightweight record of exports (name/date/size) so the user can see
// what was exported even if a download was missed. Metadata only — the app
// has no local file database.
function recordExport(filename: string, size: number): void {
  try {
    const key = 'mamotors_export_history';
    const prev = JSON.parse(localStorage.getItem(key) || '[]') as unknown[];
    prev.unshift({ filename, size, at: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(prev.slice(0, 50)));
  } catch {
    // History is best-effort; never break the export.
  }
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  recordExport(filename, blob.size);

  const nativeDownloader = getNativeDownloader();
  if (nativeDownloader) {
    void blobToBase64(blob)
      .then((base64) =>
        nativeDownloader.saveBase64File(
          base64,
          filename,
          blob.type || 'application/octet-stream',
        ),
      )
      .catch(() => anchorDownload(blob, filename));
    return;
  }

  // Old app shell without the bridge: the WebView would silently swallow a
  // normal download, so tell the user clearly instead.
  if (isNativeAppShell()) {
    window.alert(
      `"${filename}" could not be saved because this app version is old. ` +
        'Please install the latest Ma Motors app from the website.',
    );
    return;
  }

  anchorDownload(blob, filename);
}
