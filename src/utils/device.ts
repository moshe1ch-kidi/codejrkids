/**
 * Detects Chromebooks (ChromeOS) and low-memory / low-core devices
 * so heavy galleries can switch to paginated, GPU-light rendering automatically.
 */
export function isChromebookOrLowSpec(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('lite') === '1' || params.get('chromebook') === '1') {
      return true;
    }
  } catch {
    // Ignore URLSearchParams errors
  }

  const ua = navigator.userAgent || '';
  const isChromeOS = /\bCrOS\b/i.test(ua);

  const deviceMemory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const isLowRam = typeof deviceMemory === 'number' && deviceMemory <= 4;

  const cores = navigator.hardwareConcurrency;
  const isLowCpu = typeof cores === 'number' && cores <= 2;

  return isChromeOS || isLowRam || isLowCpu;
}

export function getThumbnailUrl(originalFile: string | undefined, folder: 'sprites' | 'background'): string {
  if (!originalFile) return '';
  return `/thumbs/${folder}/${originalFile.replace(/\.[^/.]+$/, '.webp')}`;
}
