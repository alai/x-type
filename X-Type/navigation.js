// Use the visible home link to distinguish the side rail from timeline tabs.
function mountXTypeNavigation(host, button, label, panel, closePanel) {
  const homeLinks = 'a[data-testid="AppTabBar_Home_Link"],a[href="/home"]';
  const moreLinks = '[data-testid="AppTabBar_More_Menu"]';
  let nav, reference, frame = 0;

  function positionPanel() {
    if (panel.hidden) return;
    const anchor = button.getBoundingClientRect();
    const rail = nav.getBoundingClientRect();
    const pad = 8;
    const left = Math.min(rail.right + pad, innerWidth - panel.offsetWidth - pad);
    const top = Math.min(anchor.top, innerHeight - panel.offsetHeight - pad);
    panel.style.left = Math.max(pad, left) + 'px';
    panel.style.top = Math.max(pad, top) + 'px';
  }

  function sync() {
    frame = 0;
    const home = Array.from(document.querySelectorAll(homeLinks)).find(link =>
      link.closest('nav,[role="navigation"]') && link.getBoundingClientRect().width > 0);
    const next = home?.closest('nav,[role="navigation"]');
    if (!next) {
      if (!panel.hidden) closePanel();
      host.remove();
      nav = reference = undefined;
      sizeObserver.disconnect();
      navObserver.disconnect();
      return;
    }
    const more = next.querySelector(moreLinks);
    // Use an inactive row for normal text weight even on the home timeline.
    const sample = more || home;
    let list = next;
    let before = more;
    if (more) {
      // Some layouts group all rows inside a shared wrapper below <nav>.
      list = more.parentElement;
      while (!list.contains(home)) list = list.parentElement;
      while (before.parentElement !== list) before = before.parentElement;
    }
    if (next !== nav || sample !== reference || host.parentElement !== list) {
      if (!panel.hidden) closePanel();
      nav = next;
      reference = sample;
      list.insertBefore(host, before);
      sizeObserver.disconnect();
      navObserver.disconnect();
      navObserver.observe(nav, {subtree:true, attributes:true, attributeFilter:['class','style','hidden']});
      for (const el of [nav, reference, panel]) sizeObserver.observe(el);
    } else if (before && host.nextElementSibling !== before) list.insertBefore(host, before);

    const icon = sample.querySelector('svg');
    const box = sample.getBoundingClientRect();
    const glyph = icon?.getBoundingClientRect();
    const text = [...sample.querySelectorAll('span,[dir="auto"]')].find(el => {
      const rect = el.getBoundingClientRect();
      return el.textContent.trim() && rect.width > 2 && rect.height > 2 && getComputedStyle(el).visibility !== 'hidden';
    });
    label.hidden = !text;
    const style = getComputedStyle(text || sample);
    button.style.fontFamily = style.fontFamily;
    if (text) {
      button.style.fontSize = style.fontSize;
      button.style.fontWeight = style.fontWeight;
    }
    const width = glyph?.width || 26;
    const start = glyph?.width ? glyph.left - host.getBoundingClientRect().left : 12;
    button.style.setProperty('--icon-size', width + 'px');
    button.style.setProperty('--icon-inset', Math.max(0,start) + 'px');
    button.style.setProperty('--label-gap', (text && glyph ? Math.max(0,text.getBoundingClientRect().left - glyph.right) : 16) + 'px');
    button.style.height = (box.height || 48) + 'px';
    positionPanel();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  const navObserver = new MutationObserver(schedule);
  const sizeObserver = new ResizeObserver(schedule);
  new MutationObserver(records => {
    if (!nav?.isConnected || !host.isConnected || records.some(r => nav.contains(r.target))) schedule();
  }).observe(document.body, {childList:true, subtree:true});
  window.addEventListener('resize', schedule);
  document.addEventListener('scroll', () => { if (!panel.hidden) positionPanel(); }, {capture:true, passive:true});
  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !e.composedPath().includes(host)) closePanel(false);
  }, true);
  sync();
  return positionPanel;
}
