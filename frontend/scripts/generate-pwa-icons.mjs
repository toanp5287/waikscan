import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const OUTPUT_DIR = resolve(__dirname, '../public/icons');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    createChunk('IHDR', ihdr),
    createChunk('IDAT', idat),
    createChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  return Math.hypot(dx, dy);
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

// Corner scan bracket SDF (symmetric in all 4 quadrants)
function sdScanBrackets(x, y) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const outer = 0.62;
  const inner = 0.36;
  const cornerR = 0.095;
  const thickness = 0.036;

  // Rounded corner box ring clipped to corner quadrants
  const boxDist = Math.abs(sdRoundedBox(ax, ay, outer, outer, cornerR)) - thickness;
  const inCorner = ax > inner || ay > inner;
  if (inCorner) {
    // Round the segment ends near ax === inner or ay === inner
    const dEndH = sdSegment(ax, ay, inner, outer, outer - cornerR, outer) - thickness;
    const dEndV = sdSegment(ax, ay, outer, inner, outer, outer - cornerR) - thickness;
    if (ax > outer - cornerR && ay > outer - cornerR) {
      return boxDist;
    }
    return Math.min(dEndH, dEndV);
  }
  const dEndH = sdSegment(ax, ay, inner, outer, outer - cornerR, outer) - thickness;
  const dEndV = sdSegment(ax, ay, outer, inner, outer, outer - cornerR) - thickness;
  return Math.min(dEndH, dEndV);
}

// Smooth teardrop / flame shape (returns <= 0 inside flame)
function flameField(x, y, scaleX, scaleY, offsetY, sway) {
  const ny = (y - offsetY) / scaleY;
  if (ny < -1.1 || ny > 1.05) return 1;
  // Slight organic S-curve sway near the flame tip
  const tTip = clamp((0.35 - ny) / 1.35, 0, 1);
  const cx = sway * Math.sin(tTip * Math.PI) * tTip;
  const nx = (x - cx) / scaleX;

  // Width profile: round bulb at bottom (ny ~ 0.35), tapering smoothly to tip (ny ~ -1)
  const h = clamp((1 - ny) / 2, 0, 1); // 0 at bottom (y=1), 1 at top (y=-1)
  const width = Math.sin(Math.pow(h, 0.72) * Math.PI) * (1 - 0.12 * h);
  if (width <= 0.0001) return 1;

  const dx = Math.abs(nx) - width;
  return dx;
}

function sampleColor(u, v) {
  // Normalized coordinates in [-1, 1], y down
  const x = u * 2 - 1;
  const y = v * 2 - 1;

  // Base background #09090b
  let r = 9;
  let g = 9;
  let b = 11;

  // Subtle emerald & warm glow behind emblem
  const distCenter = Math.hypot(x, y);
  const emeraldGlow = Math.exp(-distCenter * distCenter * 2.4) * 0.18;
  r = mix(r, 16, emeraldGlow);
  g = mix(g, 185, emeraldGlow);
  b = mix(b, 129, emeraldGlow);

  const warmGlow = Math.exp(-(x * x + (y - 0.05) * (y - 0.05)) * 4.2) * 0.24;
  r = mix(r, 249, warmGlow);
  g = mix(g, 115, warmGlow);
  b = mix(b, 22, warmGlow);

  // Subtle dark circular emblem backdrop
  const badgeDist = sdRoundedBox(x, y, 0.78, 0.78, 0.24);
  if (badgeDist < 0) {
    const badgeAlpha = 0.22;
    r = mix(r, 23, badgeAlpha);
    g = mix(g, 27, badgeAlpha);
    b = mix(b, 38, badgeAlpha);
  }
  const borderAlpha = (1 - smoothstep(0, 0.015, Math.abs(badgeDist))) * 0.22;
  r = mix(r, 255, borderAlpha);
  g = mix(g, 255, borderAlpha);
  b = mix(b, 255, borderAlpha);

  // Emerald scan brackets
  const bracketDist = sdScanBrackets(x, y);
  if (bracketDist < 0.02) {
    const alpha = 1 - smoothstep(-0.008, 0.012, bracketDist);
    const grad = clamp((y + 0.65) / 1.3, 0, 1);
    const br = mix(78, 16, grad);
    const bg = mix(222, 185, grad);
    const bb = mix(163, 129, grad);
    r = mix(r, br, alpha);
    g = mix(g, bg, alpha);
    b = mix(b, bb, alpha);
  }

  // Outer flame (vibrant orange -> golden amber)
  const outerFlame = flameField(x, y, 0.34, 0.44, 0.04, 0.045);
  // Secondary side lick on the left for dynamic flame silhouette
  const sideLick = flameField(x + 0.13, y - 0.06, 0.16, 0.24, 0.08, -0.03);
  const flameDist = Math.min(outerFlame, sideLick);

  if (flameDist < 0.02) {
    const alpha = 1 - smoothstep(-0.012, 0.012, flameDist);
    const grad = clamp((y + 0.42) / 0.86, 0, 1);
    const fr = mix(253, 234, grad); // #fde047 / #fb923c -> #ea580c
    const fg = mix(186, 88, grad);
    const fb = mix(60, 12, grad);
    r = mix(r, fr, alpha);
    g = mix(g, fg, alpha);
    b = mix(b, fb, alpha);
  }

  // Inner bright flame core
  const innerFlame = flameField(x, y, 0.17, 0.25, 0.17, -0.02);
  if (innerFlame < 0.02) {
    const alpha = 1 - smoothstep(-0.012, 0.012, innerFlame);
    const grad = clamp((y + 0.1) / 0.5, 0, 1);
    const cr = mix(254, 251, grad);
    const cg = mix(249, 191, grad);
    const cb = mix(195, 36, grad);
    r = mix(r, cr, alpha);
    g = mix(g, cg, alpha);
    b = mix(b, cb, alpha);
  }

  return [r, g, b, 255];
}

function generateIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 4;
  const invSamples = 1 / (samples * samples);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (px + (sx + 0.5) / samples) / size;
          const v = (py + (sy + 0.5) / samples) / size;
          const [r, g, b, a] = sampleColor(u, v);
          rAcc += r;
          gAcc += g;
          bAcc += b;
          aAcc += a;
        }
      }

      const idx = (py * size + px) * 4;
      rgba[idx] = Math.round(rAcc * invSamples);
      rgba[idx + 1] = Math.round(gAcc * invSamples);
      rgba[idx + 2] = Math.round(bAcc * invSamples);
      rgba[idx + 3] = Math.round(aAcc * invSamples);
    }
  }

  return encodePng(size, size, rgba);
}

mkdirSync(OUTPUT_DIR, { recursive: true });

for (const size of [192, 512]) {
  const pngBuffer = generateIcon(size);
  const targetPath = resolve(OUTPUT_DIR, `icon-${size}.png`);
  writeFileSync(targetPath, pngBuffer);
  console.log(`Generated ${targetPath} (${size}x${size}, ${pngBuffer.length} bytes)`);
}
