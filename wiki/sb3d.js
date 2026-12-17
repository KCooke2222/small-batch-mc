// Shared local project models. Game coordinates use +Y up and pixel-sized units.
window.SB3D = (() => {
  const T = THREE, {models,aliases,atlas} = window.SBMeshes;
  const rgba = Uint8Array.from(atob(atlas), c => c.charCodeAt(0));
  const texture = new T.DataTexture(rgba,512,rgba.length/2048);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = texture.minFilter = T.NearestFilter;
  texture.needsUpdate = true;
  function model(key) {
    const layers = models[aliases[key] || key];
    if (!layers) throw Error('Missing item '+key);
    const group = new T.Group();
    const material = new T.MeshLambertMaterial({map:texture, alphaTest:.4, side:T.DoubleSide});
    layers.forEach(([lo,hi,faces,pivot],index)=>{
      const geo = new T.BoxGeometry(...hi.map((x,i)=>Math.max(.001,x-lo[i])));
      geo.clearGroups();
      const uv=geo.attributes.uv;
      faces.forEach(([index,x0,y0,x1,y1,rotation],side)=>{
        for(let j=0;j<4;j++){
          let x=j%2, y=j>>1;
          for(let i=0;i<rotation;i+=90) [x,y]=[y,1-x];
          uv.setXY(4*side+j, ((index%32)*16+(x?x1:x0))/512,
            ((index>>5)*16+(y?y1:y0))/texture.image.height);
        }
      });
      const box=new T.Mesh(geo,material);
      box.userData.index=index;
      box.position.set(...hi.map((x,i)=>(x+lo[i])/2));
      if (pivot) {
        const origin=new T.Vector3(...pivot.origin);
        box.rotation[pivot.axis]=T.MathUtils.degToRad(pivot.angle);
        box.position.sub(origin).applyQuaternion(box.quaternion).add(origin);
      }
      group.add(box);
    });
    const bounds=new T.Box3().setFromObject(group,true);
    const center=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
    for (const child of group.children) child.position.sub(center);
    group.scale.setScalar(1/Math.max(size.x,size.y,size.z));
    group.userData.size=size;
    group.userData.center=center;
    return group;
  }
  // Same pixel atlas as the Field Notes pilot. Embed it for the offline wiki.
  const runnerMap = (() => {
    // BEGIN runner atlas (field_assets.py)
    const palette = [0x00000000,0x2b1e0dff,0x332411ff,0x815339ff,0x3f2a15ff,0x764b33ff,0x90593fff,0x8f5e3eff,0x492510ff,0x241808ff,0x9b6349ff,0xb3795eff,0xb7836bff,0xaa7259ff,0x342512ff,0xffffffff,0x523d89ff,0x6a4030ff,0x94603eff,0x774235ff,0x421d0aff,0x261a0aff,0x3a3189ff,0x373737ff,0x282828ff,0x00ccccff,0x00afafff,0x00a4a4ff,0x0abcbcff,0x41359bff,0x463aa5ff,0x049595ff,0x007f7fff,0x058888ff,0x006868ff,0x037a7aff,0x4a4a4aff,0x3f3f3fff,0x555555ff];
    const runs = atob('CAACAQECAgECAgEBCAMwAAEBAQIBBAEBAQIBBAECAQECAwQFAgMwAAEBAQQBAgEBAQIBAQECAQEBBgYFAQYwAAEBAQIBAQMCAQEBAgEGBgUBBjAAAwEBAgEEAQEBAgEEAQYBAwQFAQMBBjAAAgICAQECAQECBAEDAQYEAwEGAQcwAAECAQQBAgEBBAIBBwEDAQcBAwEHAQMBBwEDMAABAQICAQEBBAECAgEBAwEHBAgBAwEHKAACAQICAQEBCQIBAgIEBAECAwEBCQEBAgIDAQECAgEBCQEBAQIBASAAAQEBAgIBAgkCAgEJAgICBAECAQQBAgEEAQICCQIBAQICAQECAQQBAQIJAQIBBCAAAQIBBAECAgEBAgEEAQIBAQEKAQsBDAELAQ0BCgEOAQIBBAECAgEBBAICAQECAgIBAQkCAiAAAQEBCQEBAgIBCQIBAQoBDQILAw0BCgIBAQkCAgEBAQkBAQICAQEBAgMBAQIgAAEBAQIBAQECAQEBBgEKAQkBDQEPARABDQEKARABDwENAQkBCgEGAQEBAgEBAQIBAQECAgkCAgEBAQkBAiAAAgIBAQECAQkECgINAhECDQQKAQkBAgEBAgIBAQIJAQEBAgIJAQEgAAEJAQEBCQEGAQoBBwEDARIBBgEHAQgCEwEUAQcBAwESAQMBBwEKAQYBCQEBAQkBAQIJAgECCQEBIAABAwIGAQoBBwEKAQcBAwESAQMBFAEIARQBCAEDAQcBBgEHAQoBBwEKAgYDAwQVAgMkAAQWAhcCGAgAARkBDQEKAgYBCgENARkIFggAAxoBGwEKAw0QAAQWAhgCFwgAARkBCgQGAQoBGQgWCAADGgEbAg0BCgEGEAAEFgIXAhgIAAEZAQoEBgEKARkIFggAARoBHAEaARsEDRAABBYCGAIXCAABGQENAQoCBgEKAQ0BGQgWCAABGwIaARsBCgENAQoBBgwAAh0BFgEdAx4BFgEdARYDHQIeARYEHwEaARsBDQIKAQ0BGwEaBB8BGgIbAx8BGwQaAxsCGgQgBBoIAAEdAhYBHQMeARYBHQEWAh0EHgEfAiEBHwIaAR8CDQEfAhoBHwIhAR8EGgEbBRoDGwMaASACIgEgARoCGwEaCAABHQEWAh0DHgIdARYCHQQeASECIwEhARsBGgEbARoBIQEbARoBGwEhAiMBIQEfAxoBHwIaAR8BGgIbAxoBGwEfASACIgEgAhoCGwgAAR0BFgIdAx4CHQEWAh0BHgIdAR4EIwEfAxoBHwIaAR8EIwEbAhoBGwEfAhoBGwccARoEGwEaAxwIAAEdARYDHQIWAx0BFgEdBBYEIwEhARsCGgEfAhoBIQQjARsCGgEfARsCGgEbAwoBBgEKAQYBCgYGAwoIAAEdARYCHQEeAh0BHgEdAhYCHQIWAR0BIQIjAiECGwEaAR8CGgIhAiMBIQEfAhoBHwMaAR8DDQEKAQ0BCgINAQoBBgIKBA0IAAEdARYCHQQeAR0BFgIdBB4EIQEfAhoBGwEfARsBGgUhAR8CGgEbAhoBGwEfAQoEDQEKAQ0CCgEGAgoBDQIKAQ0IAAQdBB4BHQEWAh0EHgEfAiEBHwEhAhoBHwMbAh8CIQIfAhoBGwEaAhsBHwEKBg0CCgEGAQoBBgQNCAACFgIdAh4EHQIWBB0BHwEhAh8BIQEfARsBHwIaARsDHwEhAR8BGwIaAxsBHwEhAQoBDQEKBA0ECgEGBA0IAAIkCBYGJAQfASECHwEhARsCGgUfAxsBHwEbAR8CIQINAQoFDQQKBA0IAAEXASUDJAEmBCQBJQEXASUCJAElAR0BFgEdAxYCHQEWASEBGwEfASECFgIdASEBHwEhAR8BIQEWAR4CDQEKAw0BCgENBAoBDQEKAg0IAAMXAiUCJAIlBBcCJQEXAR0BFgMdAh4BHQEeAR0CIQEdARYCHQIeAR0BFgEhAR0CHgEKAg0CCgENAgoBBgEKAQYDCgENAQr/AP8A/wD/ACAABBYCGAIXCAABGwMaAw0BCigABBYCFwIYCAABGwMaAQYBCgINKAAEFgIYAhcIAAEbARoBHAEaBA0oAAQWAhcCGAgAARsCGgEbAQYBCgENAQokAAIdARYBHQIeAx0BFgIdAx4BHQQgAhoDGwcaIAACHQEWAh0DHgEdAhYBHQQeASACIgEgAxoDGwMaAhsBGiAAAh0BFgEdARYDHgIdARYBHQQeASACIgEgAR8BGwMaAhsBGgIbAhogAAIdARYCHQMeAh0BFgEdAR4CHQEeBBsBGgocARogAAEdARYDHQIWAx0BFgEdBBYFBgEKAQYBCgEGBgoBBiAAAR0CFgQdAR4CHQEWAh0CFgEdAgoBBgEKAg0BCgENAQoHDSAAAh0BFgIdAx4CHQEWAR0EHgIKAQYCCgENAQoEDQEKAQ0CCgENIAACHQEWAR0BFgMeBB0EHgEGAQoBBgIKBg0BCgQNIAACFgIdARYBHQIeAh0CFgQdAQYECgQNAQoBDQEKBA0gAAIkCBYGJAQKBQ0BCgYNIAABFwElAyQBJgQkASUBFwElAiQBJQQKAQ0BCgMNAQoEDQEKAQ0gAAMXAiUCJAIlBBcCJQEXAQoBBgEKAQYCCgENAgoCDQIKAQ0CChAA');
    // END runner atlas
    const bytes = new Uint8Array(64*64*4);
    let p = 0;
    for (let i=0; i<runs.length; i+=2) {
      const count = runs.charCodeAt(i), color = palette[runs.charCodeAt(i+1)];
      for (let j=0; j<count; j++) {
        bytes[p++] = color >>> 24;
        bytes[p++] = color >>> 16;
        bytes[p++] = color >>> 8;
        bytes[p++] = color;
      }
    }
    const tex = new T.DataTexture(bytes,64,64);
    tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = tex.minFilter = T.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  })();

  // Texture origin, dimensions in texels, first row and count for articulated limbs.
  const regions = {
    head:[0,0,8,8,8], torso:[16,16,8,12,4],
    Arm:[40,16,4,12,4], Sleeve:[40,16,4,12,4,0,6], Forearm:[40,16,4,12,4,6,6],
    Leg:[0,16,4,12,4], Thigh:[0,16,4,12,4,0,6], Shin:[0,16,4,12,4,6,6],
    Hand:[40,16,4,12,4,9,3], Foot:[0,16,4,12,4,9,3]
  };

  function runnerPart(part, width, height, depth) {
    const key = part.replace(/^(left|right)/, '');
    const [rightU,rightV,w,h,d,start=0,rows=h] = regions[key];
    // The classic wide layout has independent textures for both limbs.
    const left = part.startsWith('left');
    const u = left ? (rightU===40 ? 32 : 16) : rightU;
    const v = left ? 48 : rightV;
    const geometry = new T.BoxGeometry(width ?? w, height ?? rows, depth ?? d);
    const uv = geometry.attributes.uv;
    const y = v+d+start;
    // BoxGeometry orders faces as east, west, up, down, south, north.
    const sides = [[u+d+w,y,d,rows],[u,y,d,rows],[u+d,v,w,d],[u+d+w,v,w,d],
                   [u+d,y,w,rows],[u+2*d+w,y,w,rows]];
    // A cut through the middle of a limb should show the joint, not the shoe sole.
    if (start) sides[2] = [u+d,y,w,1];
    if (start+rows<h) sides[3] = [u+d,y+rows-1,w,1];
    sides.forEach(([x,y,du,dv],i)=>{
      for(let j=0;j<4;j++) uv.setXY(i*4+j,(x+(j%2)*du)/64,(y+(j>>1)*dv)/64);
    });
    const mesh = new T.Mesh(geometry,new T.MeshLambertMaterial({map:runnerMap}));
    mesh.name = part;
    return mesh;
  }

  function avatar(){
    const base=new T.Group(), parts=base.userData;
    function joint(parent,name,x,y,z){
      const obj=parts[name]=new T.Group();
      obj.name=name; obj.position.set(x,y,z); parent.add(obj); return obj;
    }
    function add(parent,name,y){
      const mesh=runnerPart(name);
      mesh.position.y=y;
      parent.add(mesh);
    }
    const body=joint(base,'body',0,12,0), head=joint(body,'head',0,12,0);
    add(body,'torso',6);
    add(head,'head',4);
    for(const side of [-1,1]){
      const name=side===1?'left':'right';
      add(joint(body,name+'Arm',side*6,10,0),name+'Arm',-4);
      add(joint(base,name+'Leg',side*2,12,0),name+'Leg',-6);
    }
    return base;
  }
  function dispose(group) {
    const used=new Set();
    group.traverse(node=>{
      if(node.geometry)used.add(node.geometry);
      if(node.material)for(const material of [].concat(node.material))used.add(material);
    });
    for(const resource of used)resource.dispose();
  }
  return {model, avatar, runnerPart, dispose};
})();
