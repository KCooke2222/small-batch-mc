(() => {
  'use strict';
  if (window.frameElement?.closest('.sb-peel')) return;
  const root = new URL('./', document.currentScript.src);
  const field = new URL(location.protocol === 'file:' ? 'field/index.html' : 'field/', root);
  const isField = url => url.pathname.startsWith(root.pathname + 'field/');
  const returning = isField(location);
  const key = 'sb-peel:' + root.href;

  function read(name) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key + name));
      const url = new URL(saved.href);
      if (url.origin === root.origin && url.protocol === root.protocol &&
          !url.username && !url.password && url.pathname.startsWith(root.pathname) &&
          !isField(url) && !/%2f|%5c/i.test(url.pathname) &&
          /\/(?:[^/]+\.html)?$/i.test(url.pathname) &&
          Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
    } catch { /* Storage may be disabled. */ }
  }

  function start() {
    const html = document.documentElement;
    const body = document.body;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const host = document.createElement('div');
    host.className = 'sb-peel' + (returning ? ' sb-return' : '');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    host.append(canvas);
    // Keep the controls and the next page outside the clipped document body.
    html.append(host);

    function restore() {
      if (returning) return;
      const saved = read(':restore');
      if (saved?.href !== location.href) return;
      try { sessionStorage.removeItem(key + ':restore'); } catch {}
      requestAnimationFrame(() => scrollTo({left:saved.x, top:saved.y, behavior:'instant'}));
    }
    if (document.readyState === 'complete') restore();
    window.addEventListener('pageshow', restore);

    let width, height, frame, side, drag, raf, turning = false;
    let tipX = 0, tipY = 0;
    const preview = () => Math.min(24, width * .055, height * .06);
    const turnThreshold = () => Math.max(32, Math.min(56, width * .105, height * .105));
    const target = () => returning ? read(':back') ||
      {href:new URL('index.html', root).href, x:0, y:0} : {href:field.href};

    function prepare() {
      const dest = target();
      if (frame?.src === dest.href) return;
      frame?.remove();
      frame = document.createElement('iframe');
      frame.tabIndex = -1;
      frame.inert = true;
      frame.style.clipPath = 'inset(100%)';
      frame.setAttribute('aria-hidden', 'true');
      frame.src = dest.href;
      frame.onload = () => {
        if (returning) {
          try { frame.contentWindow.scrollTo({left:dest.x, top:dest.y, behavior:'instant'}); }
          catch { /* Local files may have opaque origins. */ }
        }
      };
      host.prepend(frame);
    }

    // Work inward and upward from the grabbed corner. Its perpendicular
    // bisector with the pointer gives the crease at every drag angle.
    function fold(right, nx, ny, depth, exposed) {
      ctx.save();
      ctx.translate(right ? width : 0, height);
      ctx.scale(right ? -1 : 1, -1);
      const d = depth * Math.SQRT2;
      const shadeWidth = Math.min(70, depth * .42);
      const shade = ctx.createLinearGradient(nx*depth, ny*depth,
        nx*(depth-shadeWidth), ny*(depth-shadeWidth));
      shade.addColorStop(0, '#000b');
      shade.addColorStop(1, '#0000');
      ctx.fillStyle = shade;
      ctx.beginPath();
      for (const [x,y] of exposed) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fill();

      // Reflect the exposed polygon. Clipping it first keeps the paper
      // finite even for pulls almost parallel to an edge.
      const bend = Math.min(d * .11, 48);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      for (let i=1; i<exposed.length; i++) {
        const [x,y] = exposed[i];
        const offset = 2*(depth - x*nx - y*ny);
        const u = x + nx*offset, v = y + ny*offset;
        if (i === 1) {
          ctx.quadraticCurveTo((tipX+u)/2 - nx*bend, (tipY+v)/2 - ny*bend, u,v);
        } else ctx.lineTo(u,v);
        if (i === exposed.length-1) {
          ctx.quadraticCurveTo((tipX+u)/2 - nx*bend, (tipY+v)/2 - ny*bend, tipX,tipY);
        }
      }
      ctx.closePath();
      const paper = ctx.createLinearGradient(nx*depth,ny*depth,tipX,tipY);
      const stops = returning
        ? ['#504539','#b0a897','#e6dfcb','#aaa899','#716f66','#cac3b1']
        : ['#754524','#e2b778','#fff2cd','#edcd98','#b78a56','#ffe4ae'];
      const span = Math.min(1, 270/d);
      [0,.05*span,.22*span,.55*span,.88,1].forEach((p,i) => paper.addColorStop(p,stops[i]));
      ctx.fillStyle = paper;
      ctx.shadowColor = '#09050499';
      ctx.shadowBlur = Math.min(28, bend * 1.3);
      ctx.shadowOffsetX = (right ? -1 : 1) * bend * .35;
      ctx.shadowOffsetY = -bend * .35;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#fff5d680';
      ctx.stroke();
      ctx.restore();
    }

    function paint() {
      ctx.clearRect(0,0,width,height);
      if (!side) return;
      const depth = Math.hypot(tipX,tipY)/2;
      if (depth < .1) {
        frame.style.clipPath = 'inset(100%)';
        body.style.removeProperty('clip-path');
        return;
      }
      const right = side === buttons[1];
      const nx = tipX/(2*depth), ny = tipY/(2*depth);
      const screenX = u => right ? width-u : u;
      const rect = body.getBoundingClientRect();
      const exposed = [], sheet = [];
      const corners = [[0,0],[width,0],[width,height],[0,height]];
      for (let i=0; i<4; i++) {
        const [x,y] = corners[i], [u,v] = corners[(i+1)%4];
        const start = x*nx + y*ny - depth;
        const end = u*nx + v*ny - depth;
        (start <= 0 ? exposed : sheet).push([x,y]);
        if ((start <= 0) !== (end <= 0)) {
          const t = start/(start-end);
          const cross = [x+(u-x)*t, y+(v-y)*t];
          exposed.push(cross);
          sheet.push(cross);
        }
      }
      const clip = (points,left,top) => !points.length ? 'inset(100%)' :
        'polygon(' + points.map(([u,v]) =>
          `${screenX(u)-left}px ${height-v-top}px`).join(',') + ')';
      body.style.clipPath = clip(sheet,rect.left,rect.top);
      frame.style.clipPath = clip(exposed,0,0);
      fold(right,nx,ny,depth,exposed);
    }

    function animate(to, ms, done) {
      cancelAnimationFrame(raf);
      const fromX = tipX, fromY = tipY, start = performance.now();
      function step(now) {
        const t = motion.matches ? 1 : Math.min(1, Math.max(0, (now-start)/ms));
        const ease = t*t*(3-2*t);
        tipX = fromX + (to-fromX)*ease;
        tipY = fromY + (to-fromY)*ease;
        paint();
        if (t < 1) raf = requestAnimationFrame(step);
        else done?.();
      }
      raf = requestAnimationFrame(step);
    }

    function reset() {
      cancelAnimationFrame(raf);
      turning = false;
      drag = null;
      side?.classList.remove('sb-open');
      side = null;
      host.classList.remove('sb-turning');
      body.classList.remove('sb-clipped');
      body.style.removeProperty('clip-path');
      frame?.remove();
      frame = null;
      paint();
    }

    function close() {
      if (side && !turning && !drag) {
        side.classList.remove('sb-open');
        animate(0, 200, reset);
      }
    }

    function open(button) {
      if (turning || drag) return;
      if (side !== button) {
        side?.classList.remove('sb-open');
        side = button;
        tipX = tipY = 0;
      }
      button.classList.add('sb-open');
      prepare();
      body.classList.add('sb-clipped');
      animate(preview(), 240);
    }

    function turn(button) {
      if (turning || drag) return;
      open(button);
      turning = true;
      host.classList.add('sb-turning');
      const dest = target();
      function navigate() {
        try {
          if (returning) sessionStorage.setItem(key + ':restore', JSON.stringify(dest));
          else sessionStorage.setItem(key + ':back', JSON.stringify({
            href:location.href, x:scrollX, y:scrollY
          }));
        } catch { /* Navigation still works without session storage. */ }
        location.assign(dest.href);
      }
      if (motion.matches) navigate();
      else animate(width + height + 100, 560, navigate);
    }

    let suppressClick = false;
    const buttons = ['left','right'].map(corner => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', returning ? 'Return to Small Batch' : 'Open Field Notes');
      button.dataset.corner = corner;
      host.append(button);
      button.onpointerenter = e => { if (e.pointerType !== 'touch') open(button); };
      button.onpointerleave = () => {
        if (side === button && !button.matches(':focus-visible')) close();
      };
      button.onfocus = () => { if (button.matches(':focus-visible')) open(button); };
      button.onblur = () => { if (side === button) close(); };
      button.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0 || turning || drag) return;
        suppressClick = false;
        open(button);
        button.setPointerCapture(e.pointerId);
        drag = {id:e.pointerId, x:e.clientX, y:e.clientY};
      };
      button.onpointermove = e => {
        if (drag?.id !== e.pointerId) return;
        const dx = (e.clientX-drag.x) * (corner === 'left' ? 1 : -1);
        const dy = drag.y-e.clientY;
        const travel = Math.hypot(dx,dy);
        if (!suppressClick) {
          if (travel <= 6) return;
          suppressClick = true;
          cancelAnimationFrame(raf);
          drag.startX = tipX;
          drag.startY = tipY;
        }
        drag.pull = Math.hypot(Math.max(0,dx),Math.max(0,dy));
        // Let go of the hover preview gradually so grabbing its edge
        // doesn't pop the folded corner straight back to the cursor.
        const grip = Math.max(0,1-travel/120);
        const x = corner === 'left' ? e.clientX : width-e.clientX;
        tipX = Math.max(0, x + grip*(drag.startX - (x-dx)));
        tipY = Math.max(0, height-e.clientY + grip*(drag.startY - (height-drag.y)));
        paint();
      };
      button.onpointerup = e => {
        if (drag?.id !== e.pointerId) return;
        const pull = drag.pull;
        drag = null;
        if (!suppressClick) return;
        if (pull >= turnThreshold()) turn(button);
        else close();
      };
      button.onlostpointercapture = button.onpointercancel = e => {
        if (drag?.id === e.pointerId) {
          suppressClick = true;
          drag = null;
          close();
        }
      };
      button.onclick = e => {
        if (!suppressClick || !e.detail) turn(button);
      };
      return button;
    });

    function resize() {
      width = host.clientWidth;
      height = host.clientHeight;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale,0,0,scale,0,0);
      paint();
    }
    function cancelPull() {
      if (!side || turning) return;
      if (drag) {
        const id = drag.id;
        suppressClick = true;
        drag = null;
        if (side.hasPointerCapture(id)) side.releasePointerCapture(id);
      }
      side.blur();
      close();
    }
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && side && !turning) {
        e.preventDefault();
        cancelPull();
      }
    }, true);
    window.addEventListener('blur', cancelPull);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', () => { if (side) paint(); }, {passive:true});
    window.addEventListener('pagehide', reset);
    resize();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
