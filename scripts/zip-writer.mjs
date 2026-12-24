import { closeSync, openSync, readdirSync, readFileSync, statSync, writeSync } from 'node:fs';
import { join, sep } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime =
    (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}

function collectFiles(directory, basePath = '', excludePrefixes = []) {
  const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const files = [];
  for (const entry of entries) {
    const absolutePath = join(directory, entry.name);
    const relativeName = (basePath ? join(basePath, entry.name) : entry.name).split(sep).join('/');
    const excluded = excludePrefixes.some(
      (prefix) => relativeName === prefix || relativeName.startsWith(`${prefix}/`),
    );
    if (excluded) {
      continue;
    }
    if (entry.isDirectory()) {
      files.push(...collectFiles(absolutePath, relativeName, excludePrefixes));
    } else if (entry.isFile()) {
      files.push({ absolutePath, relativeName });
    }
  }
  return files;
}

function writeAll(fd, buffer) {
  let written = 0;
  while (written < buffer.length) {
    written += writeSync(fd, buffer, written, buffer.length - written);
  }
}

export function createZipFromDirectory(sourceDir, zipPath, options = {}) {
  const files = collectFiles(sourceDir, '', options.exclude ?? []);
  const fd = openSync(zipPath, 'w');
  const centralEntries = [];
  let offset = 0;

  try {
    for (const file of files) {
      const data = readFileSync(file.absolutePath);
      const deflated = deflateRawSync(data, { level: 1 });
      const useDeflate = deflated.length < data.length;
      const compressed = useDeflate ? deflated : data;
      const method = useDeflate ? 8 : 0;
      const crc = crc32(data);
      const nameBuffer = Buffer.from(file.relativeName, 'utf8');
      const { dosDate, dosTime } = toDosDateTime(statSync(file.absolutePath).mtime);

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6);
      localHeader.writeUInt16LE(method, 8);
      localHeader.writeUInt16LE(dosTime, 10);
      localHeader.writeUInt16LE(dosDate, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(data.length, 22);
      localHeader.writeUInt16LE(nameBuffer.length, 26);
      localHeader.writeUInt16LE(0, 28);

      writeAll(fd, localHeader);
      writeAll(fd, nameBuffer);
      writeAll(fd, compressed);

      centralEntries.push({
        nameBuffer,
        method,
        dosTime,
        dosDate,
        crc,
        compressedSize: compressed.length,
        uncompressedSize: data.length,
        localHeaderOffset: offset,
      });
      offset += localHeader.length + nameBuffer.length + compressed.length;
    }

    const centralStart = offset;
    for (const entry of centralEntries) {
      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0x0800, 8);
      centralHeader.writeUInt16LE(entry.method, 10);
      centralHeader.writeUInt16LE(entry.dosTime, 12);
      centralHeader.writeUInt16LE(entry.dosDate, 14);
      centralHeader.writeUInt32LE(entry.crc, 16);
      centralHeader.writeUInt32LE(entry.compressedSize, 20);
      centralHeader.writeUInt32LE(entry.uncompressedSize, 24);
      centralHeader.writeUInt16LE(entry.nameBuffer.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(entry.localHeaderOffset, 42);
      writeAll(fd, centralHeader);
      writeAll(fd, entry.nameBuffer);
      offset += centralHeader.length + entry.nameBuffer.length;
    }

    const centralSize = offset - centralStart;
    const endRecord = Buffer.alloc(22);
    endRecord.writeUInt32LE(0x06054b50, 0);
    endRecord.writeUInt16LE(0, 4);
    endRecord.writeUInt16LE(0, 6);
    endRecord.writeUInt16LE(centralEntries.length, 8);
    endRecord.writeUInt16LE(centralEntries.length, 10);
    endRecord.writeUInt32LE(centralSize, 12);
    endRecord.writeUInt32LE(centralStart, 16);
    endRecord.writeUInt16LE(0, 20);
    writeAll(fd, endRecord);
  } finally {
    closeSync(fd);
  }

  return { entries: files.length, bytes: offset + 22 };
}
