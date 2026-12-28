const XTypeFonts = (() => {
  const presets = {
    zh: ['PingFang SC', 'Songti SC', 'FZJuZhenXinFangK', 'FZJuZhenXinFang-R-JF', 'Noto Serif CJK SC', 'Microsoft YaHei'],
    latin: ['Helvetica Neue', 'Georgia', 'Arial', 'Times New Roman', 'Verdana']
  };
  const resolved = new Map();
  let catalogue = [];
  let sequence = 0;
  function clean(name) {
    return name.trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  }
  function detectFamily(name, lang) {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx || !name) return false;
    const sample = lang === 'zh' ? '永風国春日阅读' : 'iWamQr458';
    for (const fallback of ['monospace', 'serif', 'sans-serif']) {
      const measure = stack => {
        ctx.font = '48px ' + stack;
        const m = ctx.measureText(sample);
        return [m.width, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent, m.actualBoundingBoxRight, m.actualBoundingBoxLeft];
      };
      const baseline = measure(fallback);
      if (measure(CSS.escape(name) + ',' + fallback).some((n,i) => n !== baseline[i])) return true;
    }
    return false;
  }
  const filePrefix = 'file:';
  function fileLabel(name) {
    return name.startsWith(filePrefix) ? name.slice(name.indexOf('|') + 1) : name;
  }
  async function loadFileFace(name, buffer) {
    if (resolved.has(name)) return resolved.get(name);
    const alias = 'XTypeFile' + (++sequence);
    const face = new FontFace(alias, buffer);
    await face.load();
    document.fonts.add(face);
    const result = {name, stack:alias};
    resolved.set(name, result);
    return result;
  }
  async function importFile(file) {
    if (file.size > 32 * 1024 * 1024) throw Error('请选择小于 32 MB 的字体文件。');
    const bytes = await file.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const key = filePrefix + [...digest].map(n => n.toString(16).padStart(2, '0')).join('');
    const name = key + '|' + file.name.slice(0, 110);
    const result = await loadFileFace(name, bytes);
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    if (!await chrome.runtime.sendMessage({type:'xt-store-font', key, data:base64})) {
      throw Error('未能在扩展中保存字体。');
    }
    return result;
  }
  async function resolve(raw, lang) {
    if (raw.startsWith(filePrefix)) {
      if (resolved.has(raw)) return resolved.get(raw);
      const data = await chrome.runtime.sendMessage({type:'xt-read-font', key:raw.split('|')[0]});
      if (!data) return null;
      return loadFileFace(raw, Uint8Array.from(atob(data), c => c.charCodeAt(0)));
    }
    const text = clean(raw);
    if (!text) return null;
    const item = catalogue.find(f => [f.fontId, f.displayName].some(n => n?.toLowerCase() === text.toLowerCase()));
    const name = item?.fontId || text;
    const key = lang + ':' + name;
    if (resolved.has(key)) return resolved.get(key);
    let stack = CSS.escape(name);
    if (!detectFamily(name, lang)) {
      // local() can resolve a full face or PostScript name which CSS font-family
      // alone does not recognize. Register the loaded face for rendering.
      const alias = 'XTypeLocal' + (++sequence);
      const sources = [...new Set([name, item?.displayName].filter(Boolean))];
      const face = new FontFace(alias, sources.map(n => 'local(' + CSS.escape(n) + ')').join(','));
      try {
        await face.load();
        document.fonts.add(face);
        stack += ',' + alias;
      } catch {
        // Common CJK system fonts can have exactly the same metrics as all
        // three fallback stacks. A Latin sample also identifies the family.
        if (!item || !detectFamily(name, 'latin')) return null;
      }
    }
    const result = {name, stack};
    resolved.set(key, result);
    return result;
  }
  function install(container, lang, initial, onApply, isEnabled) {
    const select = container.querySelector('select');
    const form = container.querySelector('form');
    const input = form.querySelector('input');
    const file = container.querySelector('input[type=file]');
    const chooseFile = container.querySelector('.choose-file');
    const status = container.querySelector('[role="status"]');
    let selected = initial;
    let request = 0;
    function choices() {
      select.replaceChildren();
      const used = new Set();
      function group(label, fonts) {
        const group = document.createElement('optgroup');
        group.label = label;
        for (const {fontId,displayName} of fonts) {
          if (used.has(fontId)) continue;
          used.add(fontId);
          group.append(new Option(displayName || fontId, fontId));
        }
        if (group.childElementCount) select.append(group);
      }
      group('常用字体', presets[lang].map(fontId => catalogue.find(f => f.fontId === fontId) || {
        fontId, displayName: fontId === 'FZJuZhenXinFangK' ? '方正聚珍新仿 GBK' : fontId
      }));
      group('本机字体', catalogue);
      if (!used.has(selected)) select.add(new Option(fileLabel(selected), selected));
      select.add(new Option('输入字体名称…', ''));
      select.add(new Option('选取字体文件…', ':browse'));
      select.value = form.hidden ? selected : '';
    }
    async function apply(raw, notify = true) {
      const token = ++request;
      let font;
      try {
        font = raw instanceof File ? await importFile(raw) : await resolve(raw, lang);
      } catch (error) {
        if (token !== request) return;
        status.textContent = raw instanceof File ? (error.message?.includes('字体') ? error.message : '无法载入该文件，请选择 TTF、OTF 或 WOFF 字体。') : '无法载入已保存的字体，请重新选取。';
        chooseFile.hidden = false;
        return;
      }
      if (token !== request) return;
      if (!font) {
        status.textContent = '浏览器未识别此字体，可选取本机字体文件。';
        chooseFile.hidden = false;
        if (form.hidden) select.value = selected;
        return;
      }
      chooseFile.hidden = true;
      selected = font.name;
      form.hidden = true;
      choices();
      onApply(font, notify);
      status.textContent = notify ? (isEnabled() ? '已应用 · ' : '已选择，排版已暂停 · ') + fileLabel(selected) : '';
    }
    select.onchange = () => {
      ++request;
      status.textContent = '';
      chooseFile.hidden = true;
      if (select.value === ':browse') {
        form.hidden = true;
        select.value = selected;
        file.click();
        return;
      }
      form.hidden = select.value !== '';
      if (form.hidden) apply(select.value);
      else { input.value = ''; input.focus(); }
    };
    chooseFile.onclick = () => file.click();
    file.onchange = () => {
      const picked = file.files[0];
      if (picked) apply(picked);
      file.value = '';
    };
    form.onsubmit = event => {
      event.preventDefault();
      apply(input.value);
    };
    input.oninput = () => { ++request; status.textContent = ''; };
    choices();
    return {
      choices,
      sync(name) {
        chooseFile.hidden = true;
        selected = name;
        form.hidden = true;
        choices();
        return apply(name, false);
      }
    };
  }
  async function loadCatalogue() {
    try {
      catalogue = await chrome.runtime.sendMessage({type:'xt-font-list'}) || [];
    } catch { catalogue = []; }
  }
  return {install, loadCatalogue};
})();
