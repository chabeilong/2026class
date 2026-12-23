import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const ROOT = join(import.meta.dirname, '..');
const OUT_DIR = join(ROOT, 'resources');
const SUPERSAMPLE = 4;

const INK = '#2B2A33';
const ORANGE = '#FF9A5C';
const CREAM = '#FFF8EC';
const PINK = '#FF7A90';
const CHEEK = '#FFB3BD';
const WHITE = '#FFFFFF';

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function createLayer(size) {
  const dim = size * SUPERSAMPLE;
  const r = new Float32Array(dim * dim);
  const g = new Float32Array(dim * dim);
  const b = new Float32Array(dim * dim);
  const a = new Float32Array(dim * dim);

  const paint = (px, py, rgb, alpha) => {
    if (px < 0 || py < 0 || px >= dim || py >= dim) {
      return;
    }
    const idx = py * dim + px;
    const sa = alpha;
    const da = a[idx];
    const outA = sa + da * (1 - sa);
    r[idx] = (rgb[0] / 255) * sa + r[idx] * (1 - sa);
    g[idx] = (rgb[1] / 255) * sa + g[idx] * (1 - sa);
    b[idx] = (rgb[2] / 255) * sa + b[idx] * (1 - sa);
    a[idx] = outA;
  };

  const fillBounds = (x0, y0, x1, y1, test, color) => {
    const rgb = hexToRgb(color);
    const startX = Math.max(0, Math.floor(x0 * dim));
    const endX = Math.min(dim - 1, Math.ceil(x1 * dim));
    const startY = Math.max(0, Math.floor(y0 * dim));
    const endY = Math.min(dim - 1, Math.ceil(y1 * dim));
    for (let py = startY; py <= endY; py += 1) {
      for (let px = startX; px <= endX; px += 1) {
        const x = (px + 0.5) / dim;
        const y = (py + 0.5) / dim;
        if (test(x, y)) {
          paint(px, py, rgb, 1);
        }
      }
    }
  };

  const circle = (cx, cy, radius, color) => {
    fillBounds(
      cx - radius,
      cy - radius,
      cx + radius,
      cy + radius,
      (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= radius * radius,
      color,
    );
  };

  const ellipse = (cx, cy, rx, ry, color) => {
    fillBounds(
      cx - rx,
      cy - ry,
      cx + rx,
      cy + ry,
      (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
      color,
    );
  };

  const roundedRect = (x0, y0, x1, y1, radius, color) => {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const halfW = (x1 - x0) / 2;
    const halfH = (y1 - y0) / 2;
    fillBounds(
      x0,
      y0,
      x1,
      y1,
      (x, y) => {
        const qx = Math.abs(x - cx) - (halfW - radius);
        const qy = Math.abs(y - cy) - (halfH - radius);
        const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
        return outside + Math.min(Math.max(qx, qy), 0) - radius <= 0;
      },
      color,
    );
  };

  const triangle = (points, color) => {
    const [p0, p1, p2] = points;
    const minX = Math.min(p0[0], p1[0], p2[0]);
    const maxX = Math.max(p0[0], p1[0], p2[0]);
    const minY = Math.min(p0[1], p1[1], p2[1]);
    const maxY = Math.max(p0[1], p1[1], p2[1]);
    fillBounds(
      minX,
      minY,
      maxX,
      maxY,
      (x, y) => {
        const d0 = (x - p1[0]) * (p0[1] - p1[1]) - (p0[0] - p1[0]) * (y - p1[1]);
        const d1 = (x - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (y - p2[1]);
        const d2 = (x - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (y - p0[1]);
        const hasNeg = d0 < 0 || d1 < 0 || d2 < 0;
        const hasPos = d0 > 0 || d1 > 0 || d2 > 0;
        return !(hasNeg && hasPos);
      },
      color,
    );
  };

  const line = (x0, y0, x1, y1, width, color) => {
    const half = width / 2;
    const startX = Math.min(x0, x1) - half;
    const endX = Math.max(x0, x1) + half;
    const startY = Math.min(y0, y1) - half;
    const endY = Math.max(y0, y1) + half;
    fillBounds(
      startX,
      startY,
      endX,
      endY,
      (x, y) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const lengthSq = dx * dx + dy * dy;
        const t =
          lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lengthSq));
        const distance = Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
        return distance <= half;
      },
      color,
    );
  };

  const toRgba = () => {
    const output = Buffer.alloc(size * size * 4);
    const sampleCount = SUPERSAMPLE * SUPERSAMPLE;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let sumA = 0;
        for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
          for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
            const idx = (y * SUPERSAMPLE + sy) * dim + (x * SUPERSAMPLE + sx);
            sumR += r[idx];
            sumG += g[idx];
            sumB += b[idx];
            sumA += a[idx];
          }
        }
        const alpha = sumA / sampleCount;
        const offset = (y * size + x) * 4;
        if (alpha > 0) {
          output[offset] = Math.round((sumR / sumA) * 255);
          output[offset + 1] = Math.round((sumG / sumA) * 255);
          output[offset + 2] = Math.round((sumB / sumA) * 255);
          output[offset + 3] = Math.round(alpha * 255);
        }
      }
    }
    return output;
  };

  return { circle, ellipse, roundedRect, triangle, line, toRgba };
}

