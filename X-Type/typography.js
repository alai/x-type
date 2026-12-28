const XType = (() => {
  // Each read-only Draft block gets its own language and line height. Atomic
  // sections can contain tables or embeds, so only process their text cells.
  const articleViews = ['twitterArticleRichTextView', 'longformRichTextComponent'];
  const target = [
    '[data-testid="tweetText"]',
    '[data-testid="twitter-article-title"]',
    ...articleViews.flatMap(id => {
      const body = '[data-testid="' + id + '"]';
      return [body + ' [data-block="true"]:not(section)', body + ' th', body + ' td'];
    })
  ].join(',');
  const tracked = target + ',[data-xt-base]';
  const translation = '.immersive-translate-target-wrapper,.immersive-translate-target-inner,.immersive-translate-target-translation-block-wrapper';
  const excludedStates = new Map([['role','button'], ['contenteditable','true']]);
  const skip = ['button', 'pre', 'code', 'svg', 'script', 'style', translation,
    ...Array.from(excludedStates, ([name, value]) => `[${name}="${value}"]`)].join(',');
  const skipInline = skip + ',[aria-hidden="true"]';
  const segments = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
  const han = /\p{Script=Han}/u;
  const western = /\p{Script=Latin}/u;
  const cjkPunctuation = /[\u3000-\u303f\uff01-\uff60]/u;
  const wrappers = new WeakMap();
  const edited = new WeakSet();
  const pending = new Set();
  const removedPieces = new Set();
  const insertedText = new Set();
  let frame = 0;
  let active = false;

  function paragraphLanguage(text, hint) {
    const chinese = han.test(text);
    const latin = western.test(text);
    if (chinese && !latin) return 'zh';
    if (latin && !chinese) return 'latin';
    if (hint) return hint;
    return chinese ? 'zh' : 'latin';
  }

  function runs(text, base) {
    const list = [];
    let previous = base;
    for (const {segment} of segments.segment(text)) {
      let lang = previous;
      if (han.test(segment) || cjkPunctuation.test(segment)) lang = 'zh';
      else if (western.test(segment) || /^[0-9]/.test(segment)) lang = 'latin';
      else if (/^[“”‘’—…\s]/u.test(segment)) lang = base;
      const last = list.at(-1);
      if (last && last.lang === lang) last.text += segment;
      else list.push({lang, text: segment});
      previous = lang;
    }
    return list;
  }

  // Keep the original Text object in its parent so a framework may update or
  // remove it by reference. Generated siblings exist only for mixed typography.
  function restore(root, retained = null) {
    for (const wrapper of root.querySelectorAll('[data-xt-pieces]')) {
      const saved = wrappers.get(wrapper);
      if (!saved || wrapper.closest(translation)) continue;
      const translated = wrapper.querySelectorAll(translation);
      if (translated.length && retained && saved.node.parentNode === wrapper.parentNode &&
          !edited.has(saved.node) && !saved.node.data) {
        retained.set(saved.node, saved.text);
        continue;
      }
      if (!edited.has(saved.node) && saved.node.data === '') saved.node.data = saved.text;
      // A translator can attach its output inside one of our generated spans.
      // Keep the outermost translation subtree intact when releasing the span.
      const anchor = saved.node.parentNode === wrapper.parentNode ? saved.node : wrapper;
      for (const el of [...translated].reverse()) {
        if (!el.parentElement.closest(translation)) anchor.after(el);
      }
      edited.delete(saved.node);
      wrapper.remove();
    }
    root.removeAttribute('data-xt-text');
    root.querySelectorAll('[data-xt-text]').forEach(el => {
      if (!el.closest(translation)) el.removeAttribute('data-xt-text');
    });
    delete root.dataset.xtBase;
    delete root.dataset.xtMultiline;
  }

  function layout(root) {
    if (root.closest(translation)) return;
    if (!root.matches(target) || root.closest(skip)) { restore(root); return; }
    const language = root.lang.toLowerCase().split('-')[0];
    if (['ja','ko','ar','he','ru','uk','th','hi'].includes(language)) { restore(root); return; }
    const retained = new Map();
    restore(root, retained);
    const hint = language === 'zh' ? 'zh' : language && language !== 'und' ? 'latin' : null;
    const paragraphs = [''];
    const entries = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
        if (node.matches(skipInline) || node.matches(target) || wrappers.has(node)) return NodeFilter.FILTER_REJECT;
        return node.tagName === 'BR' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType !== Node.TEXT_NODE) { paragraphs.push(''); continue; }
      const text = retained.get(node) || node.data;
      if (!text) continue;
      const offset = paragraphs.length - 1;
      const lines = text.split('\n');
      paragraphs[offset] += lines[0];
      paragraphs.push(...lines.slice(1));
      if (!retained.has(node)) entries.push({node, lines, offset});
    }
    if (!entries.length && !retained.size) return;
    const all = paragraphs.join(' ');
    if (!han.test(all) && !western.test(all) && !hint) return;
    const base = paragraphLanguage(all, hint);
    const languages = paragraphs.map(p => paragraphLanguage(p, base));
    const mixed = languages.some(lang => lang !== base);
    root.dataset.xtBase = base;
    if (mixed) root.dataset.xtMultiline = '';
    for (const {node, lines, offset} of entries) {
      const pieces = [];
      lines.forEach((line, index) => {
        const lang = languages[offset + index];
        const ending = index < lines.length - 1 ? '\n' : '';
        for (const part of runs(line + ending, lang)) pieces.push({...part, line: lang});
      });
      // Apply weight only to leaves so an inline word can retain the author's
      // weight even when the surrounding script has an explicit override.
      if (!mixed && pieces.every(p => p.lang === base) && node.parentElement.childNodes.length === 1) {
        node.parentElement.dataset.xtText = base;
        continue;
      }
      const wrapper = document.createElement('span');
      wrapper.dataset.xtPieces = '';
      for (const piece of pieces) {
        const span = document.createElement('span');
        span.dataset.xtRun = piece.lang;
        span.dataset.xtLine = piece.line;
        span.textContent = piece.text;
        wrapper.append(span);
      }
      edited.delete(node);
      wrappers.set(wrapper, {node, text: node.data});
      node.before(wrapper);
      node.data = '';
    }
  }

  function collect(records) {
    for (const record of records) {
      const owner = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
      if (owner?.closest(translation)) continue;
      if (record.type === 'childList' && [...record.addedNodes, ...record.removedNodes].every(
        node => node.nodeType === Node.ELEMENT_NODE && node.matches(translation))) continue;
      if (record.type === 'characterData') edited.add(record.target);
      const attr = record.attributeName;
      const root = owner?.closest(tracked);
      // A photo viewer changes accessibility on the background timeline.
      // Only hidden descendants within the text affect its layout.
      if (attr === 'aria-hidden') {
        if (root && owner !== root && (record.oldValue === 'true') !== (owner.getAttribute(attr) === 'true')) {
          pending.add(root);
        }
        continue;
      }
      const excludedValue = excludedStates.get(attr);
      if (excludedValue) {
        const wasExcluded = record.oldValue === excludedValue;
        const isExcluded = owner.getAttribute(attr) === excludedValue;
        if (wasExcluded === isExcluded) continue;
      }
      if (root) pending.add(root);
      const readerChanged = attr === 'data-testid' &&
        (articleViews.includes(owner.dataset.testid) || articleViews.includes(record.oldValue));
      if (excludedValue || readerChanged) {
        owner.querySelectorAll(tracked).forEach(block => pending.add(block));
      }
      // A virtualized timeline may retain and later reuse a detached post.
      for (const node of record.removedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches('[data-xt-base]')) pending.add(node);
        node.querySelectorAll('[data-xt-base]').forEach(post => pending.add(post));
        // If the site removed just the generated sibling, recover its source.
        const saved = wrappers.get(node);
        if (saved && saved.node.isConnected && !saved.node.data && !edited.has(saved.node)) {
          // Defer until after all mutation records, including site edits, are read.
          removedPieces.add(node);
        }
      }
      for (const node of record.addedNodes) {
        if (root && node.nodeType === Node.TEXT_NODE) insertedText.add(node);
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(target)) pending.add(node);
        node.querySelectorAll(target).forEach(post => pending.add(post));
      }
    }
  }

  function restoreRemovedPieces() {
    for (const piece of removedPieces) {
      const {node, text} = wrappers.get(piece);
      if (piece.isConnected || !node.isConnected || node.data || edited.has(node)) continue;
      // A refresh may replace our span with the same text next to the empty
      // source node. Only recover the source if the text is actually missing.
      const replaced = [node.previousSibling, node.nextSibling].some(
        sibling => insertedText.has(sibling) && sibling.data === text);
      if (!replaced) node.data = text;
    }
    removedPieces.clear();
    insertedText.clear();
  }

  function watch() {
    observer.observe(document.body, {childList: true, subtree: true, characterData: true,
      attributes: true, attributeOldValue: true,
      attributeFilter: ['lang','data-testid','data-block','data-xt-base','aria-hidden', ...excludedStates.keys()]});
  }
  function flush() {
    frame = 0;
    collect(observer.takeRecords());
    observer.disconnect();
    try {
      restoreRemovedPieces();
      for (const root of pending) {
        if (root.isConnected) layout(root);
        else restore(root);
      }
    } finally {
      pending.clear();
      if (active) watch();
    }
  }
  const observer = new MutationObserver(records => {
    collect(records);
    if (pending.size && !frame) frame = requestAnimationFrame(flush);
  });

  function enable(value) {
    if (active === value) return;
    active = value;
    if (active) {
      document.querySelectorAll(target).forEach(root => pending.add(root));
      flush();
    } else {
      collect(observer.takeRecords());
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      restoreRemovedPieces();
      for (const root of pending) restore(root);
      pending.clear();
      document.querySelectorAll('[data-xt-base]').forEach(root => {
        if (!root.closest(translation)) restore(root);
      });
    }
  }
  return {enable};
})();
