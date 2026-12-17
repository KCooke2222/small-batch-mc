/* The brewer and the station occupy one scene. Hand props follow the actual
   arm pivot and keyboard hints advance with the action they illustrate. */
(window.SBScenes ||= []).push(function brewLesson(item, root) {
  if (!item.id.startsWith('brewery:')) return;
  const id = item.id.slice(8);
  const jacket = id === 'jacket', beer = id === 'beer', keg = id === 'keg' || jacket || beer;
  const crop = id === 'tea_cutting' || id === 'tea_fresh';
  const rack = id === 'tea_rack' || id === 'tea_dried';
  const kettle = ['tea','tea_green','tea_black','tea_herbal','tea_kettle'].includes(id);
  if (!keg && !crop && !rack && !kettle) return;
  const black = id==='tea_black';
  const leaf = black ? 'Dried leaf' : 'Fresh leaf';
  const offhand = {tea:'Honey bottle in offhand',tea_herbal:'Dandelion in offhand',tea_black:'Use on hot kettle'}[id] || 'Empty offhand';
  const cup = id === 'tea_kettle' ? 'tea_green' : id;
  const steps = jacket ? [
    ['Hold jacket','Carry 1 wheat per sip'],['Right-click keg','Fill up to 3 sips'],
    ['Equip','Empty both hands'],['Hold Shift','Stand still. Release between sips.']
  ] : keg ? [
    ['Place keg','Solid ground'],['Hold bottle','Keep 1 wheat per beer'],
    ['Right-click tap','Fill your bottle'], beer ? ['Hold right-click','Drink to recover the bottle'] : ['Shift + right-click','Pour up to 8 at once']
  ] : crop ? [
    ['Plant cutting','Dirt or farmland · Light 9+'],['Grow','Wait or use bone meal'],
    ['Right-click','Pick the white flowers'],['2 fresh leaves','Leave the bush to regrow']
  ] : rack ? [
    ['Place rack','Solid ground'],['Right-click','Add up to 4 fresh leaves'],
    ['Wait 24s','Watch for brown leaves'],['Right-click','Collect the dried leaves']
  ] : [
    ['Place kettle','On a lit campfire'],['Water bucket','1 bucket fills 4 cups'],
    [leaf,offhand],['Right-click kettle','Keep a bowl in your inventory']
  ];

  const bar='display:flex;gap:8px;align-items:center;flex-wrap:wrap';
  root.innerHTML='<div class="brew-stage" style="position:relative;overflow:hidden;aspect-ratio:1.86;background:#30211c;border-radius:5px"></div>'+
    '<div style="'+bar+';margin:8px 0;min-height:42px"><strong style="color:var(--accent);font-size:14px"></strong><span style="flex:1 1 130px;font-size:14px;line-height:1.25"></span></div>';
  const stage=root.firstElementChild;
  stage.style.backgroundImage=crop ? 'url("assets/scene-outdoor.png")' : 'url("assets/scene-tavern.png")';
  stage.style.backgroundSize='cover';
  stage.style.backgroundPosition='center';
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
  let draw,dispose,renderer;
  if (window.THREE && window.SB3D) {
    try { renderer=new THREE.WebGLRenderer({alpha:true,antialias:true}); } catch { /* still show controls without WebGL */ }
  }
  if (!renderer) {
    const image = document.createElement('img');
    image.alt=item.name;
    image.style.cssText='display:block;height:85%;margin:3% auto';
    stage.append(image);
    image.src=item.image;draw=()=>{};
  } else {
    const T=window.THREE, kit=window.SB3D;
    renderer.setSize(960,516,false);
    renderer.domElement.style.cssText='display:block;width:100%;height:100%';
    renderer.domElement.setAttribute('role','img');
    renderer.domElement.setAttribute('aria-label',item.name+'. Drag to rotate the scene.');
    stage.append(renderer.domElement);
    const scene=new T.Scene();
    const cam=new T.OrthographicCamera(-40.92,40.92,22,-22,.1,230);
    cam.position.set(4,36,105);cam.lookAt(0,15,0);
    scene.add(new T.HemisphereLight(0xfff5e8,0xffdbbb,1.9));
    const key=new T.DirectionalLight(0xffefde,2.1);
    key.position.set(-30,48,27);scene.add(key);
    const geo=new T.BoxGeometry(1,1,1), palette=new Map();
    function box(parent,x,y,z,w,h,d,color) {
      if (!palette.has(color)) palette.set(color,new T.MeshLambertMaterial({color}));
      const m=new T.Mesh(geo,palette.get(color));
      m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
    }
    function group(parent=scene) {
      const g=new T.Group();parent.add(g);return g;
    }
    function model(name,size,parent=scene) {
      const m=kit.model('brewery:'+name);
      if (!m) throw Error('Missing guide model '+name);
      m.scale.multiplyScalar(size);parent.add(m);return m;
    }
    function place(m, x, y, z, yaw) {
      m.rotation.y=yaw;
      m.position.set(x,y,z);
      m.position.y+=y-new T.Box3().setFromObject(m).min.y;
      return m;
    }
    // Keep just the working surface in front of the rendered game scene.
    if(crop) {
      box(scene,14,.7,0,22,1.4,19,0x724329);
      for(let i=0;i<6;i++)box(scene,5+i*3.5,1.5,0,3,.8,19,0x513421);
    }
    function contact(x,w,d){
      const pad=new T.Mesh(new T.CircleGeometry(1,20),
        new T.MeshBasicMaterial({color:0x160d08,transparent:true,opacity:.32,depthWrite:false}));
      pad.rotation.x=-Math.PI/2;pad.scale.set(w,d,1);pad.position.set(x,.03,0);
      scene.add(pad);return pad;
    }
    const shadow=contact(0,6,4);
    contact(14,13,9);
    const player=kit.avatar();scene.add(player);
    const {rightArm,leftArm,leftLeg,rightLeg,head,body}=player.userData;
    const grip=group(rightArm);grip.position.set(0,-10,1.8);
    const hand=group(leftArm);hand.position.set(0,-10,1.7);
    const stand=group(), bits=[], flame=[];
    if(keg || rack) {
      const height=keg?12:8;
      for(const x of [8,21]) for(const z of [-5,5]) box(scene,x,height/2,z,2.3,height,2.3,0x4d2a1d);
      box(scene,14.5,height,0,20,2,16,0x99623a);
      box(scene,14.5,height-1.5,0,19,1.3,15,0x412719);
    }
    if (kettle) {
      for(const z of [-5,0,5]) box(scene,14,1.6,z,19,3,3.6,0x553225);
      for(let i=0;i<8;i++) flame.push(box(scene,7+i*2,4,4+Math.sin(i),2,4,3,i%2?0xff9322:0xffd853));
    }
    const models=keg ? [['keg',20,13,-.94]] :
      crop ? [['tea_cutting',7,2,-.4],['tea_bush_1',13,2,-.3],['tea_bush_3',22,2,-.3]] :
      rack ? [['tea_rack',22,9,-.49],['tea_rack_fresh_4',22,9,-.49],['tea_rack_dried_4',22,9,-.49]] :
      [['tea_kettle',19,6,-.62],['tea_kettle_4',19,6,-.62]];
    const props=models.map(([name,size,y,yaw])=>place(model(name,size,stand),keg?12.7:14.5,y,0,yaw));
    // Pixel sprites are reserved for flat equipment and inventory ingredients.
    const loader = new T.TextureLoader();
    let alive=true;
    function sprite(parent,src,size) {
      const map = loader.load(src,()=>{if(alive)renderer.render(scene,cam)});
      map.colorSpace=T.SRGBColorSpace; map.magFilter=T.NearestFilter;
      const obj=new T.Sprite(new T.SpriteMaterial({map,alphaTest:.1}));
      obj.scale.setScalar(size);parent.add(obj);return obj;
    }
    let input;
    if (keg) input=jacket?sprite(grip,item.image,9):sprite(grip,'ingredients/glass-bottle.png',7);
    else if (crop) input=sprite(grip,'ingredients/bone-meal.png',7);
    else input=model(black?'tea_dried':'tea_fresh',8,grip);
    const output=jacket?sprite(grip,item.image,9):model(keg?'beer':crop?'tea_fresh':rack?'tea_dried':cup,8,grip);
    const supply=group();
    if(keg || kettle) {
      sprite(supply,'ingredients/'+(keg?'wheat':'bowl')+'.png',7);
      supply.position.set(-26,12,9);
    }
    const bucket=group(grip);
    if(kettle) {
      sprite(bucket,'assets/water-bucket.png',8);
      if(id==='tea')sprite(hand,'ingredients/honey-bottle.png',6);
      if(id==='tea_herbal')sprite(hand,'assets/dandelion.png',7);
    }
    const splash=group();
    for(let i=0;i<7;i++)bits.push(box(splash,0,0,0,.68,.72,.68,keg?0xffbf35:kettle?0xaad4e2:0xbfe957));
    // Work from the actual tap outlet in the keg's local model coordinates.
    const outlet=keg && props[0].localToWorld(new T.Vector3(8,4.8,15.41).sub(props[0].userData.center));
    const stream=box(scene,0,0,0,.56,1,.56,0xffb32a);
    const coat=[];
    let jacketMap;
    if(jacket){
      // Armor uses the same skin islands on a half-height atlas.
      jacketMap=loader.load('assets/beer-jacket.png',()=>{if(alive)renderer.render(scene,cam)});
      jacketMap.flipY=false;
      jacketMap.colorSpace=T.SRGBColorSpace;
      jacketMap.magFilter=jacketMap.minFilter=T.NearestFilter;
      for(const [part,parent,y] of [['torso',body,6],['rightArm',rightArm,-4],['leftArm',leftArm,-4]]){
        // The armor texture shares its right sleeve across both arms.
        const panel=kit.runnerPart(part==='leftArm'?'rightArm':part,part==='torso'?9:5,13,5);
        const uv=panel.geometry.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setY(i,2*uv.getY(i));
        panel.material.map=jacketMap;
        panel.material.alphaTest=.25;
        panel.position.y=y;parent.add(panel);coat.push(panel);
      }
    }
    draw=t=>{
      const approach=ease((t-.37)/.76)-ease((t-2.78)/.57);
      const action=jacket ? t+.82 : t;
      const use=ease((action-1.66)/.43)-ease((action-2.66)/.36);
      const turn=ease((t-2.9)/.6), crouch=jacket?ease((t-3.15)/.35):0;
      const drink=beer ? ease((t-3.15)/.35)-ease((t-3.67)/.24) : 0;
      const walk=Math.sin(approach*Math.PI*4);
      player.rotation.y=1.12-.72*turn+(keg ? .53 : 0)*use;
      player.position.set(-17+10.8*approach+(keg?2.45:0)*use,Math.abs(walk)*.65,0);
      rightLeg.rotation.x=walk*.42;leftLeg.rotation.x=-walk*.42;
      head.rotation.x=.09+.25*use-.43*drink;
      body.rotation.x=.17*use+.46*crouch;
      rightArm.rotation.x=-.55-.4*approach+(keg ? .24 : -.4)*use+.17*walk-.72*turn-.63*drink+.85*crouch;
      rightArm.rotation.z=.64*drink;
      leftArm.rotation.x=-.1-.24*walk-.68*(kettle?use:0);
      grip.position.set(0,-10,1.8);
      grip.rotation.x=-rightArm.rotation.x-body.rotation.x;
      grip.rotation.y=-player.rotation.y-.42;
      grip.rotation.z=.12*drink;
      hand.rotation.x=-leftArm.rotation.x-body.rotation.x;
      const finished=action>=2.68;
      bucket.visible=kettle && t<1.63;
      hand.visible=kettle && t>=1.63 && !finished;
      input.visible=!bucket.visible && (!finished || beer && t>=3.83);
      output.visible=finished && !(beer && t>=3.83 || jacket && t>=2.1);
      coat.forEach(panel=>panel.visible=t>=2.1);
      supply.visible=t>.4 && action<2.5;
      supply.position.y=13+Math.sin(t*5)*.6;
      if(keg) supply.position.x=-26+28*ease((action-1.95)/.55);
      const choice=keg ? 0 : kettle ? +(t>1.4) : rack ? (t<1.46||finished ? 0 : t<2.43 ? 1 : 2) :
        (t<.86 ? 0 : t<1.55 || finished ? 1 : 2);
      props.forEach((m,i)=>m.visible=i===choice);
      stream.visible=keg && action>2 && !finished;
      if(keg){
        const pos=grip.getWorldPosition(new T.Vector3());
        const aim=outlet.clone();
        // Step into reach while pouring. Keep hand and held item attached.
        aim.y=pos.y;
        player.position.add(aim.sub(pos).multiplyScalar(use));
        const top=grip.getWorldPosition(pos);top.y+=2;
        const delta=outlet.clone().sub(top);
        stream.scale.y=delta.length();
        stream.position.copy(top).lerp(outlet,.5);
        stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
      }
      shadow.position.set(player.position.x,.03,player.position.z);
      splash.visible=action>2 && !finished;
      bits.forEach((m,i)=>{
        const f=(t*3+i/7)%1;
        m.position.set((keg?5:6.7)+2.4*Math.sin(i*5)*f,(keg?15:kettle?22:16)+f*3,6+Math.cos(i*2)*f*3);
      });
      flame.forEach((m,i)=>m.scale.y=4.4+1.6*Math.sin(t*23+i*7));
      renderer.render(scene,cam);
    };
    // A modest orbit keeps the interaction visible against its fixed stage.
    const surface=renderer.domElement;
    surface.style.touchAction='pan-y';surface.style.cursor='grab';
    let start=null,angle=0;
    surface.onpointerdown=e=>{start=e.clientX-angle*surface.clientWidth;surface.setPointerCapture(e.pointerId)};
    surface.onlostpointercapture=()=>{start=null};
    surface.onpointermove=e=>{
      if(start===null)return;
      angle=Math.max(-.26,Math.min(.27,(e.clientX-start)/surface.clientWidth));
      cam.position.set(4-105*Math.sin(angle),36,105*Math.cos(angle));
      cam.lookAt(0,15,0);renderer.render(scene,cam);
    };
    dispose=()=>{
      alive=false;
      surface.onpointerdown=surface.onpointermove=surface.onlostpointercapture=null;
      scene.traverse(n=>{if(n.isSprite)n.material.map?.dispose()});
      jacketMap?.dispose();
      kit.dispose(scene); renderer.dispose();renderer.forceContextLoss();
    };
  }

  let step=-1, frame, previous, ms=0;
  const period=2300;
  function paint() {
    const t=ms/period;
    if(Math.floor(t)!==step) {
      step=Math.floor(t);
      root.querySelector('strong').textContent=steps[step][0];
      root.querySelector('span').textContent=steps[step][1];
    }
    draw(t);
  }
  function tick(now){
    if(previous!=null && now-previous<33){frame=requestAnimationFrame(tick);return;}
    if(previous!=null)ms=(ms+Math.min(now-previous,100))%(period*steps.length);
    previous=now;paint();frame=requestAnimationFrame(tick);
  }
  function setPlaying(on){
    previous=null;cancelAnimationFrame(frame);
    if(on)frame=requestAnimationFrame(tick);
  }
  paint();
  const detach=SBGuide.motion(root,setPlaying,direction=>{
    ms=((step+direction+steps.length)%steps.length+.5)*period;paint();
  });
  return ()=>{detach();cancelAnimationFrame(frame);dispose?.()};
});
