// ZeroMQ Z85 (RFC 32). Alphabet is JSON-and-JS-string-safe (no ", \, or controls),
// so a gzip+Z85 payload can be inlined into the Cloudflare execute `code` argument
// at 5 characters per 4 bytes instead of base64's 4/3.

export const Z85 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';

if (Z85.length !== 85 || /["\\\x00-\x1f]/.test(Z85) || new Set(Z85).size !== 85) {
  throw new Error('z85 alphabet is corrupt');
}

const DECODE = new Uint8Array(128).fill(255);
for (let i = 0; i < 85; i++) DECODE[Z85.charCodeAt(i)] = i;

export function encodeZ85(input) {
  const buf = input instanceof Uint8Array ? input : new Uint8Array(input);
  const pad = (4 - (buf.length % 4)) % 4;
  const src = pad ? new Uint8Array(buf.length + pad) : buf;
  if (pad) src.set(buf);
  let out = '';
  for (let i = 0; i < src.length; i += 4) {
    let v = ((src[i] << 24) >>> 0) + (src[i + 1] << 16) + (src[i + 2] << 8) + src[i + 3];
    const cs = new Array(5);
    for (let j = 4; j >= 0; j--) {
      cs[j] = Z85[v % 85];
      v = Math.floor(v / 85);
    }
    out += cs.join('');
  }
  return { encoded: out, length: buf.length };
}

export function decodeZ85(str, length) {
  if (typeof str !== 'string' || str.length % 5 !== 0) throw new Error('z85: encoded length must be a multiple of 5');
  if (!Number.isInteger(length) || length < 0) throw new Error('z85: bad length');
  const out = new Uint8Array((str.length / 5) * 4);
  for (let i = 0, o = 0; i < str.length; i += 5, o += 4) {
    let v = 0;
    for (let j = 0; j < 5; j++) {
      const d = DECODE[str.charCodeAt(i + j)];
      if (d === 255) throw new Error('z85: invalid character');
      v = v * 85 + d;
    }
    out[o] = v >>> 24;
    out[o + 1] = (v >>> 16) & 255;
    out[o + 2] = (v >>> 8) & 255;
    out[o + 3] = v & 255;
  }
  if (length > out.length) throw new Error('z85: length longer than decoded bytes');
  return out.subarray(0, length);
}
