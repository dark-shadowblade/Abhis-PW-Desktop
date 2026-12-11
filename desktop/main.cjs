const { app, BrowserWindow, shell, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { downloadVideo } = require('./native-downloader.cjs');
const { startServer } = require('../server/server.cjs');

let server;
const downloadRoot = () => path.join(app.getPath('desktop'), 'Mine Study');
const indexPath = () => path.join(app.getPath('userData'), 'mine-study-downloads.json');
function readDownloadIndex() {
  try { return JSON.parse(fs.readFileSync(indexPath(), 'utf8')); } catch { return []; }
}
function writeDownloadIndex(records) {
  fs.mkdirSync(path.dirname(indexPath()), { recursive: true });
  const temp = indexPath() + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(records, null, 2));
  fs.renameSync(temp, indexPath());
}
function safeDownloadPath(value) {
  const root = path.resolve(downloadRoot());
  const target = path.resolve(String(value || ''));
  if (target !== root && !target.startsWith(root + path.sep)) throw new Error('Invalid download path');
  return target;
}
function notify(title, body) {
  if (Notification.isSupported()) new Notification({ title, body }).show();
}
const activeDownloads = new Map();
const nativeDownloads = new Map();
const pendingDownloads = new Map();

function safeFilename(value) {
  const name = path.basename(String(value || 'study-material').replace(/[\\/:*?"<>|]/g, '_')).trim();
  return name || 'study-material';
}

function sendDownload(webContents, channel, payload) {
  if (webContents && !webContents.isDestroyed()) webContents.send(channel, payload);
}

async function createWindow() {
  server = await startServer({ downloadsRoot: downloadRoot() });
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 620,
    backgroundColor: '#090d18',
    title: "Abhi's PW",
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.webContents.session.on('will-download', (event, item, contents) => {
    const queue = pendingDownloads.get(contents.id) || [];
    const task = queue.shift();
    if (!queue.length) pendingDownloads.delete(contents.id);
    else pendingDownloads.set(contents.id, queue);
    if (!task) return;

    const rootDirectory = downloadRoot();
    const segments = String(task.folderPath || '').split(/[\\/]+/).map(safeFilename).filter(Boolean);
    const directory = path.resolve(rootDirectory, ...segments);
    if (directory !== rootDirectory && !directory.startsWith(rootDirectory + path.sep)) {
      throw new Error('Invalid download folder');
    }
    fs.mkdirSync(directory, { recursive: true });
    const savePath = path.join(directory, safeFilename(task.filename));
    item.setSavePath(savePath);
    activeDownloads.set(task.id, { item, contents });

    const report = state => sendDownload(contents, 'download:progress', {
      id: task.id,
      state,
      received: item.getReceivedBytes(),
      total: item.getTotalBytes(),
      filename: task.filename
    });
    item.on('updated', (_event, state) => report(state));
    item.once('done', (_event, state) => {
      activeDownloads.delete(task.id);
      if (state === 'completed') {
        const records = readDownloadIndex().filter(record => record.path !== savePath);
        records.unshift({
          id: task.id, title: task.title || path.basename(savePath), category: task.category || path.basename(path.dirname(savePath)),
          itemKey: task.itemKey || '', video: Boolean(task.video), filename: path.basename(savePath),
          folderPath: task.folderPath || '', batch: task.batch || null, subject: task.subject || null, chapter: task.chapter || null, contentId: task.contentId || '', type: task.type || 'videos', thumbnail: task.thumbnail || '', path: savePath, bytes: item.getReceivedBytes(),
          completed: Date.now()
        });
        writeDownloadIndex(records);
        notify('Download complete', task.title || path.basename(savePath));
      } else {
        notify('Download interrupted', task.title || path.basename(savePath));
      }
      sendDownload(contents, 'download:done', {
        id: task.id,
        state,
        received: item.getReceivedBytes(),
        total: item.getTotalBytes(),
        filename: task.filename,
        path: state === 'completed' ? savePath : '',
        error: state === 'completed' ? '' : 'Download interrupted'
      });
    });
    report('progress');
  });

  ipcMain.handle('download:start', (event, task) => {
    if (!task || !task.id || !(task.url || task.source)) throw new Error('Invalid download request');
    const requestUrl = new URL(task.video ? (task.source || task.url) : task.url);
    if (!['http:', 'https:'].includes(requestUrl.protocol)) throw new Error('Unsupported download URL');
    if (task.video) {
      const id = String(task.id);
      const rootDirectory = downloadRoot();
      const segments = String(task.folderPath || '').split(/[\\/]+/).map(safeFilename).filter(Boolean);
      const directory = path.resolve(rootDirectory, ...segments);
      if (directory !== rootDirectory && !directory.startsWith(rootDirectory + path.sep)) throw new Error('Invalid download folder');
      fs.mkdirSync(directory, { recursive: true });
      const savePath = path.join(directory, safeFilename(task.filename));
      const control = {
        paused: false, cancelled: false,
        async checkpoint() {
          while (this.paused && !this.cancelled) await new Promise(resolve => setTimeout(resolve, 150));
          if (this.cancelled) throw new Error('Download cancelled');
        }
      };
      nativeDownloads.set(id, { control, sender: event.sender, task });
      const report = (received, total) => sendDownload(event.sender, 'download:progress', {
        id, state: 'progress', received, total, filename: task.filename
      });
      (async () => {
        try {
          const result = await downloadVideo({
            source: requestUrl.toString(), target: savePath,
            checkpointDir: path.join(app.getPath('userData'), 'download-resume'),
            itemKey: String(task.itemKey || ''), control, onProgress: report
          });
          const records = readDownloadIndex().filter(record => path.resolve(record.path) !== path.resolve(savePath));
          records.unshift({
            id, title: String(task.title || task.filename), category: String(task.category || ''),
            itemKey: String(task.itemKey || ''), video: true, filename: path.basename(savePath),
            folderPath: String(task.folderPath || ''), batch: task.batch || null, subject: task.subject || null, chapter: task.chapter || null, contentId: task.contentId || '', type: task.type || 'videos', thumbnail: task.thumbnail || '', path: savePath, bytes: result.bytes, completed: Date.now()
          });
          writeDownloadIndex(records);
          notify('Download complete', String(task.title || task.filename));
          sendDownload(event.sender, 'download:done', {
            id, state: 'completed', received: result.bytes, total: result.bytes,
            filename: task.filename, path: savePath, error: ''
          });
        } catch (error) {
          const state = control.cancelled ? 'cancelled' : 'interrupted';
          if (!control.cancelled) notify('Download failed', String(task.title || task.filename) + ': ' + error.message);
          sendDownload(event.sender, 'download:done', {
            id, state, received: 0, total: 0, filename: task.filename, path: '',
            error: error.message || 'Download failed'
          });
        } finally {
          nativeDownloads.delete(id);
        }
      })();
      return { ok: true };
    }
    const queue = pendingDownloads.get(event.sender.id) || [];
    queue.push({
      id: String(task.id), filename: safeFilename(task.filename), folderPath: String(task.folderPath || ''),
      title: String(task.title || task.filename), category: String(task.category || ''),
      itemKey: String(task.itemKey || ''), video: Boolean(task.video), batch: task.batch || null, subject: task.subject || null, chapter: task.chapter || null, contentId: task.contentId || '', type: task.type || 'videos', thumbnail: task.thumbnail || ''
    });
    pendingDownloads.set(event.sender.id, queue);
    event.sender.downloadURL(requestUrl.toString());
    return { ok: true };
  });
  ipcMain.handle('download:pause', (_event, id) => {
    const native = nativeDownloads.get(String(id));
    if (native) { native.control.paused = true; return { ok: true }; }
    const task = activeDownloads.get(String(id));
    if (!task || task.item.getState() !== 'progressing' || task.item.isPaused()) return { ok: false };
    task.item.pause();
    return { ok: true };
  });
  ipcMain.handle('download:resume', (_event, id) => {
    const native = nativeDownloads.get(String(id));
    if (native) { native.control.paused = false; return { ok: true }; }
    const task = activeDownloads.get(String(id));
    if (!task || !task.item.isPaused() || !task.item.canResume()) return { ok: false };
    task.item.resume();
    return { ok: true };
  });
  ipcMain.handle('download:cancel', (event, id) => {
    const key = String(id);
    const native = nativeDownloads.get(key);
    if (native) { native.control.cancelled = true; native.control.paused = false; return { ok: true }; }
    const task = activeDownloads.get(key);
    if (task && !['completed', 'cancelled'].includes(task.item.getState())) {
      task.item.cancel();
      return { ok: true };
    }
    // A task can be cancelled before Chromium emits will-download.
    const queue = pendingDownloads.get(event.sender.id) || [];
    const index = queue.findIndex(entry => entry.id === key);
    if (index >= 0) {
      queue.splice(index, 1);
      if (queue.length) pendingDownloads.set(event.sender.id, queue);
      else pendingDownloads.delete(event.sender.id);
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('downloads:list', () => {
    const root = downloadRoot();
    const indexed = readDownloadIndex();
    const known = new Map(indexed.map(record => [path.resolve(record.path), record]));
    const found = [];
    const walk = directory => {
      if (!fs.existsSync(directory)) return;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile() && !/\\.(part|tmp|json|crdownload)$/i.test(entry.name)) {
          const stat = fs.statSync(full);
          if (stat.size <= 0) continue;
          const old = known.get(path.resolve(full)) || {};
          found.push({
            ...old, id: old.id || path.relative(root, full), title: old.title || path.basename(full, path.extname(full)),
            category: old.category || path.basename(path.dirname(full)), filename: path.basename(full),
            path: full, bytes: stat.size, completed: old.completed || stat.mtimeMs,
            video: old.video ?? /\\.(mp4|m4v|webm|mkv)$/i.test(full),
            itemKey: old.itemKey || '', folderPath: path.relative(root, path.dirname(full))
          });
        }
      }
    };
    walk(root);
    return found.sort((a, b) => Number(b.completed) - Number(a.completed));
  });
  ipcMain.handle('downloads:delete', (_event, filePath) => {
    const target = safeDownloadPath(filePath);
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) return { ok: false };
    fs.unlinkSync(target);
    writeDownloadIndex(readDownloadIndex().filter(record => path.resolve(record.path) !== target));
    return { ok: true };
  });
  ipcMain.handle('downloads:open', async (_event, filePath) => {
    const target = safeDownloadPath(filePath);
    if (!fs.existsSync(target)) return { ok: false, error: 'File not found' };
    const error = await shell.openPath(target);
    return error ? { ok: false, error } : { ok: true };
  });
  ipcMain.handle('downloads:local-url', (_event, filePath) => {
    const target = safeDownloadPath(filePath);
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) throw new Error('Downloaded file not found');
    return 'http://127.0.0.1:4173/local-media?path=' + encodeURIComponent(target);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadURL('http://127.0.0.1:4173');
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { if (server) server.close(); });