function scaleTriangle(points, factor) {
  const cx = (points[0][0] + points[1][0] + points[2][0]) / 3;
  const cy = (points[0][1] + points[1][1] + points[2][1]) / 3;
  return points.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

function drawIcon(size) {
  const layer = createLayer(size);
  layer.roundedRect(0.045, 0.045, 0.955, 0.955, 0.24, INK);
  layer.roundedRect(0.085, 0.085, 0.915, 0.915, 0.205, ORANGE);

  const ears = [
    [
      [0.25, 0.47],
      [0.34, 0.17],
      [0.46, 0.37],
    ],
    [
      [0.75, 0.47],
      [0.66, 0.17],
      [0.54, 0.37],
    ],
  ];
  for (const ear of ears) {
    layer.triangle(scaleTriangle(ear, 1.14), INK);
    layer.triangle(ear, CREAM);
  }

  layer.circle(0.5, 0.57, 0.325, INK);
  layer.circle(0.5, 0.57, 0.3, CREAM);
  layer.ellipse(0.33, 0.64, 0.048, 0.036, CHEEK);
  layer.ellipse(0.67, 0.64, 0.048, 0.036, CHEEK);
  layer.circle(0.4, 0.54, 0.043, INK);
  layer.circle(0.6, 0.54, 0.043, INK);
  layer.circle(0.386, 0.527, 0.013, WHITE);
  layer.circle(0.586, 0.527, 0.013, WHITE);
  layer.triangle(
    [
      [0.5, 0.615],
      [0.465, 0.585],
      [0.535, 0.585],
    ],
    PINK,
  );

  if (size >= 64) {
    layer.line(0.13, 0.59, 0.25, 0.61, 0.012, INK);
    layer.line(0.13, 0.67, 0.25, 0.645, 0.012, INK);
    layer.line(0.87, 0.59, 0.75, 0.61, 0.012, INK);
    layer.line(0.87, 0.67, 0.75, 0.645, 0.012, INK);
  }

  return layer.toRgba();
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const image of images) {
    const entry = Buffer.alloc(16);
    entry[0] = image.size >= 256 ? 0 : image.size;
    entry[1] = image.size >= 256 ? 0 : image.size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += image.data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

mkdirSync(OUT_DIR, { recursive: true });

const icon256 = encodePng(256, 256, drawIcon(256));
writeFileSync(join(OUT_DIR, 'icon.png'), icon256);

const tray = encodePng(32, 32, drawIcon(32));
writeFileSync(join(OUT_DIR, 'tray.png'), tray);

const icoImages = [16, 32, 48, 256].map((size) => ({
  size,
  data: size === 256 ? icon256 : encodePng(size, size, drawIcon(size)),
}));
writeFileSync(join(OUT_DIR, 'icon.ico'), encodeIco(icoImages));

console.log(`[gen-icons] 已生成 ${OUT_DIR}/icon.png、tray.png、icon.ico`);
