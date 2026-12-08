(() => {
  'use strict';
  const get = (id) => document.getElementById(id);
  const prefix = 'qds.snapshot.r2.';
  const modeKey = prefix + 'mode';
  const originalKey = prefix + 'original.seed';
  const revision = '?v=20261208-r2';
  let active = null;
  let busy = false;
  let remembered = false;

  function storageGet(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }
  function storageSet(key, value) {
    try { sessionStorage.setItem(key, value); return true; } catch { return false; }
  }
  function storageRemove(key) {
    try { sessionStorage.removeItem(key); } catch {}
  }
  function inform(message) { get('snapshot-status').textContent = message; }
  function lock(on) {
    busy = on;
    for (const id of ['snapshot-select', 'snapshot-demo', 'snapshot-cancel', 'snapshot-resume', 'snapshot-clear']) {
      get(id).disabled = on;
    }
  }
  function showEntry() {
    get('shell').hidden = true;
    get('snapshot-entry').hidden = false;
    get('snapshot-cancel').hidden = !active;
    get('snapshot-resume').hidden = !remembered || active === 'original';
    get('snapshot-clear').hidden = !remembered && active !== 'original';
    inform('');
    get('snapshot-select').focus();
  }
  function showApp() {
    get('snapshot-entry').hidden = true;
    get('shell').hidden = false;
  }
  function loadLocalScript(filename) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = filename + revision;
      script.onload = resolve;
      script.onerror = () => reject(new Error('页面组件加载失败，请刷新后重试。'));
      document.head.appendChild(script);
    });
  }
  async function start(kind, seed) {
    if (active) {
      if (active === kind) { showApp(); return; }
      if (!storageSet(modeKey, kind)) throw new Error('当前浏览器不支持保存标签页状态，请新开页面选择数据。');
      location.reload();
      return;
    }
    if (kind === 'original') window.QDS_DATA = seed;
    else await loadLocalScript('data.js');
    window.QDS_SOURCE = Object.freeze({
      kind,
      editsKey: prefix + kind + '.edits',
      permissionsKey: prefix + kind + '.permissions'
    });
    await loadLocalScript('permissions.js');
    await loadLocalScript('app.js');
    active = kind;
    storageSet(modeKey, kind);
    get('snapshot-switch').textContent = kind === 'original' ? '原始业务快照' : '脱敏演示数据';
    showApp();
  }
  async function guarded(fn) {
    if (busy) return;
    lock(true);
    try { await fn(); }
    catch (error) { inform(error?.message || '文件读取失败，请重新选择。'); }
    finally { lock(false); }
  }
  async function restored() {
    const text = storageGet(originalKey);
    if (!text) throw new Error('请选择原始数据文件。');
    try { return await window.QDSSnapshotReader.verifyStored(JSON.parse(text)); }
    catch {
      forgetOriginal();
      throw new Error('保存的快照不完整，请重新选择原始文件。');
    }
  }
  function forgetOriginal() {
    for (const key of [originalKey, prefix + 'original.edits', prefix + 'original.permissions']) storageRemove(key);
    if (storageGet(modeKey) === 'original') storageRemove(modeKey);
    remembered = false;
  }
  get('snapshot-switch').addEventListener('click', showEntry);
  get('snapshot-cancel').addEventListener('click', showApp);
  get('snapshot-resume').addEventListener('click', () => guarded(async () => start('original', await restored())));
  get('snapshot-select').addEventListener('click', () => get('snapshot-file').click());
  get('snapshot-demo').addEventListener('click', () => guarded(() => start('demo')));
  get('snapshot-clear').addEventListener('click', () => {
    if (!confirm('清除本标签页的原始快照及其测试修改？本机原始文件会保留。')) return;
    forgetOriginal();
    if (active === 'original') { location.reload(); return; }
    showEntry();
    inform('已清除本次原始快照。');
  });
  get('snapshot-file').addEventListener('change', (event) => guarded(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    inform('正在核对原始快照…');
    const data = await window.QDSSnapshotReader.read(file);
    if (!storageSet(originalKey, JSON.stringify(data))) {
      throw new Error('当前标签页的存储空间不足，无法保留原始快照。请打开私用离线包内的 index.html。');
    }
    remembered = true;
    await start('original', data);
  }));

  remembered = storageGet(originalKey) !== null;
  const mode = storageGet(modeKey);
  showEntry();
  if (mode === 'demo') guarded(() => start('demo'));
  else if (mode === 'original' && remembered) guarded(async () => start('original', await restored()));
})();
