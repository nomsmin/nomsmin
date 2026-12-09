#!/usr/bin/env node
// Pixel-difference between two PNG screenshots. Node 18+, no dependencies.
// Reads PNG bytes directly (zlib is built in), so it needs no image library.
//
//   node pixel-diff.mjs reference.png rebuild.png [--out diff.png] [--threshold 12] [--json]
//
// Prints the percentage of differing pixels. With --out, writes a PNG that
// paints changed pixels red over a dimmed copy, so you can see WHERE they differ.
// Both images must be the same width and height (capture at the same viewport).
// A guide for "how close is the rebuild, and where", never a pass/fail gate:
// fonts, anti-aliasing and dynamic content make a 0% diff impossible.

import fs from "node:fs";
import zlib from "node:zlib";

const args = process.argv.slice(2);
const files = args.filter((a) => !a.startsWith("--"));
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes(`--${n}`);
if (files.length < 2) { console.error("Usage: node pixel-diff.mjs reference.png rebuild.png [--out diff.png] [--threshold 12] [--json]"); process.exit(1); }

const THRESH = Number(opt("threshold", "12")); // per-channel 0-255 difference that counts as "changed"

// ---- minimal PNG reader: 8-bit RGB/RGBA, non-interlaced (what browsers and headless Chrome emit) ----
function readPng(path) {
  const buf = fs.readFileSync(path);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`${path}: not a PNG`);
  let p = 8, width = 0, height = 0, bitDepth = 0, colorType = 0, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p); const type = buf.toString("ascii", p + 4, p + 8); const data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  if (bitDepth !== 8 || !(colorType === 2 || colorType === 6)) throw new Error(`${path}: need 8-bit RGB or RGBA PNG (got bitDepth ${bitDepth}, colorType ${colorType})`);
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    for (let x = 0; x < stride; x++) {
      const v = raw[rp++];
      const a = x >= channels ? out[y * stride + x - channels] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? out[(y - 1) * stride + x - channels] : 0;
      let r;
      switch (filter) { case 0: r = v; break; case 1: r = v + a; break; case 2: r = v + b; break; case 3: r = v + ((a + b) >> 1); break; case 4: r = v + paeth(a, b, c); break; default: throw new Error(`bad filter ${filter}`); }
      out[y * stride + x] = r & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

function writePng(path, width, height, rgb) { // rgb: Buffer of width*height*3
  const stride = width * 3;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) { raw[y * (stride + 1)] = 0; rgb.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride); }
  const comp = zlib.deflateSync(raw, { level: 9 });
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, "ascii"); data.copy(b, 8); b.writeUInt32BE(zlib.crc32 ? zlib.crc32(b.subarray(4, 8 + data.length)) : crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", comp), chunk("IEND", Buffer.alloc(0))]));
}
// CRC fallback for older Node without zlib.crc32
let crcTable;
function crc(buf) { if (!crcTable) { crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } } let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

const a = readPng(files[0]);
const b = readPng(files[1]);
if (a.width !== b.width || a.height !== b.height) {
  console.error(`Size mismatch: ${files[0]} is ${a.width}x${a.height}, ${files[1]} is ${b.width}x${b.height}. Capture both at the same viewport, or resize to match, then re-run.`);
  process.exit(1);
}
const total = a.width * a.height;
let changed = 0;
const out = flag("out") || opt("out", null) ? Buffer.alloc(total * 3) : null;
const outPath = opt("out", null);
for (let i = 0; i < total; i++) {
  const ia = i * a.channels, ib = i * b.channels;
  const dr = Math.abs(a.data[ia] - b.data[ib]), dg = Math.abs(a.data[ia + 1] - b.data[ib + 1]), db = Math.abs(a.data[ia + 2] - b.data[ib + 2]);
  const diff = dr > THRESH || dg > THRESH || db > THRESH;
  if (diff) changed++;
  if (out) { const o = i * 3; if (diff) { out[o] = 255; out[o + 1] = 40; out[o + 2] = 40; } else { out[o] = 230 - ((255 - a.data[ia]) >> 2); out[o + 1] = 230 - ((255 - a.data[ia + 1]) >> 2); out[o + 2] = 230 - ((255 - a.data[ia + 2]) >> 2); } }
}
if (out && outPath) writePng(outPath, a.width, a.height, out);
const pct = (changed / total) * 100;
if (flag("json")) console.log(JSON.stringify({ reference: files[0], rebuild: files[1], width: a.width, height: a.height, changedPixels: changed, totalPixels: total, diffPercent: Number(pct.toFixed(2)), threshold: THRESH, diffImage: outPath || null }));
else {
  console.log(`${pct.toFixed(2)}% of pixels differ (${changed.toLocaleString()} of ${total.toLocaleString()}, threshold ${THRESH}/255).`);
  if (outPath) console.log(`Diff image: ${outPath} (red = changed).`);
  console.log(pct < 2 ? "Very close." : pct < 8 ? "Close; check the diff image for the sections to refine." : "Notable differences; compare the largest-diff sections side by side.");
  console.log("Guide only: fonts, anti-aliasing and dynamic content keep this above zero.");
}
