import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decodeZ85, encodeZ85, Z85 } from '../lib/z85.mjs';

assert.equal(Z85.length, 85);
assert.doesNotMatch(Z85, /["\\\x00-\x1f]/);

// ZeroMQ RFC 32 test vector.
const rfc = Uint8Array.from([0x86, 0x4F, 0xD2, 0x6F, 0xB5, 0x59, 0xF7, 0x5B]);
const rfcEnc = encodeZ85(rfc);
assert.equal(rfcEnc.encoded, 'HelloWorld');
assert.equal(rfcEnc.length, 8);
assert.deepEqual(decodeZ85(rfcEnc.encoded, rfcEnc.length), rfc);

// Padding: lengths that are not a multiple of 4.
for (const n of [0, 1, 2, 3, 4, 5, 7, 31, 128, 1023]) {
  const buf = Uint8Array.from({ length: n }, (_, i) => (i * 17 + 3) & 255);
  const { encoded, length } = encodeZ85(buf);
  assert.equal(length, n);
  assert.equal(encoded.length % 5, 0);
  assert.doesNotMatch(encoded, /["\\\x00-\x1f]/);
  assert.deepEqual(decodeZ85(encoded, length), buf);
}

// gzip+Z85 round-trip, including a size that needs padding.
const payload = gzipSync(Buffer.from('{"ok":true,"n":' + '9'.repeat(50) + '}'), { level: 9 });
const packed = encodeZ85(payload);
const raw = decodeZ85(packed.encoded, packed.length);
assert.equal(raw.byteLength, payload.length);
assert.deepEqual(raw, new Uint8Array(payload));
assert.equal(gunzipSync(raw).toString(), gunzipSync(payload).toString());

assert.throws(() => decodeZ85('Hell', 8), /multiple of 5/);
assert.throws(() => decodeZ85('HelloWorld', -1), /bad length/);
assert.throws(() => decodeZ85('HelloWorld', 9), /longer than decoded/);
assert.throws(() => decodeZ85('Hello worl', 8), /invalid character/); // space is not in Z85

const source = readFileSync('scripts/make-embedded-worker.mjs', 'utf8');
assert.match(source, /encodeZ85/);
assert.match(source, /files\.gz\.z85/);
assert.match(source, /MCP_EXECUTE_LIMIT/);
assert.match(source, /DecompressionStream\('gzip'\)/);

console.log('z85: all tests passed');
