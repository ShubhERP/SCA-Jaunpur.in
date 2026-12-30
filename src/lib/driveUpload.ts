const BRIDGE_STORAGE_KEY = 'sca_admin_drive_bridge_v1';

export interface DriveBridgeConfig {
  googleAppsScriptUrl: string;
  driveArchiveFolderUrl: string;
  notificationEmail?: string;
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const pathMatch = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/.exec(trimmed);
  if (pathMatch) return pathMatch[1];
  const openMatch = /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/.exec(
    trimmed
  );
  if (openMatch) return openMatch[1];
  return null;
}

/**
 * Converts Google Drive share links (e.g. /file/d/ID/view) into a direct high-res image URL
 * so pasted Drive photo links render cleanly inside <img> tags.
 */
export function normalizeDriveImageUrl(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (trimmed.includes('drive.google.com/thumbnail?')) return trimmed;
  const fileId = extractGoogleDriveFileId(trimmed);
  if (fileId && !trimmed.includes('/folders/')) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
  }
  return trimmed;
}

export function saveDriveBridgeConfig(config: DriveBridgeConfig): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function getSavedDriveBridgeConfig(): DriveBridgeConfig {
  try {
    if (typeof window === 'undefined') {
      return { googleAppsScriptUrl: '', driveArchiveFolderUrl: '', notificationEmail: '' };
    }
    const raw = window.localStorage.getItem(BRIDGE_STORAGE_KEY);
    if (!raw) return { googleAppsScriptUrl: '', driveArchiveFolderUrl: '', notificationEmail: '' };
    const parsed = JSON.parse(raw) as Partial<DriveBridgeConfig>;
    return {
      googleAppsScriptUrl:
        typeof parsed.googleAppsScriptUrl === 'string' ? parsed.googleAppsScriptUrl.trim() : '',
      driveArchiveFolderUrl:
        typeof parsed.driveArchiveFolderUrl === 'string' ? parsed.driveArchiveFolderUrl.trim() : '',
      notificationEmail:
        typeof parsed.notificationEmail === 'string' ? parsed.notificationEmail.trim() : '',
    };
  } catch {
    return { googleAppsScriptUrl: '', driveArchiveFolderUrl: '', notificationEmail: '' };
  }
}

export function parseDataUrl(dataUrl: string): { mimeType: string; base64: string; ext: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl
  );
  if (!match) {
    throw new Error('Only PNG, JPEG, WebP images and PDF documents are supported.');
  }
  const rawMime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const ext =
    rawMime === 'application/pdf'
      ? 'pdf'
      : rawMime === 'image/png'
      ? 'png'
      : rawMime === 'image/webp'
      ? 'webp'
      : 'jpg';
  return { mimeType: rawMime, base64: match[2], ext };
}

export interface DriveUploadResult {
  url: string;
  viewUrl?: string;
  fileId?: string;
  storage: 'google_drive' | 'local';
  warning?: string;
}

/**
 * Uploads an image or PDF directly from the browser to the user's Google Drive folder
 * via their deployed Google Apps Script Web App URL (works on static Cloudflare Pages too).
 */
export async function uploadFileViaAppsScriptBrowser(opts: {
  appsScriptUrl: string;
  driveArchiveFolderUrl?: string;
  dataUrl: string;
  prefix: string;
  category: 'gallery' | 'branding' | 'disclosure_pdf' | 'tc_file';
}): Promise<DriveUploadResult> {
  const webhook = opts.appsScriptUrl.trim();
  if (!webhook || !webhook.startsWith('https://script.google.com/')) {
    throw new Error(
      'Google Apps Script Web App URL is not configured in Admin Panel -> Drive Sync & ERP.'
    );
  }
  const { mimeType, base64, ext } = parseDataUrl(opts.dataUrl);
  const safePrefix = opts.prefix.replace(/[^a-z0-9_-]/gi, '').slice(0, 28) || 'sca_file';
  const fileName = `${safePrefix}_${Date.now()}.${ext}`;

  // Use text/plain to prevent CORS preflight OPTIONS requests on Google Apps Script Web Apps
  const res = await fetch(webhook, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      school: "Suprabhat Children's Academy",
      affiliationNo: '2133192',
      eventType: 'UPLOAD_DRIVE_FILE',
      driveArchiveFolderUrl: (opts.driveArchiveFolderUrl || '').trim(),
      payload: {
        fileName,
        mimeType,
        base64,
        category: opts.category,
      },
    }),
  });

  const text = (await res.text()).trim();
  if (text.startsWith('<')) {
    throw new Error(
      'Google Drive upload needs updated Code.gs deployed with "Who has access: Anyone" (New Version).'
    );
  }
  const parsed = JSON.parse(text) as {
    ok?: boolean;
    url?: string;
    viewUrl?: string;
    fileId?: string;
    error?: string;
  };
  if (!parsed.ok || !parsed.url) {
    throw new Error(
      parsed.error ||
        'Apps Script did not return a Google Drive file URL. Paste the latest Code.gs, run authorizePermissionsAndTest once, and Deploy a New Version.'
    );
  }
  return {
    url: parsed.url,
    viewUrl: parsed.viewUrl,
    fileId: parsed.fileId,
    storage: 'google_drive',
  };
}
