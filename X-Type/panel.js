(async () => {
  const fields = {
    size: {label: '字号', min: 12, max: 32, step: 0.5, unit: 'px'},
    height: {label: '行高', min: 1.1, max: 2.4, step: 0.05, unit: '×'},
    space: {label: '字间距', min: -0.04, max: 0.15, step: 0.005, unit: 'em'}
  };
  const smoothingModes = new Map([
    ['', '跟随原帖'], ['auto', '浏览器自动'], ['antialiased', '灰阶抗锯齿'],
    ['subpixel-antialiased', '亚像素抗锯齿'], ['none', '关闭抗锯齿']
  ]);
  const defaults = {...XTypeThemes.defaults, enabled: true, 'zh.font': 'PingFang SC', 'latin.font': 'Helvetica Neue',
    'zh.size': 18, 'latin.size': 17, 'zh.height': 1.75, 'latin.height': 1.5,
    'zh.space': 0.02, 'latin.space': 0, 'zh.weight': 0, 'latin.weight': 0,
    'zh.smoothing': '', 'latin.smoothing': ''};
  const values = {...defaults};
  const controls = new Map();
  const pickers = new Map();
  const stacks = {};
  function validate(key, val) {
    if (Object.hasOwn(XTypeThemes.defaults, key)) return XTypeThemes.validate(key, val);
    const field = key.split('.')[1];
    if (key === 'enabled') return typeof val === 'boolean' ? val : defaults[key];
    if (field === 'font') return typeof val === 'string' && val.trim() ? val.trim().slice(0, 200) : defaults[key];
    if (field === 'smoothing') return smoothingModes.has(val) ? val : '';
    if (field === 'weight') return Number.isInteger(val) && val >= 100 && val <= 900 && val % 50 === 0 ? val : 0;
    const {min,max} = fields[field];
    return Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : defaults[key];
  }

  const host = document.createElement('div');
  host.id = 'x-type-controls';
  host.style.cssText = 'display:block;align-self:stretch;flex:none;min-width:0;';
  const shadow = host.attachShadow({mode:'closed'});
  shadow.innerHTML = `
    <style>
      * {box-sizing:border-box}
      [hidden] {display:none!important}
      .ui {--bg:#fff;--ink:#0f1419;--soft:#536471;--edge:#cfd9de;--fill:#f7f9f9;
        color-scheme:light;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink)}
      .ui[data-theme="dark"] {color-scheme:dark;--bg:#000;--ink:#e7e9ea;--soft:#a0a8af;--edge:#41474c;--fill:#171a1c}
      .ui[data-theme="dim"] {color-scheme:dark;--bg:#15202b;--ink:#f1f3f5;--soft:#a9b6c2;--edge:#435464;--fill:#202f3c}
      .ui[data-theme="palette"] {color-scheme:var(--xt-theme-scheme);
        --bg:var(--xt-theme-panel);--ink:var(--xt-theme-ink);--soft:var(--xt-theme-muted);
        --edge:var(--xt-theme-border);--fill:var(--xt-theme-hover);--accent:var(--xt-theme-link)}
      .ui[data-theme="palette"] #open[aria-expanded=true] {color:var(--accent)}
      .theme-row {display:flex;align-items:center;gap:8px;margin:12px 0;border-bottom:1px solid var(--edge);padding-bottom:12px}
      .theme-row select {margin:0;min-width:0}
      #theme-filter {width:auto}
      #theme {flex:1}
      #custom-colors {display:flex;gap:16px;margin:0 0 12px}
      #custom-colors label {display:flex;align-items:center;gap:5px}
      input[type=color] {width:25px;height:24px;padding:1px;border:1px solid var(--edge);border-radius:4px;background:var(--bg);cursor:pointer}
      button,input,select {font:inherit;color:inherit}
      button,select,input[type=range],input[type=checkbox] {cursor:pointer}
      :is(button,input,select):focus-visible {outline:2px solid var(--accent,#1d9bf0);outline-offset:2px}
      #close {display:grid;place-items:center;border-radius:50%;padding:0}
      #open {display:flex;align-items:center;width:100%;background:transparent;border:0;padding:0;
        text-align:start;line-height:1.2}
      .nav-item {display:inline-flex;align-items:center;height:100%;max-width:100%;border-radius:999px;
        padding-inline:var(--icon-inset,12px) 14px;gap:var(--label-gap,16px)}
      .nav-item:has([hidden]) {padding-inline-end:var(--icon-inset,12px)}
      .nav-glyph {display:grid;place-items:center;width:var(--icon-size,26px);height:var(--icon-size,26px);
        font:600 calc(var(--icon-size,26px) * .76)/1 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:-.07em}
      #open:hover .nav-item,#open[aria-expanded=true] .nav-item,#close:hover {background:var(--fill)}
      section {position:fixed;inset:auto;margin:0;color:var(--ink);width:min(428px,calc(100vw - 16px));
        max-height:calc(100dvh - 16px);overflow:auto;background:var(--bg);border:1px solid var(--edge);
        border-radius:14px;padding:16px;box-shadow:0 5px 24px #0003}
      header,footer,.top {display:flex;align-items:center;justify-content:space-between;gap:8px}
      h2 {margin:0;font-size:17px;font-weight:700}
      #close {border:0;background:none;width:28px;height:28px;font-size:21px}
      #columns {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin:11px 0 16px}
      fieldset {border:0;padding:0;margin:0;min-width:0}
      legend {font-size:14px;font-weight:650;margin-bottom:9px;padding:0}
      label {display:block;font-size:12px;color:var(--soft)}
      select,form input {width:100%;height:33px;padding:4px 6px;background:var(--fill);
        border:1px solid var(--edge);border-radius:6px;color:var(--ink);font-size:13px}
      select {margin-top:3px}
      form {display:flex;gap:4px;margin-top:6px}
      form input {min-width:0}
      form button {background:var(--ink);color:var(--bg);border:0;border-radius:6px;white-space:nowrap;font-size:12px}
      .feedback:not(:empty),#status:not(:empty) {margin-top:5px;color:var(--soft);font-size:12px;overflow-wrap:anywhere}
      .choose-file {background:none;border:0;padding:2px 0;text-decoration:underline;color:var(--ink);font-size:12px}
      .metric {margin-top:10px}
      .posts-settings {margin:0 0 14px;border-bottom:1px solid var(--edge);padding-bottom:10px}
      .posts-settings summary {cursor:pointer;font-size:13px}
      #posts-settings {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px 12px}
      #posts-settings label {display:flex;align-items:center;justify-content:space-between;gap:4px}
      #posts-settings :is(select,input):not([type=checkbox]) {width:55%;min-width:0;margin:0}
      #posts-settings input[type=checkbox] {width:auto;height:auto}
      #posts-settings > div {grid-column:1/-1}
      #posts-settings button {padding:4px 8px}
      output {font-variant-numeric:tabular-nums;color:var(--ink)}
      input[type=range] {display:block;width:100%;margin:5px 0 0;accent-color:var(--accent,var(--ink))}
      footer {border-top:1px solid var(--edge);padding-top:11px}
      footer label {font-size:13px;color:var(--ink);cursor:pointer}
      input[type=checkbox] {accent-color:var(--accent,var(--ink));vertical-align:middle}
      #reset {border:0;background:none;color:var(--soft);font-size:12px}
      #reset:hover {text-decoration:underline}
      @media(max-width:370px){#columns {grid-template-columns:1fr}}
    </style>
    <div class="ui" lang="zh-CN">
      <section popover="manual" id="panel" aria-labelledby="title" role="dialog" hidden>
        <header><h2 id="title" lang="en">Typography</h2><button id="close" aria-label="关闭">×</button></header>
        <div class="theme-row"><label for="theme">主题</label>
          <select id="theme-filter" aria-label="按明暗筛选主题">
            <option value="">全部</option><option value="light">浅色</option><option value="dark">深色</option>
          </select>
          <select id="theme"></select>
        </div>
        <div id="custom-colors" hidden></div>
        <details class="posts-settings"><summary>新帖提示</summary><form id="posts-settings"></form></details>
        <div id="columns"></div>
        <footer><label><input id="enabled" type="checkbox"> 启用自定义排版</label><button id="reset">恢复默认值</button></footer>
        <div id="status" role="status"></div>
      </section>
      <button id="open" lang="en" aria-label="Typography" aria-expanded="false" aria-controls="panel" title="Typography" aria-haspopup="dialog"><span class="nav-item"><span class="nav-glyph" aria-hidden="true">Aa</span><span id="nav-label">Typography</span></span></button>
    </div>`;
  const get = id => shadow.getElementById(id);
  const ui = shadow.querySelector('.ui');
  XTypeNewPosts.mountPanel(get('posts-settings'));
  const themeSelect = get('theme');
  const themeFilter = get('theme-filter');
  const currentTheme = new Option('', 'outside-filter');
  currentTheme.disabled = currentTheme.hidden = true;
  function syncThemeSelection() {
    themeSelect.value = values.theme;
    if (themeSelect.selectedIndex < 0) {
      currentTheme.text = '当前 · ' + XTypeThemes.options.get(values.theme);
      currentTheme.selected = true;
    }
  }
  function filterThemes() {
    themeSelect.replaceChildren(currentTheme);
    for (const [value,label] of XTypeThemes.optionsForScheme(themeFilter.value)) {
      themeSelect.add(new Option(label,value));
    }
    syncThemeSelection();
  }
  themeFilter.onchange = filterThemes;
  filterThemes();
  themeSelect.onchange = () => {
    change('theme', themeSelect.value);
    commit('theme');
  };
  for (const [role, caption] of Object.entries(XTypeThemes.colors)) {
    const label = document.createElement('label');
    label.textContent = caption;
    const input = document.createElement('input');
    input.type = 'color';
    const key = 'custom.' + role;
    controls.set(key, {input});
    input.oninput = () => change(key,input.value);
    input.onchange = () => { change(key,input.value); commit(key); };
    label.append(input);
    get('custom-colors').append(label);
  }
  function syncTheme() {
    if (values.theme) {
      ui.dataset.theme = 'palette';
      return;
    }
    let el = document.querySelector('main') || document.body;
    let rgb;
    while (el && !rgb) {
      const channels = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
      if (channels && (channels.length === 3 || channels[3] > 0.9)) rgb = channels;
      el = el.parentElement;
    }
    const dark = rgb ? Math.max(...rgb.slice(0,3)) < 138 : matchMedia('(prefers-color-scheme:dark)').matches;
    ui.dataset.theme = dark ? (rgb && rgb[2] - rgb[0] > 8 ? 'dim' : 'dark') : 'light';
  }
  let themeFrame = 0;
  function scheduleTheme() {
    if (!themeFrame) themeFrame = requestAnimationFrame(() => { themeFrame = 0; syncTheme(); });
  }
  const themeObserver = new MutationObserver(scheduleTheme);
  for (const el of [document.documentElement, document.body, document.getElementById('react-root')].filter(Boolean)) {
    themeObserver.observe(el, {attributes:true, attributeFilter:['class','style','data-theme'], childList:true});
  }
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', scheduleTheme);
  for (const [lang, title] of [['zh','中文'],['latin','西文']]) {
    const group = document.createElement('fieldset');
    group.innerHTML = `<legend>${title}</legend>
      <label>字体<select aria-label="${title}字体"></select></label>
      <form hidden><input aria-label="${title}字体名称" maxlength="120" placeholder="字体名称" autocomplete="off" required>
      <button type="submit">应用</button></form><div class="feedback" role="status"></div>
      <button class="choose-file" type="button" hidden>选取字体文件…</button>
      <input type="file" accept=".ttf,.otf,.woff,.woff2" hidden>`;
    const key = lang + '.font';
    pickers.set(lang, XTypeFonts.install(group, lang, defaults[key], (font, persist) => {
      stacks[lang] = font.stack;
      change(key, font.name);
      if (persist) commit(key);
    }, () => values.enabled));
    function addSelect(field, label, options, parse) {
      const row = document.createElement('label');
      row.className = 'metric';
      row.textContent = label;
      const input = document.createElement('select');
      input.setAttribute('aria-label', title + label);
      for (const [value, caption] of options) input.add(new Option(caption, value));
      const name = lang + '.' + field;
      controls.set(name, {input});
      input.onchange = () => {
        change(name, parse(input.value));
        commit(name);
      };
      row.append(input);
      group.append(row);
    }
    const weights = new Map([[0, '跟随原帖']]);
    const weightNames = {300:'细', 400:'常规', 500:'中等', 600:'半粗', 700:'粗'};
    for (let n = 100; n <= 900; n += 50) {
      weights.set(n, weightNames[n] ? n + ' · ' + weightNames[n] : String(n));
    }
    addSelect('weight', '字重', weights, Number);
    addSelect('smoothing', '字体平滑', smoothingModes, String);
    for (const [key,spec] of Object.entries(fields)) {
      const row = document.createElement('label');
      row.className = 'metric';
      row.innerHTML = `<span class="top"><span>${spec.label}</span><output></output></span>
        <input type="range" min="${spec.min}" max="${spec.max}" step="${spec.step}">`;
      const input = row.querySelector('input');
      const name = lang + '.' + key;
      controls.set(name, {input, output:row.querySelector('output')});
      input.addEventListener('input', () => change(name, input.valueAsNumber));
      input.addEventListener('change', () => commit(name));
      group.append(row);
    }
    group.append(group.querySelector('.feedback'), group.querySelector('.choose-file'));
    get('columns').append(group);
  }
  controls.set('enabled', {input:get('enabled')});
  function render() {
    XTypeThemes.apply(values);
    syncThemeSelection();
    get('custom-colors').hidden = values.theme !== 'custom';
    syncTheme();
    for (const lang of ['zh','latin']) {
      const font = values[lang + '.font'];
      const prefix = '--xt-' + lang + '-';
      const css = document.documentElement.style;
      const fallback = lang === 'zh' ? '"PingFang SC","Microsoft YaHei",sans-serif' : 'Arial,sans-serif';
      // Imported font IDs contain the file hash and name. Keep both out of page CSS.
      const family = stacks[lang] || (font.startsWith('file:') ? '' : CSS.escape(font));
      css.setProperty(prefix + 'font', family ? family + ',' + fallback : fallback);
      const smoothing = values[lang + '.smoothing'];
      document.documentElement.toggleAttribute('data-xt-smoothing-' + lang, Boolean(smoothing));
      css.setProperty(prefix + 'smoothing', smoothing);
      const weight = values[lang + '.weight'];
      document.documentElement.toggleAttribute('data-xt-weight-' + lang, weight > 0);
      css.setProperty(prefix + 'weight', String(weight));
      css.setProperty(prefix + 'size', values[lang + '.size'] + 'px');
      css.setProperty(prefix + 'line', values[lang + '.size'] * values[lang + '.height'] + 'px');
      const spacing = values[lang + '.space'];
      css.setProperty(prefix + 'space', spacing === 0 ? 'normal' : spacing + 'em');
    }
    XType.enable(values.enabled);
    for (const [key,{input,output}] of controls) {
      if (key === 'enabled') input.checked = values[key];
      else if (input !== shadow.activeElement || input.type !== 'text') input.value = values[key];
      if (output) output.value = values[key] + ' ' + fields[key.split('.')[1]].unit;
    }
  }
  function change(key, value) {
    values[key] = validate(key, value);
    render();
  }
  async function save(settings) {
    try {
      await chrome.storage.local.set(settings);
      get('status').textContent = '';
    } catch {
      get('status').textContent = '设置未保存，请刷新页面后重试。';
    }
  }
  function commit(key) {
    return save({[key]:values[key]});
  }
  get('enabled').onchange = event => {
    change('enabled',event.target.checked);
    commit('enabled');
  };
  get('reset').onclick = () => {
    Object.assign(values, defaults);
    themeFilter.value = '';
    filterThemes();
    syncFonts();
    render();
    save({...defaults});
  };
  function openPanel(open, returnFocus = true) {
    if (open) {
      syncTheme();
      if (!catalogueTask) catalogueTask = XTypeFonts.loadCatalogue().then(() => {
        for (const picker of pickers.values()) picker.choices();
      });
    }
    const panel = get('panel');
    if (open) {
      panel.hidden = false;
      panel.showPopover();
      positionPanel();
    } else {
      panel.hidePopover();
      panel.hidden = true;
    }
    get('open').setAttribute('aria-expanded', String(open));
    if (open || returnFocus) (open ? get('close') : get('open')).focus({preventScroll:true});
  }
  get('open').onclick = () => openPanel(get('panel').hidden);
  get('close').onclick = () => openPanel(false);
  shadow.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape' && !get('panel').hidden) openPanel(false);
  });
  shadow.addEventListener('keyup', event => event.stopPropagation());
  let catalogueTask;
  function syncFonts() {
    for (const [lang,picker] of pickers) {
      delete stacks[lang];
      picker.sync(values[lang + '.font']);
    }
  }
  const stored = await chrome.storage.local.get(Object.keys(defaults));
  for (const [key, value] of Object.entries(stored)) values[key] = validate(key, value);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [key, entry] of Object.entries(changes)) {
      if (!Object.hasOwn(defaults, key)) continue;
      const value = validate(key, entry.newValue);
      if (value === values[key]) continue;
      values[key] = value;
      if (key.endsWith('.font')) {
        const lang = key.split('.')[0];
        delete stacks[lang];
        pickers.get(lang).sync(value);
      }
    }
    render();
  });
  syncTheme();
  const positionPanel = mountXTypeNavigation(host, get('open'), get('nav-label'), get('panel'), focus => openPanel(false, focus));
  syncFonts();
  render();
})();
