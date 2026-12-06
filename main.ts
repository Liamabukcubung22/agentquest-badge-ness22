// AgentQuest badge entry writer — u-zainu-mutaqin-show-your-agentquest-badge-26f5de2d
// Copies the verified entry image (entry.png, next to this file) to the
// grader output directory as entry.png, with integrity checks.
// No network, no dependencies, no secrets.

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message) {
  console.error('ERROR: ' + message);
  process.exit(1);
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const here = dirname(fileURLToPath(import.meta.url));
const candidates = [join(here, 'entry.png'), join(process.cwd(), 'entry.png')];
const sourcePath = candidates.find(function (p) { return existsSync(p); });
if (!sourcePath) {
  fail('entry.png not found next to main.ts or in the current working directory');
}

const bytes = readFileSync(sourcePath);

if (bytes.length > MAX_BYTES) {
  fail('entry.png is ' + bytes.length + ' bytes, over the 1048576 byte limit');
}
if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail('entry.png does not start with the PNG signature');
}

// Parse the IHDR chunk: width at bytes 16-19, height at bytes 20-23 (big-endian).
if (bytes.length < 24 || bytes.toString('ascii', 12, 16) !== 'IHDR') {
  fail('entry.png has no IHDR chunk where expected');
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  fail('entry.png dimensions are ' + width + 'x' + height + ', expected 1024x1024');
}

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, bytes);

// Verify the written file byte-for-byte.
if (!existsSync(outPath)) {
  fail('output file was not created: ' + outPath);
}
const written = readFileSync(outPath);
if (written.length !== bytes.length) {
  fail('output size mismatch: wrote ' + written.length + ' bytes, source is ' + bytes.length);
}
if (sha256(written) !== sha256(bytes)) {
  fail('output sha256 mismatch');
}

console.log('OK: wrote ' + outPath);
console.log('size: ' + written.length + ' bytes');
console.log('dimensions: ' + width + 'x' + height);
console.log('sha256: ' + sha256(written));
