export const UPLOAD_SIZE_OPTIONS = [500, 1024] as const;
export type MaxUploadSizeKb = (typeof UPLOAD_SIZE_OPTIONS)[number];

export const DEFAULT_MAX_UPLOAD_SIZE_KB: MaxUploadSizeKb = 1024;

export function normalizeUploadSizeKb(val: unknown): MaxUploadSizeKb {
  return Number(val) === 500 ? 500 : 1024;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatUploadLimitLabel(maxSizeKb: MaxUploadSizeKb): string {
  return maxSizeKb === 500 ? '500 KB' : '1 MB';
}

function readFileAsDataUrlRaw(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function canvasToDataUrl(
  img: HTMLImageElement,
  maxEdge: number,
  quality: number
): string {
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image compression is not available in this browser.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/**
 * Compresses an image client-side so it fits strictly inside the admin's chosen
 * limit (500 KB or 1 MB). Already-small PNG/WebP/JPEG images are kept as-is.
 */
export async function prepareImageForUpload(
  file: File,
  maxSizeKb: MaxUploadSizeKb
): Promise<{ dataUrl: string; sizeBytes: number; wasCompressed: boolean }> {
  const maxBytes = maxSizeKb * 1024;
  if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }

  const originalDataUrl = await readFileAsDataUrlRaw(file);
  if (file.size <= maxBytes) {
    return { dataUrl: originalDataUrl, sizeBytes: file.size, wasCompressed: false };
  }

  const img = await loadImageElement(originalDataUrl);
  const edgeSteps = maxSizeKb === 500 ? [1280, 1024, 860, 720] : [1600, 1280, 1024, 860];
  const qualitySteps = [0.85, 0.76, 0.66, 0.56, 0.45];

  for (const edge of edgeSteps) {
    for (const q of qualitySteps) {
      const candidate = canvasToDataUrl(img, edge, q);
      const sizeBytes = estimateDataUrlBytes(candidate);
      if (sizeBytes <= maxBytes) {
        return { dataUrl: candidate, sizeBytes, wasCompressed: true };
      }
    }
  }

  throw new Error(
    `Image could not be compressed under ${formatUploadLimitLabel(maxSizeKb)}. Please pick a smaller image.`
  );
}

/**
 * Strictly validates a PDF upload against the admin-configured limit (500 KB or 1 MB).
 */
export async function preparePdfForUpload(
  file: File,
  maxSizeKb: MaxUploadSizeKb
): Promise<{ dataUrl: string; sizeBytes: number }> {
  const maxBytes = maxSizeKb * 1024;
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('Only PDF documents (.pdf) are permitted.');
  }
  if (file.size > maxBytes) {
    throw new Error(
      `PDF is ${formatFileSize(file.size)}, which exceeds the active ${formatUploadLimitLabel(maxSizeKb)} limit. Compress the PDF or change the limit in Sync & Settings.`
    );
  }
  const dataUrl = await readFileAsDataUrlRaw(file);
  return { dataUrl, sizeBytes: file.size };
}
