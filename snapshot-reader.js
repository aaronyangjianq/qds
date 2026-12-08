(() => {
  'use strict';

  // Fingerprint of data.js in the verified 2026-12-08 private QDS export.
  const snapshotHash = '706736173350904f78108e90afd24d9b2b367a6257a08534bd43597d6cee71c8';
  const snapshotBytes = 960823;
  const zipLimit = 8 * 1024 * 1024;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const tables = {
    quality: [24, 416, 397], audit: [23, 244, 230], summary: [12, 20, 20],
    lessonQuality: [16, 24, 24], lessonAudit: [16, 2, 2],
    lessonQualityNew: [25, 1, 1], lessonRD: [25, 9, 7],
  };
  const targetName = new TextEncoder().encode('data.js');
  const isTarget = (name) =>
    name.length === targetName.length && targetName.every((b, i) => name[i] === b);
  const zipError = () => { throw new Error('压缩包结构有误，请重新选择完整的 QDS 私用 ZIP。'); };

  function validateTables(data) {
    if (!data || Array.isArray(data) || Object.keys(data).length !== Object.keys(tables).length) return false;
    return Object.entries(tables).every(([key, [width, count, total]]) => {
      const t = data[key];
      return t?.total === total && Array.isArray(t.fields) && t.fields.length === width
        && t.fields.every(f => typeof f === 'string')
        && Array.isArray(t.rows) && t.rows.length === count
        && t.rows.every(row => Array.isArray(row) && row.length === width && row.every(v => typeof v === 'string'))
        && (t.attachmentRows === undefined || (t.attachmentRows && typeof t.attachmentRows === 'object'
          && !Array.isArray(t.attachmentRows) && Object.entries(t.attachmentRows).every(([title, indices]) =>
            t.fields.includes(title) && Array.isArray(indices)
            && indices.every((v, i) => Number.isInteger(v) && v >= 0 && v < count && (!i || v > indices[i - 1])))))
        && (key !== 'quality' || (Array.isArray(t.details) && t.details.length === total
          && t.details.every(item => item && typeof item === 'object' && !Array.isArray(item)
            && Object.values(item).every(v => typeof v === 'string'))));
    });
  }

  async function verifiedData(bytes) {
    const fingerprintError = '文件与已核验的原始快照不符，请选择交付的真实数据 HTML、私用 ZIP 或包内的 data.js。';
    if (bytes.length !== snapshotBytes) throw new Error(fingerprintError);
    if (!globalThis.crypto?.subtle) throw new Error('当前浏览器无法校验文件。请用最新版 Edge 或 Chrome 打开本站。');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(digest, n => n.toString(16).padStart(2, '0')).join('') !== snapshotHash) {
      throw new Error(fingerprintError);
    }
    const match = /^\s*window\.QDS_DATA\s*=\s*([\s\S]+)\s*;\s*$/.exec(decoder.decode(bytes));
    if (!match) throw new Error(fingerprintError);
    const data = JSON.parse(match[1]);
    return validate(data);
  }

  function validate(data) {
    if (!validateTables(data)) throw new Error('业务表列数或记录数与原始快照不符。');
    return data;
  }

  // The private export's serializer is deterministic. Rebuild its bytes to check
  // the same fingerprint when restoring the unedited seed from this tab.
  function verifyStored(data) {
    validate(data);
    const source = 'window.QDS_DATA = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';\n';
    return verifiedData(new TextEncoder().encode(source));
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const b of bytes) {
      crc ^= b;
      for (let n = 0; n < 8; n++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function zipEntry(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = p => view.getUint16(p, true);
    const u32 = p => view.getUint32(p, true);
    let end = bytes.length - 22;
    while (end >= Math.max(0, bytes.length - 65557)) {
      if (u32(end) === 0x06054b50 && end + 22 + u16(end + 20) === bytes.length) break;
      end--;
    }
    if (end < Math.max(0, bytes.length - 65557)) zipError();
    const entries = u16(end + 10);
    const dirOffset = u32(end + 16);
    if (u16(end + 4) !== 0 || u16(end + 6) !== 0 || entries !== u16(end + 8)
        || entries < 1 || entries > 32 || dirOffset + u32(end + 12) !== end) zipError();
    let p = dirOffset, target;
    for (let i = 0; i < entries; i++) {
      if (p + 46 > end || u32(p) !== 0x02014b50) zipError();
      const namesize = u16(p + 28), next = p + 46 + namesize + u16(p + 30) + u16(p + 32);
      if (next > end || u16(p + 34) !== 0) zipError();
      if (isTarget(bytes.subarray(p + 46, p + 46 + namesize))) {
        if (target) zipError();
        target = { flags: u16(p + 8), method: u16(p + 10), crc: u32(p + 16),
          size: u32(p + 20), original: u32(p + 24), offset: u32(p + 42) };
      }
      p = next;
    }
    if (p !== end || !target) zipError();
    const { flags, method, crc, size, original, offset } = target;
    if ((flags & ~0x080e) !== 0 || (method !== 0 && method !== 8) || original !== snapshotBytes
        || size < 1 || size > zipLimit || (method === 0 && size !== original)
        || offset + 30 > dirOffset || u32(offset) !== 0x04034b50
        || u16(offset + 6) !== flags || u16(offset + 8) !== method) zipError();
    if (!(flags & 8) && (u32(offset + 14) !== crc || u32(offset + 18) !== size || u32(offset + 22) !== original)) {
      zipError();
    }
    const nameStart = offset + 30, nameEnd = nameStart + u16(offset + 26);
    const start = nameEnd + u16(offset + 28);
    if (start + size > dirOffset || !isTarget(bytes.subarray(nameStart, nameEnd))) zipError();
    return { compressed: bytes.subarray(start, start + size), method, crc };
  }

  async function unzip(bytes) {
    const { compressed, method, crc } = zipEntry(bytes);
    let output = compressed;
    if (method === 8) {
      if (!globalThis.DecompressionStream) throw new Error('当前浏览器无法读取 ZIP。请解压后选择其中的 data.js。');
      const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      output = new Uint8Array(snapshotBytes);
      let written = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (written + value.length > output.length) {
            await reader.cancel();
            zipError();
          }
          output.set(value, written);
          written += value.length;
        }
      } finally {
        reader.releaseLock();
      }
      if (written !== output.length) zipError();
    }
    if (crc32(output) !== crc) zipError();
    return output;
  }

  function readStandalone(bytes) {
    const html = decoder.decode(bytes);
    const tag = '<script type="application/json" id="qds-original-snapshot">';
    const start = html.indexOf(tag);
    const stop = start === -1 ? -1 : html.indexOf('</script>', start + tag.length);
    if (start < 0 || stop < 0 || html.indexOf(tag, start + tag.length) !== -1) {
      throw new Error('此 HTML 缺少唯一的原始业务快照，请使用交付的真实数据文件。');
    }
    let data;
    try {
      data = JSON.parse(html.slice(start + tag.length, stop));
    } catch {
      throw new Error('HTML 中的原始业务快照无法读取。');
    }
    return verifyStored(data);
  }

  async function read(file) {
    if (!(file instanceof Blob) || file.size < 4 || file.size > zipLimit) {
      throw new Error('请选择真实数据 HTML、私用 ZIP 或包内的 data.js（最大 8 MB）。');
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;
    if (isZip) return verifiedData(await unzip(bytes));
    if (/\.html?$/i.test(file.name || '') || bytes[0] === 0x3c) return readStandalone(bytes);
    return verifiedData(bytes);
  }

  window.QDSSnapshotReader = Object.freeze({ read, validate, verifyStored });
})();
