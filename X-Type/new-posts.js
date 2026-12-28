// Keep X's own new-post action and shortcut. Only replace its presentation.
const XTypeNewPosts = (() => {
  const defaults = {enabled:true, position:'end', style:'ghost', label:'新帖', fontSize:12,
    opacity:0.85, hoverFull:true, showAvatars:false, keyFlash:true};
  const settings = {...defaults};
  const prefix = 'newPosts.';
  const originalSelector = '[data-testid="pillLabel"], [data-testid="pill"]';
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'xt-new-posts';
  button.title = '加载新帖子（快捷键 .）';
  button.setAttribute('aria-keyshortcuts', '.');
  const arrow = document.createElement('span');
  arrow.className = 'xt-posts-arrow';
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent = '↑';
  const avatars = document.createElement('span');
  avatars.className = 'xt-posts-avatars';
  avatars.setAttribute('aria-hidden','true');
  const label = document.createElement('span');
  label.className = 'xt-posts-label';
  button.append(arrow, avatars, label);

  let original = null, frame = 0, previewTimer = 0, flashTimer = 0, avatarSignature = '';
  function findOriginal() {
    const node = document.querySelector(originalSelector);
    return node?.closest('button,[role="button"],[data-testid="pill"]') || node?.parentElement || null;
  }
  function findSlot() {
    const column = document.querySelector('[data-testid="primaryColumn"]');
    const tabs = column?.querySelector('nav [role="tablist"]');
    if (!tabs || tabs.closest('article')) return null;
    const nav = tabs.closest('nav');
    // The home header has a scrolling tab strip and a separate manage button.
    // Stay in the header's flex row, outside the scrollable tab list.
    const manage = column.querySelector('button[aria-label="Manage timelines"]') ||
      column.querySelector('button:has(path[d="M11 11V4h2v7h7v2h-7v7h-2v-7H4v-2h7z"])');
    if (manage) {
      let strip = tabs;
      while (strip.parentElement !== column && !strip.parentElement.contains(manage)) strip = strip.parentElement;
      if (strip.parentElement !== column) {
        let end = manage;
        while (end.parentElement !== strip.parentElement) end = end.parentElement;
        return {parent:strip.parentElement, before:settings.position === 'start' ? strip : end};
      }
    }
    // Other timelines may omit the manage control. Use a separate in-flow row.
    return {parent:nav.parentElement, before:settings.position === 'start' ? nav : nav.nextElementSibling};
  }
  function sync() {
    frame = 0;
    const next = settings.enabled ? findOriginal() : null;
    if (next !== original) original?.removeAttribute('data-xt-posts-replaced');
    original = next;
    const hidden = settings.position === 'hidden';
    const slot = settings.enabled && !hidden && (original || previewTimer || flashTimer) ? findSlot() : null;
    if (original) original.toggleAttribute('data-xt-posts-replaced', hidden || Boolean(slot));
    if (!slot) {
      button.remove();
      return;
    }
    const title = settings.label.trim() || original?.querySelector('[data-testid="pillLabel"]')?.textContent.trim() ||
      original?.textContent.trim() || '新帖';
    if (label.textContent !== title) label.textContent = title;
    button.setAttribute('aria-label', '加载新帖子 · ' + title);
    button.disabled = !original;
    button.dataset.style = settings.style;
    button.toggleAttribute('data-hover-full', settings.hoverFull);
    button.style.setProperty('--xt-posts-opacity', settings.opacity);
    button.style.fontSize = settings.fontSize + 'px';
    const urls = settings.showAvatars && original ? [...original.querySelectorAll('img')].slice(0,3).map(i=>i.currentSrc || i.src) : [];
    const signature = JSON.stringify(urls);
    if (avatarSignature !== signature) {
      avatarSignature = signature;
      avatars.replaceChildren(...urls.map(url => { const img = new Image(); img.alt = ''; img.src = url; return img; }));
    }
    if (slot.before !== button && (button.parentNode !== slot.parent || button.nextElementSibling !== slot.before)) {
      slot.parent.insertBefore(button,slot.before);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  button.onclick = () => { findOriginal()?.click(); schedule(); };
  window.addEventListener('keydown', e => {
    if (e.key !== '.' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !settings.keyFlash || !button.isConnected || button.disabled) return;
    if (e.composedPath().some(el => el.isContentEditable || el.matches?.('input,textarea,select,[role="textbox"],#x-type-controls'))) return;
    button.classList.remove('xt-posts-flash');
    void button.offsetWidth;
    button.classList.add('xt-posts-flash');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flashTimer = 0; button.classList.remove('xt-posts-flash'); schedule(); },750);
  },true);

  let panel;
  function updateControls() {
    if (!panel) return;
    for (const key of Object.keys(defaults)) {
      const input = panel.elements.namedItem(key);
      if (input.type === 'checkbox') input.checked = settings[key];
      else if (input.value !== String(settings[key])) input.value = settings[key];
    }
  }
  function set(key,value) {
    settings[key] = value;
    schedule();
    return chrome.storage.sync.set({[prefix + key]:value});
  }
  function mountPanel(form) {
    panel = form;
    form.innerHTML = `
      <label>启用新帖提示<input type="checkbox" name="enabled"></label>
      <label>位置<select name="position"><option value="end">标签栏末端</option><option value="start">标签栏起始处</option><option value="hidden">隐藏提示</option></select></label>
      <label>样式<select name="style"><option value="ghost">轻量文字</option><option value="subtle">细描边</option><option value="dot">主题色圆点</option><option value="solid">主题色填充</option></select></label>
      <label>文字<input name="label" type="text" placeholder="留空使用 X 原文"></label>
      <label>字号<input name="fontSize" type="number" min="9" max="18"></label>
      <label>不透明度<input name="opacity" type="range" min=".2" max="1" step=".05"></label>
      <label>显示头像<input name="showAvatars" type="checkbox"></label>
      <label>悬停时完全显示<input name="hoverFull" type="checkbox"></label>
      <label>按 . 键时高亮<input name="keyFlash" type="checkbox"></label>
      <div><button type="button" name="preview">预览 4 秒</button> <button type="button" name="restore">恢复提示默认值</button></div>`;
    form.onsubmit = e => e.preventDefault();
    form.onchange = e => {
      const el = e.target;
      if (!Object.hasOwn(defaults,el.name)) return;
      if (!el.checkValidity() || (el.type === 'number' && !el.value)) { updateControls(); return; }
      set(el.name, el.type === 'checkbox' ? el.checked : typeof defaults[el.name] === 'number' ? el.valueAsNumber : el.value);
    };
    form.elements.preview.onclick = () => {
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => { previewTimer = 0; schedule(); },4000);
      schedule();
    };
    form.elements.restore.onclick = () => {
      Object.assign(settings,defaults);
      updateControls();
      schedule();
      chrome.storage.sync.set(Object.fromEntries(Object.entries(defaults).map(([k,v])=>[prefix+k,v])));
    };
    updateControls();
  }
  const storedDefaults = Object.fromEntries(Object.entries(defaults).map(([k,v])=>[prefix+k,v]));
  chrome.storage.sync.get(storedDefaults).then(stored => {
    for (const k of Object.keys(defaults)) settings[k] = stored[prefix+k];
    updateControls();
    new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true,
      attributes:true,attributeFilter:['data-testid','src']});
    schedule();
  });
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area !== 'sync') return;
    for (const k of Object.keys(defaults)) if (changes[prefix+k]) settings[k] = changes[prefix+k].newValue ?? defaults[k];
    updateControls();
    schedule();
  });
  return {mountPanel};
})();
