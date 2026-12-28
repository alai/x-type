// Surface, ink, accent and link colors from Codex desktop 26.1201.41126 appearance presets.
const XTypeThemes = (() => {
  const presets = {
    'absolutely-dark': {label:'Absolutely Dark', surface:'#2d2d2b', ink:'#f9f9f7', accent:'#cc7d5e', link:'#e6beaf'},
    'absolutely-light': {label:'Absolutely Light', surface:'#f9f9f7', ink:'#2d2d2b', accent:'#cc7d5e', link:'#7a4b38'},
    'ayu': {label:'Ayu', surface:'#10141c', ink:'#bfbdb6', accent:'#e6b450', link:'#f3daa8'},
    'catppuccin-dark': {label:'Catppuccin Dark', surface:'#1e1e2e', ink:'#cdd6f4', accent:'#cba6f7', link:'#e5d3fb'},
    'catppuccin-light': {label:'Catppuccin Light', surface:'#eff1f5', ink:'#4c4f69', accent:'#8839ef', link:'#52228f'},
    'codex-dark': {label:'Codex Dark', surface:'#181818', ink:'#ffffff', accent:'#339cff', link:'#339cff'},
    'codex-light': {label:'Codex Light', surface:'#ffffff', ink:'#1a1c1f', accent:'#339cff', link:'#0169cc'},
    'dracula': {label:'Dracula', surface:'#282a36', ink:'#f8f8f2', accent:'#ff79c6', link:'#ffbce3'},
    'everforest-dark': {label:'Everforest Dark', surface:'#2d353b', ink:'#d3c6aa', accent:'#a7c080', link:'#d3e0c0'},
    'everforest-light': {label:'Everforest Light', surface:'#fdf6e3', ink:'#5c6a72', accent:'#93b259', link:'#586b35'},
    'github-dark': {label:'GitHub Dark', surface:'#0d1117', ink:'#e6edf3', accent:'#1f6feb', link:'#b1cdf8'},
    'github-light': {label:'GitHub Light', surface:'#ffffff', ink:'#1f2328', accent:'#0969da', link:'#074fa4'},
    'gruvbox-dark': {label:'Gruvbox Dark', surface:'#282828', ink:'#ebdbb2', accent:'#458588', link:'#bed4d5'},
    'gruvbox-light': {label:'Gruvbox Light', surface:'#fbf1c7', ink:'#3c3836', accent:'#458588', link:'#295052'},
    'linear-dark': {label:'Linear Dark', surface:'#0f0f11', ink:'#e3e4e6', accent:'#606acc', link:'#b0b5e6'},
    'linear-light': {label:'Linear Light', surface:'#fcfcfd', ink:'#1b1b1b', accent:'#5e6ad2', link:'#47509e'},
    'lobster': {label:'Lobster', surface:'#111827', ink:'#e4e4e7', accent:'#ff5c5c', link:'#ffaeae'},
    'material': {label:'Material', surface:'#212121', ink:'#eeffff', accent:'#80cbc4', link:'#c0e5e2'},
    'matrix': {label:'Matrix', surface:'#040805', ink:'#b8ffca', accent:'#1eff5a', link:'#1eff5a'},
    'monokai': {label:'Monokai', surface:'#272822', ink:'#f8f8f2', accent:'#99947c', link:'#cccabe'},
    'night-owl': {label:'Night Owl', surface:'#011627', ink:'#d6deeb', accent:'#44596b', link:'#bec5cb'},
    'nord': {label:'Nord', surface:'#2e3440', ink:'#d8dee9', accent:'#88c0d0', link:'#c4e0e8'},
    'notion-dark': {label:'Notion Dark', surface:'#191919', ink:'#d9d9d8', accent:'#3183d8', link:'#98c1ec'},
    'notion-light': {label:'Notion Light', surface:'#ffffff', ink:'#37352f', accent:'#3183d8', link:'#2562a2'},
    'og': {label:'OG', surface:'#343541', ink:'#d1d5db', accent:'#10a37f', link:'#abdfd2'},
    'one-dark': {label:'One Dark', surface:'#282c34', ink:'#abb2bf', accent:'#4d78cc', link:'#c1d0ed'},
    'one-light': {label:'One Light', surface:'#fafafa', ink:'#383a42', accent:'#526fff', link:'#314399'},
    'oscurange': {label:'Oscurange', surface:'#0b0b0f', ink:'#e6e6e6', accent:'#f9b98c', link:'#f9b98c'},
    'proof': {label:'Proof', surface:'#f5f3ed', ink:'#2f312d', accent:'#3d755d', link:'#2e5846'},
    'raycast-dark': {label:'Raycast Dark', surface:'#101010', ink:'#fefefe', accent:'#ff6363', link:'#ffb1b1'},
    'raycast-light': {label:'Raycast Light', surface:'#ffffff', ink:'#030303', accent:'#ff6363', link:'#993b3b'},
    'rose-pine-dark': {label:'Rose Pine Dark', surface:'#232136', ink:'#e0def4', accent:'#ea9a97', link:'#f5cdcb'},
    'rose-pine-light': {label:'Rose Pine Light', surface:'#faf4ed', ink:'#575279', accent:'#d7827e', link:'#814e4c'},
    'sentry': {label:'Sentry', surface:'#2d2935', ink:'#e6dff9', accent:'#7055f6', link:'#cdc4fc'},
    'solarized-dark': {label:'Solarized Dark', surface:'#002b36', ink:'#839496', accent:'#d30102', link:'#f0a6a6'},
    'solarized-light': {label:'Solarized Light', surface:'#fdf6e3', ink:'#657b83', accent:'#b58900', link:'#6d5200'},
    'temple': {label:'Temple', surface:'#02120c', ink:'#c7e6da', accent:'#e4f222', link:'#e4f222'},
    'tokyo-night': {label:'Tokyo Night', surface:'#1a1b26', ink:'#a9b1d6', accent:'#3d59a1', link:'#bbc5de'},
    'vercel-dark': {label:'Vercel Dark', surface:'#000000', ink:'#ededed', accent:'#006efe', link:'#80b7ff'},
    'vercel-light': {label:'Vercel Light', surface:'#ffffff', ink:'#171717', accent:'#006aff', link:'#0050bf'},
    'vscode-plus-dark': {label:'VS Code Plus Dark', surface:'#1e1e1e', ink:'#d4d4d4', accent:'#007acc', link:'#a6d0ed'},
    'vscode-plus-light': {label:'VS Code Plus Light', surface:'#ffffff', ink:'#000000', accent:'#007acc', link:'#005c99'},
    'xcode-dark': {label:'Xcode Dark', surface:'#1f1f24', ink:'#ffffff', accent:'#5482ff', link:'#aac1ff'},
    'xcode-light': {label:'Xcode Light', surface:'#ffffff', ink:'#000000', accent:'#0e0eff', link:'#0b0bbf'}
  };
  const options = new Map([['', '跟随 X'], ...Object.entries(presets).map(([key,p]) => [key,p.label]), ['custom','自定义']]);
  const colors = {surface:'背景', ink:'正文', accent:'强调色'};
  const defaults = {theme:'', 'custom.surface':'#040805', 'custom.ink':'#b8ffca', 'custom.accent':'#1eff5a'};
  function validate(key, value) {
    if (key === 'theme') return options.has(value) ? value : '';
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : defaults[key];
  }
  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(c => parseInt(c,16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return channels[0]*0.2126 + channels[1]*0.7152 + channels[2]*0.0722;
  }
  function colorScheme(surface) {
    return luminance(surface) > 0.179 ? 'light' : 'dark';
  }
  function optionsForScheme(scheme) {
    return [...options].filter(([id]) => !scheme || !presets[id] || colorScheme(presets[id].surface) === scheme);
  }
  // Chromium uses the first matching theme-color. Keep X's own entries for normal tabs
  // and for switching back to the native theme.
  const windowColor = document.createElement('meta');
  const appWindow = '(display-mode: standalone), (display-mode: window-controls-overlay)';
  let windowSurface = '';
  let observedHead;
  const windowObserver = new MutationObserver(syncWindowColor);
  function syncWindowColor() {
    const head = document.head;
    if (observedHead !== head) {
      windowObserver.disconnect();
      observedHead = head;
      windowObserver.observe(document.documentElement, {childList:true});
      if (head) windowObserver.observe(head, {childList:true});
      windowObserver.observe(windowColor, {attributes:true, attributeFilter:['name','media','content']});
    }
    if (!head) return;
    if (windowColor.name !== 'theme-color') windowColor.name = 'theme-color';
    if (windowColor.getAttribute('media') !== appWindow) windowColor.setAttribute('media', appWindow);
    if (windowColor.content !== windowSurface) windowColor.content = windowSurface;
    if (head.firstElementChild !== windowColor) head.prepend(windowColor);
  }
  let applied = '';
  function apply(values) {
    const root = document.documentElement;
    const theme = values.theme;
    const custom = theme === 'custom';
    const {surface, ink, accent, link} = presets[theme] || {
      surface:values['custom.surface'], ink:values['custom.ink'], accent:values['custom.accent']
    };
    const signature = custom ? [theme,surface,ink,accent].join('/') : theme;
    if (applied === signature) return;
    applied = signature;
    if (!theme) {
      windowObserver.disconnect();
      observedHead = undefined;
      windowColor.remove();
      delete root.dataset.xtTheme;
      for (const role of ['surface','ink','accent','link','scheme','on-accent']) root.style.removeProperty('--xt-theme-' + role);
      return;
    }
    windowSurface = surface;
    syncWindowColor();
    const bg = luminance(surface), highlight = luminance(accent);
    const contrast = (Math.max(bg,highlight) + 0.05) / (Math.min(bg,highlight) + 0.05);
    const variables = {surface, ink, accent, link:link || (contrast >= 4.5 ? accent : ink),
      scheme:colorScheme(surface), 'on-accent':highlight > 0.179 ? '#000' : '#fff'};
    for (const [role, value] of Object.entries(variables)) root.style.setProperty('--xt-theme-' + role, value);
    root.dataset.xtTheme = theme;
  }
  return {options, optionsForScheme, colors, defaults, validate, apply};
})();
