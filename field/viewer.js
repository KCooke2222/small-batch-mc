(() => {
  'use strict';
  const rad = Math.PI / 180;
  // Clockwise from texture top left. Corner bits select high X, Y, Z.
  const corners = {
    south: [6, 7, 5, 4], north: [3, 2, 0, 1],
    east: [7, 3, 1, 5], west: [2, 6, 4, 0],
    up: [2, 3, 7, 6], down: [4, 5, 1, 0]
  };

  function geometry(T, model) {
    const positions = [], uvs = [];
    function box(from, to, faces, transform, width = 16, height = 16) {
      const points = Array.from({length: 8}, (_, bits) => {
        const p = new T.Vector3(...from.map((v, i) => bits & (1 << i) ? to[i] : v));
        return transform(p);
      });
      for (const [side, face] of Object.entries(faces)) {
        const [u, v, s, t] = face.uv;
        const coords = [[u,v], [s,v], [s,t], [u,t]];
        for (const i of [0, 2, 1, 0, 3, 2]) {
          const [x, y] = coords[(i + 4 - (face.rotation || 0) / 90) % 4];
          positions.push(...points[corners[side][i]].toArray());
          uvs.push(x / width, 1 - y / height);
        }
      }
    }

    if (model) {
      for (const {from, to, faces, rotation: r = {}} of model.elements) {
        const pivot = new T.Vector3(...(r.origin || [0, 0, 0]));
        const angles = ['x','y','z'].map(k => (r.axis === k ? r.angle : r[k] || 0) * rad);
        const rotation = new T.Euler(...angles, 'ZYX');
        const scale = new T.Vector3(1, 1, 1);
        if (r.rescale && r.axis) {
          scale.setScalar(1 / Math.cos(r.angle * rad));
          scale[r.axis] = 1;
        }
        box(from, to, faces, p => p.sub(pivot).multiply(scale).applyEuler(rotation).add(pivot));
      }
    } else {
      // Mirrored elytra: the back sheet is visible from both sides.
      const faces = {
        south: {uv: [36, 2, 46, 22]}, west: {uv: [34, 2, 36, 22]},
        east: {uv: [22, 2, 24, 22]}, up: {uv: [34, 0, 24, 2]},
        down: {uv: [44, 2, 34, 0]}
      };
      for (const sign of [-1, 1]) {
        const pose = new T.Euler(-12 * rad, -9 * rad, -34 * rad, 'ZYX');
        box([-10,-20,-2], [0,0,0], faces, p => {
          // The wings mirror about the inner edge of the UV sheet.
          p.x = -10 - p.x;
          p.applyEuler(pose);
          p.x *= sign;
          return p;
        }, 64, 32);
      }
    }
    const result = new T.BufferGeometry();
    result.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    result.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    result.computeVertexNormals();
    return result.center();
  }

  window.fieldViewer = function (id, container) {
    const T = window.THREE, models = window.fieldModels;
    const frame = container.matches('.print') ? container : container.querySelector('.print');
    const poster = frame?.querySelector('img.object');
    if (!poster || !T || !['hook','whistle','wingsuit'].includes(id) || !models?.[id]?.texture)
      return () => {};

    const visibility = poster.style.visibility;
    const canvas = document.createElement('canvas');
    canvas.className = 'object';
    canvas.style.cssText = 'touch-action:none;cursor:grab;visibility:hidden;object-fit:fill';
    canvas.title = 'Drag to rotate';
    const scene = new T.Scene(), camera = new T.OrthographicCamera();
    camera.position.z = 100;
    const sun = new T.DirectionalLight(0xffffff, 1.65);
    sun.position.set(-4, 8, 6);
    scene.add(sun, new T.AmbientLight(0xffffff, 1.85));
    let renderer, mesh, button, observer, pending, drag, disposed = false;
    let current = id;
    function release() {
      if (!mesh) return;
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.map.dispose();
      mesh.material.dispose();
      mesh = null;
    }
    function cleanup() {
      if (disposed) return;
      disposed = true;
      if (pending) pending.onload = pending.onerror = null;
      observer?.disconnect();
      window.removeEventListener('resize', draw);
      poster.style.visibility = visibility;
      button?.remove();
      canvas.remove();
      release();
      renderer?.dispose();
      renderer?.forceContextLoss();
    }
    function draw() {
      if (!mesh || disposed) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      try {
        const ratio = renderer.getPixelRatio();
        if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
          renderer.setSize(w, h, false);
        // Fit the actual projected vertices, including rotated canopy cords.
        const bounds = new T.Box3().setFromObject(mesh, true);
        const center = bounds.getCenter(new T.Vector3());
        const size = bounds.getSize(new T.Vector3());
        const unit = Math.max(size.x / w, size.y / h) * 0.54;
        camera.left = center.x - w * unit;
        camera.right = center.x + w * unit;
        camera.top = center.y + h * unit;
        camera.bottom = center.y - h * unit;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        if (renderer.getContext().isContextLost()) return cleanup();
        canvas.style.visibility = 'visible';
        poster.style.visibility = 'hidden';
        if (button) button.hidden = false;
      } catch { cleanup(); }
    }

    function load(key) {
      const asset = models[key];
      pending = new Image();
      pending.onerror = () => {
        if (!mesh) cleanup();
        else button.disabled = false;
      };
      pending.onload = () => {
        if (disposed) return;
        try {
          if (!renderer) {
            renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            frame.append(canvas);
            if (window.ResizeObserver) {
              observer = new ResizeObserver(draw);
              observer.observe(canvas);
            } else window.addEventListener('resize', draw);
          }
          const geo = geometry(T, key === 'wingsuit' ? null : asset.model);
          const map = new T.Texture(pending);
          map.colorSpace = T.SRGBColorSpace;
          map.minFilter = map.magFilter = T.NearestFilter;
          map.generateMipmaps = false;
          map.needsUpdate = true;
          release();
          current = key;
          mesh = new T.Mesh(geo, new T.MeshLambertMaterial({map, alphaTest:0.5, side:T.DoubleSide}));
          const angles = asset.model?.display?.gui?.rotation ||
            (key === 'canopy' ? [23,-22,0] : [8,-12,0]);
          mesh.rotation.set(...angles.map(a => a * rad), 'XYZ');
          scene.add(mesh);
          canvas.setAttribute('aria-label', key + ' — drag to rotate');
          if (button) {
            button.textContent = key === 'canopy' ? 'Show wingsuit' : 'Show canopy';
            button.disabled = false;
          }
          draw();
        } catch { cleanup(); }
      };
      pending.src = asset.texture;
    }
    canvas.addEventListener('webglcontextlost', cleanup);
    canvas.onpointerdown = e => {
      if (e.button || drag) return;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      drag = e;
    };
    canvas.onpointermove = e => {
      if (!mesh || drag?.pointerId !== e.pointerId) return;
      mesh.rotateOnWorldAxis(new T.Vector3(0,1,0), (e.clientX - drag.clientX) * 0.012);
      mesh.rotateOnWorldAxis(new T.Vector3(1,0,0), (e.clientY - drag.clientY) * 0.012);
      drag = e;
      draw();
    };
    canvas.onlostpointercapture = () => {
      drag = null;
      canvas.style.cursor = 'grab';
    };
    if (id === 'wingsuit' && models.canopy?.texture) {
      button = document.createElement('button');
      button.type = 'button';
      button.hidden = true;
      button.style.cssText = 'position:absolute;bottom:4px;right:4px;z-index:1;font:inherit;font-size:12px;padding:4px 8px;cursor:pointer;background:#fff6df;color:#30281c;border:1px solid currentColor';
      button.onclick = () => {
        button.disabled = true;
        load(current === 'canopy' ? id : 'canopy');
      };
      frame.append(button);
    }
    load(id);
    return cleanup;
  };
})();
