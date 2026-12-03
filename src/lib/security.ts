// Client-side PIN hashing (SHA-256) and localStorage usage helpers

const SHA256_PREFIX = 'sha256:';

/**
 * Pure-JS fallback SHA-256 implementation for environments without WebCrypto subtle.
 */
function sha256Fallback(message: string): string {
  const utf8 = unescape(encodeURIComponent(message));
  const msgBytes: number[] = [];
  for (let i = 0; i < utf8.length; i++) {
    msgBytes.push(utf8.charCodeAt(i));
  }

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  const bitLen = msgBytes.length * 8;
  msgBytes.push(0x80);
  while ((msgBytes.length % 64) !== 56) {
    msgBytes.push(0);
  }
  const high = Math.floor(bitLen / 0x100000000);
  const low = bitLen >>> 0;
  msgBytes.push((high >>> 24) & 0xff, (high >>> 16) & 0xff, (high >>> 8) & 0xff, high & 0xff);
  msgBytes.push((low >>> 24) & 0xff, (low >>> 16) & 0xff, (low >>> 8) & 0xff, low & 0xff);

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < msgBytes.length; i += 64) {
    const W = new Array<number>(64);
    for (let t = 0; t < 16; t++) {
      const j = i + t * 4;
      W[t] = (msgBytes[j] << 24) | (msgBytes[j + 1] << 16) | (msgBytes[j + 2] << 8) | msgBytes[j + 3];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `clearspend_pin_v1:${pin}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(salted);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `${SHA256_PREFIX}${hex}`;
    }
  } catch {
    // Fallback to pure-JS SHA-256
  }
  return `${SHA256_PREFIX}${sha256Fallback(salted)}`;
}

export async function verifyPin(pin: string, storedValue: string): Promise<boolean> {
  if (!storedValue) return false;
  if (storedValue.startsWith(SHA256_PREFIX)) {
    const computed = await hashPin(pin);
    return computed === storedValue;
  }
  // Backwards compatibility for legacy plaintext 4-digit PINs
  return pin === storedValue;
}

export interface StorageUsageStats {
  usedBytes: number;
  quotaBytes: number;
  percentUsed: number;
}

export function calculateLocalStorageUsage(): StorageUsageStats {
  const quotaBytes = 5 * 1024 * 1024; // ~5 MB typical browser localStorage limit
  let usedBytes = 0;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        const val = window.localStorage.getItem(key) || '';
        usedBytes += (key.length + val.length) * 2; // UTF-16 byte estimate
      }
    }
  } catch {
    // Ignore storage access errors
  }

  const percentUsed = Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10);
  return { usedBytes, quotaBytes, percentUsed };
}
