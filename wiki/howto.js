'use strict';
window.SBGuide = {
  trade(item) {
    // The supply and scale scenes draw the transaction themselves.
    if (item.category === 'Supplies' || item.id === 'iron:scale') return '';
    const offer = /^Buy (?:(\d+) )?for (\d+) emeralds from (.+?)\./.exec(item.steps[0]);
    if (!offer) return '';
    const line = document.createElement('div');
    line.className = 'offer';
    const price = document.createElement('strong');
    price.textContent = offer[2] + ' emeralds' + (offer[1] ? ' for ' + offer[1] : '');
    const seller = offer[3].replace(/\ba /g, '');
    line.append(price, seller[0].toUpperCase()+seller.slice(1));
    return line.outerHTML;
  },
  // Keep demonstrations self-running with no control bar. Keyboard users
  // can still pause, inspect individual steps, and resume a reduced-motion scene.
  motion(root, start, advance) {
    const pref = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const options = {signal:events.signal};
    let running = !pref.matches;
    root.tabIndex = 0;
    root.setAttribute('aria-keyshortcuts','Space ArrowLeft ArrowRight');
    root.setAttribute('aria-description','Space pauses or resumes. Arrow keys move through the demonstration.');
    root.addEventListener('keydown', e=>{
      if (![' ','Enter','ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      if (e.key.startsWith('Arrow')) {
        start(running=false);
        advance(e.key==='ArrowLeft' ? -1 : 1);
      } else if (!e.repeat) start(running=!running);
    }, options);
    pref.addEventListener('change',()=>start(running=!pref.matches),options);
    start(running);
    return () => events.abort();
  },
  mount(item, root) {
    for (const scene of window.SBScenes || []) {
      try {
        const cleanup = scene(item, root);
        if (typeof cleanup === 'function') return cleanup;
      } catch (error) {
        console.warn('Scene unavailable', error);
        break;
      }
    }
    // Show a single control hint if the device cannot start a WebGL context.
    const text = document.createElement('p');
    text.textContent = item.id.startsWith('iron:mobile/') && !item.id.endsWith('_tag')
      ? 'Right-click to start. Tap Shift on green.' : item.steps.find(s => !s.startsWith('Buy '));
    root.replaceChildren(text);
    return () => {};
  }
};
