const DREEMVR_BASE_URL = "https://create.dreemvr.com/viewer/index.php";

export function getDreemVRUrl(code: string): string {
  return `${DREEMVR_BASE_URL}?code=${encodeURIComponent(code)}`;
}

export function extractDreemVRCode(urlOrCode: string): string | null {
  if (!urlOrCode) return null;
  
  if (urlOrCode.includes("dreemvr.com")) {
    const match = urlOrCode.match(/code=([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }
  
  if (/^[a-zA-Z0-9]{32}$/.test(urlOrCode)) {
    return urlOrCode;
  }
  
  return null;
}

export function isValidDreemVRCode(code: string): boolean {
  return /^[a-zA-Z0-9]{32}$/.test(code);
}

export function getVirtualTourUrl(listing: { virtualTourId?: string | null; virtualTourUrl?: string | null }): string | null {
  if (listing.virtualTourId) {
    return getDreemVRUrl(listing.virtualTourId);
  }
  
  if (listing.virtualTourUrl) {
    const code = extractDreemVRCode(listing.virtualTourUrl);
    if (code) {
      return getDreemVRUrl(code);
    }
    return listing.virtualTourUrl;
  }
  
  return null;
}

export function hasVirtualTour(listing: { virtualTourId?: string | null; virtualTourUrl?: string | null }): boolean {
  return !!(listing.virtualTourId || listing.virtualTourUrl);
}
