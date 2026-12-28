// Imported files stay in the extension's origin, including across PWA restarts.
let database;
function fontDatabase() {
  if (!database) database = new Promise((resolve, reject) => {
    const open = indexedDB.open('x-type-fonts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('fonts');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => { database = null; reject(open.error); };
  });
  return database;
}
async function fileRequest({type, key, data}) {
  if (!/^file:[a-f0-9]{64}$/.test(key)) throw Error('Invalid font ID');
  const write = type === 'xt-store-font';
  const db = await fontDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fonts', write ? 'readwrite' : 'readonly');
    const store = tx.objectStore('fonts');
    const request = write ? store.put(data, key) : store.get(key);
    tx.oncomplete = () => resolve(write ? true : request.result ?? null);
    tx.onabort = () => reject(tx.error);
  });
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message?.type === 'xt-font-list') {
    chrome.fontSettings.getFontList().then(respond, () => respond([]));
  } else if (['xt-read-font','xt-store-font'].includes(message?.type)) {
    fileRequest(message).then(respond, () => respond(null));
  } else return;
  return true;
});
