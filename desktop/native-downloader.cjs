'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CHUNK_SIZE = 1024 * 1024;
const WORKERS = 4;
const CDN_HOST = /^a\d+\.stmvv1\.xyz$/i;

function fingerprint(source, itemKey) {
  const url = new URL(source);
  return crypto.createHash('sha256')
    .update(String(itemKey || '') + '|' + url.protocol + '//' + url.host + url.pathname)
    .digest('hex');
}

function completedBytes(positions) {
  return positions.reduce((sum, position, index) => {
    return sum + Math.max(0, position - index * CHUNK_SIZE);
  }, 0);
}

async function saveCheckpoint(file, data) {
  const temp = file + '.tmp';
  await fs.promises.writeFile(temp, JSON.stringify(data));
  await fs.promises.rename(temp, file);
}

async function fetchPart(base, start, end, expectedTotal, control) {
  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    await control.checkpoint();
    try {
      const url = new URL(base);
      url.searchParams.delete('s');
      url.searchParams.delete('e');
      url.searchParams.set('s', String(start));
      url.searchParams.set('e', String(end));
      const response = await fetch(url, {
        headers: { accept: '*/*', 'accept-encoding': 'identity', 'user-agent': 'ExoPlayer' },
        signal: AbortSignal.timeout(45000)
      });
      if (response.status !== 206) {
        const detail = (await response.text()).slice(0, 200);
        throw new Error('CDN HTTP ' + response.status + ': ' + (detail || 'unexpected response'));
      }
      const match = /^bytes\s+(\d+)-(\d+)\/(\d+)$/i.exec(response.headers.get('content-range') || '');
      if (!match) throw new Error('CDN returned invalid Content-Range');
      const actualStart = Number(match[1]);
      const actualEnd = Number(match[2]);
      const total = Number(match[3]);
      if (actualStart !== start || actualEnd < start || actualEnd > end ||
          actualEnd >= total || !Number.isSafeInteger(total) ||
          (expectedTotal != null && total !== expectedTotal)) {
        throw new Error('CDN returned an inconsistent byte range');
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length !== actualEnd - actualStart + 1) throw new Error('CDN range was truncated');
      return { start: actualStart, end: actualEnd, total, bytes };
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 350 * (attempt + 1)));
    }
  }
  throw new Error('Range request failed after 4 attempts: ' + (lastError?.message || 'unknown error'));
}

async function downloadVideo({ source, target, checkpointDir, itemKey = '', control, onProgress }) {
  const base = new URL(source);
  if (base.protocol !== 'https:' || !CDN_HOST.test(base.hostname) || base.port) {
    throw new Error('Invalid video CDN host');
  }
  await fs.promises.mkdir(checkpointDir, { recursive: true });
  await fs.promises.mkdir(path.dirname(target), { recursive: true });

  const key = fingerprint(source, itemKey);
  const partFile = path.join(checkpointDir, key + '.mp4.part');
  const checkpointFile = partFile + '.json';
  const first = await fetchPart(source, 0, CHUNK_SIZE - 1, null, control);
  const total = first.total;
  if (!Number.isSafeInteger(total) || total <= 0) throw new Error('CDN returned an invalid video size');

  const count = Math.ceil(total / CHUNK_SIZE);
  let positions = Array.from({ length: count }, (_, index) => index * CHUNK_SIZE);
  try {
    const saved = JSON.parse(await fs.promises.readFile(checkpointFile, 'utf8'));
    if (saved.fingerprint === key && saved.total === total && saved.chunkSize === CHUNK_SIZE &&
        Array.isArray(saved.positions) && saved.positions.length === count &&
        saved.positions.every((position, index) => Number.isSafeInteger(position) &&
          position >= index * CHUNK_SIZE && position <= Math.min((index + 1) * CHUNK_SIZE, total))) {
      positions = saved.positions;
    } else {
      await fs.promises.rm(partFile, { force: true });
      await fs.promises.rm(checkpointFile, { force: true });
    }
  } catch {
    await fs.promises.rm(checkpointFile, { force: true });
  }

  const handle = await fs.promises.open(partFile, fs.existsSync(partFile) ? 'r+' : 'w+');
  let checkpointChain = Promise.resolve();
  const persist = () => {
    const snapshot = positions.slice();
    checkpointChain = checkpointChain.then(() => saveCheckpoint(checkpointFile, {
      fingerprint: key, total, chunkSize: CHUNK_SIZE, positions: snapshot
    }));
    return checkpointChain;
  };
  try {
    const stat = await handle.stat();
    if (stat.size !== total) {
      await handle.truncate(total);
      positions = Array.from({ length: count }, (_, index) => index * CHUNK_SIZE);
      await persist();
    }
    onProgress(completedBytes(positions), total);

    let firstPart = first;
    let nextIndex = 0;
    const worker = async () => {
      while (true) {
        await control.checkpoint();
        const index = nextIndex++;
        if (index >= count) return;
        const chunkStart = index * CHUNK_SIZE;
        const chunkEnd = Math.min(chunkStart + CHUNK_SIZE - 1, total - 1);
        let cursor = positions[index];
        let pending = index === 0 && cursor === chunkStart ? firstPart : null;
        while (cursor <= chunkEnd) {
          await control.checkpoint();
          const part = pending || await fetchPart(source, cursor, chunkEnd, total, control);
          pending = null;
          if (part.start !== cursor || part.end > chunkEnd || part.bytes.length === 0) {
            throw new Error('CDN returned a non-contiguous byte range');
          }
          let written = 0;
          while (written < part.bytes.length) {
            const result = await handle.write(part.bytes, written, part.bytes.length - written, part.start + written);
            if (!result.bytesWritten) throw new Error('Could not write video chunk to disk');
            written += result.bytesWritten;
          }
          await handle.sync();
          cursor = part.end + 1;
          positions[index] = cursor;
          await persist();
          onProgress(completedBytes(positions), total);
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: WORKERS }, worker));
      await checkpointChain;
      if (completedBytes(positions) !== total) throw new Error('Download incomplete');
    } catch (error) {
      await checkpointChain.catch(() => {});
      if (control.cancelled) {
        await fs.promises.rm(partFile, { force: true });
        await fs.promises.rm(checkpointFile, { force: true });
        await fs.promises.rm(checkpointFile + '.tmp', { force: true });
      }
      throw error;
    }
  } finally {
    await handle.close();
  }

  await fs.promises.copyFile(partFile, target);
  await fs.promises.rm(partFile, { force: true });
  await fs.promises.rm(checkpointFile, { force: true });
  return { bytes: total };
}

module.exports = { downloadVideo };
