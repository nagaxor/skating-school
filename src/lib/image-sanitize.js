// Server-side photo sanitizer (pure JS, no packages; runs in Node and Edge).
//
// Upload threats handled:
//  • wrong/forged type (SVG with script, HTML, PDF, "photo.jpg.exe"): only a
//    structurally valid JPEG is accepted (the browser form always re-encodes
//    the photo to JPEG, so nothing legitimate is lost);
//  • polyglots: data hidden AFTER the image (EOI) or in comment/APP segments is
//    dropped, because the file is REBUILT from the parsed segments only;
//  • privacy: EXIF (GPS location, camera serial, date), XMP, ICC, comments are
//    stripped (these are children's photos);
//  • decompression bombs: width/height ≤ 6000 px and ≤ 40 megapixels;
//  • truncated/garbage files: must have SOI, a frame header, a scan and EOI;
//  • size: ≤ 300 KB decoded.
// The result is a clean `data:image/jpeg;base64,...` URL, or null if rejected.
// Photos are only ever shown via <img src="data:image/jpeg...">, which can't
// run script, and the CSP allows images from data: only.

export const MAX_PHOTO_BYTES = 300 * 1024;
const MAX_SIDE = 6000;
const MAX_PIXELS = 40_000_000;

const fromB64 = (b64) => {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const toB64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

// SOF markers (frame headers) that carry the image size.
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
// Segments we keep: frame/scan headers, quant + huffman tables, restart interval, JFIF APP0.
const KEEP = new Set([0xc4, 0xcc, 0xdb, 0xdd, 0xe0, ...SOF]);

export function sanitizeJpeg(bytes) {
  const n = bytes.length;
  if (n < 100 || n > MAX_PHOTO_BYTES) return null;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null; // SOI
  const parts = [bytes.subarray(0, 2)];
  let i = 2, sawFrame = false, sawScan = false;

  while (i < n) {
    if (bytes[i] !== 0xff) return null;
    while (i < n && bytes[i] === 0xff) i++; // fill bytes
    if (i >= n) return null;
    const m = bytes[i++];
    if (m === 0xd9) { // EOI: done; anything after it is discarded
      if (!sawFrame || !sawScan) return null;
      parts.push(Uint8Array.of(0xff, 0xd9));
      break;
    }
    if (m === 0x00 || (m >= 0xd0 && m <= 0xd8) || m === 0x01) return null; // no stray markers between segments
    if (i + 2 > n) return null;
    const len = (bytes[i] << 8) | bytes[i + 1];
    if (len < 2 || i + len > n) return null;
    const seg = bytes.subarray(i - 2, i + len);

    if (SOF.has(m)) {
      if (len < 8) return null;
      const h = (bytes[i + 3] << 8) | bytes[i + 4];
      const w = (bytes[i + 5] << 8) | bytes[i + 6];
      if (!w || !h || w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_PIXELS) return null;
      sawFrame = true;
    }
    if (m === 0xe0 && !(len >= 7 && bytes[i + 2] === 0x4a && bytes[i + 3] === 0x46 && bytes[i + 4] === 0x49 && bytes[i + 5] === 0x46)) {
      i += len; continue; // APP0 that isn't JFIF → drop
    }

    if (m === 0xda) { // SOS: header, then entropy-coded data up to the next real marker
      if (!sawFrame) return null;
      sawScan = true;
      let j = i + len;
      while (j < n - 1) {
        if (bytes[j] === 0xff) {
          const nx = bytes[j + 1];
          if (nx === 0x00 || (nx >= 0xd0 && nx <= 0xd7) || nx === 0xff) { j += nx === 0xff ? 1 : 2; continue; }
          break; // a real marker ends the scan
        }
        j++;
      }
      if (j >= n - 1) return null; // ran off the end: truncated, no EOI
      parts.push(bytes.subarray(i - 2, j));
      i = j;
      continue;
    }

    if (KEEP.has(m)) parts.push(seg);
    // everything else (APP1–APP15: EXIF/XMP/ICC/Adobe…, COM comments, unknown) is dropped
    i += len;
  }
  if (!sawScan || parts[parts.length - 1][1] !== 0xd9) return null;

  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// data URL in → clean data URL out (or null).
export function sanitizePhotoDataUrl(dataUrl) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(dataUrl || ""));
  if (!m || m[1].length % 4 !== 0) return null;
  let bytes;
  try { bytes = fromB64(m[1]); } catch { return null; }
  const clean = sanitizeJpeg(bytes);
  return clean ? `data:image/jpeg;base64,${toB64(clean)}` : null;
}
