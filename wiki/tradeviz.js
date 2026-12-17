// Private drawing primitives. Prices come from the same generated offer as the recipe.
(window.SBScenes ||= []).push(function tradeScene(item, root) {
  const key = item.id.replace(/^iron:(mobile\/)?/, '');
  const goods = {
    protein: ['Gym villager', 'Regeneration', '20 s', '#fa8f90'],
    pre: ['Gym villager', 'Speed', '45 s', '#87d9ed'],
    test: ['Dealer', 'Haste', '90 s', '#ffd871'],
    tren: ['Dealer', 'Strength II', 'Speed II · 40 s', '#fc9577'],
    fent: ['Wandering trader', 'Faint', '4 s', '#c7aeeb'],
    scale: ['Gym villager', 'Step on', 'Check limit', '#8fe6bd'],
    gym_tag: ['Any villager', 'Gym trades', 'Equipment', '#86d7c6'],
    dealer_tag: ['Any villager', 'Dealer trades', 'Test + Tren', '#d2a6ef']
  };
  if (!item.id.startsWith('iron:') || !Object.hasOwn(goods,key)) return;
  const [vendor,outcome,duration,tint] = goods[key];
  const tag = key.endsWith('_tag'), scale = key === 'scale';
  const price = Number(item.steps.join(' ').match(/Buy for (\d+) emeralds?/i)?.[1]);
  if (!tag && !price) return;

  const {THREE:T, SB3D:art}=window;
  if(!T || !art)return;
  let renderer;
  try {renderer=new T.WebGLRenderer({alpha:true,antialias:true})}
  catch {return}
  const alt=tag ? 'Use '+item.name+' on '+vendor+' to unlock '+duration : vendor+' trades '+item.name+' for '+price+' emeralds. '+item.description;
  const lift=['test','tren','protein'].includes(key);
  const block=tag?'Use tag':scale?'Place scale':'Right-click';
  const label=(x,y,t,size=16,color='#ffe8bf')=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+color+'" font-family="DM,sans-serif" font-size="'+size+'" font-weight="700">'+t+'</text>';
  const arrow=x=>'<path transform="translate('+x+' 66) scale(2)" fill="#ffcc76" d="M0 3h8V0l6 5-6 5V7H0Z"/>';
  // Rendered in Java, including the armorer profession assigned to new shopkeepers.
  const portrait = tag ? 'merchant-plain' : key==='fent' ? 'merchant-wander' : 'merchant-armorer';
  const merchant='<image href="assets/'+portrait+'.png" x="36" y="20" width="68" height="117" preserveAspectRatio="xMidYMax meet" style="filter:drop-shadow(0 1px 1.6px #130c08a6)"/>';
  const jewel='<image href="assets/emerald.png" x="181" y="148" width="34" height="34" style="image-rendering:pixelated"/>';
  root.innerHTML='<div role="group" style="position:relative;background:linear-gradient(#120f0833,#120f0855),url(assets/scene-outdoor.png) center/cover #342619;border-radius:6px;overflow:hidden">'+
    '<div data-stage style="position:relative;width:100%;aspect-ratio:440/200"></div>'+
    '<svg aria-hidden="true" viewBox="0 0 440 200" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">'+
    merchant+arrow(127)+arrow(279)+'<rect x="0" y="146" width="440" height="54" fill="#20140f"/>'+
    label(70,170,vendor,15)+(tag?'':jewel+label(233,171,'× '+price,20,'#99f5be'))+label(219,tag?170:191,block,15)+
    label(370,170,outcome,16,tint)+label(370,191,duration,15)+'<g data-note></g></svg></div>';
  root.firstChild.setAttribute('aria-label',alt);
  const q=s=>root.querySelector(s), stage=q('[data-stage]');
  renderer.setSize(1100,500,false);
  renderer.domElement.style.cssText='display:block;width:100%;height:100%';
  stage.append(renderer.domElement);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-72.6,72.6,33,-33,1,500);
  camera.position.set(0,65,220);
  camera.lookAt(0,12,0);
  scene.add(new T.HemisphereLight(0xfff5e9,0xddb39e,2));
  const sunlight=new T.DirectionalLight(0xfff3db,2.15);
  sunlight.position.set(-60,104,64); scene.add(sunlight);
  const rim=new T.DirectionalLight(0xc8eeff,1.3);
  rim.position.set(35,30,-50);scene.add(rim);
  const group=(parent,x,y,z)=>{
    const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
  };
  const cube=new T.BoxGeometry(), materials={};
  function box(parent,x,y,z,w,h,d,color){
    const mat=materials[color] ||= new T.MeshLambertMaterial({color});
    const obj=new T.Mesh(cube,mat);obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj;
  }
  function model(parent,id,x,y,z,size,angle=-.34){
    const obj=art.model(id);obj.position.set(x,y,z);obj.scale.multiplyScalar(size);obj.rotation.y=angle;
    parent.add(obj);return obj;
  }
  const floor=-.5, columns=[-49.5,0,49.5];
  const gold='#ffd68c';
  const stages=columns.map(x=>{
    const plinth=group(scene,x,floor,0);
    plinth.rotation.y=-.12;
    box(plinth,0,-1.6,0,29,1.8,17,'#492c1c');
    for(let i=-2;i<=2;i++)box(plinth,i*5.8,-.3,0,5.68,.8,17,i%2?'#986546':'#845232');
    return box(plinth,0,-1.3,8.54,26,.65,.25,gold);
  });
  const itemView=model(scene,item.id,0,15,0,tag?22:24);
  if(tag)itemView.rotation.z=-.33;
  if(scale)itemView.rotation.x=.56;
  const results=group(scene,columns[2],0,0);
  let body, rig, weights, dial;
  if(tag){
    const gym=key==='gym_tag';
    model(results,gym?'iron:mobile/bench':'iron:test',-7,12,0,gym?16:14,gym?T.MathUtils.degToRad(148):.42);
    model(results,gym?'iron:scale':'iron:tren',8,12,0,14,gym?Math.PI-.45:-.45).rotation.x=gym?.62:0;
  } else {
    body=art.avatar();results.add(body);rig=body.userData;
    body.rotation.y=key==='fent'?-.83:-.56;
    if(scale)dial=model(results,'iron:scale',0,1,0,16,-.56);
    if(lift){
      weights=model(body,'iron:bar',0,18,0,31,0);
    }
  }
  const glow=[];
  if(!scale&&!tag)for(let i=0;i<3;i++){
    const spark=group(results,0,0,0);
    box(spark,0,0,0,2.8,1,.8,tint);box(spark,0,0,0,1,2.8,.8,tint);
    glow.push(spark);
  }
  const note=q('[data-note]');
  let spin=0, drag=null;
  stage.style.cssText+=';touch-action:pan-y;cursor:grab';
  stage.onpointerdown=e=>{
    stage.setPointerCapture(e.pointerId);
    drag={x:e.clientX,start:spin};stage.style.cursor='grabbing';
  };
  stage.onpointermove=e=>{
    if(!drag)return;
    spin=drag.start+(e.clientX-drag.x)*.025;
    if(paused)draw();
  };
  stage.onlostpointercapture=()=>{drag=null;stage.style.cursor='grab'};

  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, clock=paused?5.1:0, frame=0, then=0;
  function draw(){
    const phase=Math.floor(clock/2), t=clock%2, pulse=Math.sin(Math.PI*t/2)**2;
    stages.forEach((s,i)=>s.visible=i===phase);
    itemView.rotation.y=(scale?Math.PI:0)-.35+.34*Math.sin(clock*Math.PI/3)+spin;
    itemView.position.y=15+Math.sin(clock*Math.PI/1.5);
    if(tag)itemView.position.x=phase===1?-7*pulse:0;
    const active=phase===2;
    if(tag)results.rotation.y=.15*Math.sin(clock*Math.PI/3);
    if(lift){
      // Both hands and the bar follow the same shoulder pivot.
      const angle=1.19+(active?1.30*pulse:0);
      rig.leftArm.rotation.x=rig.rightArm.rotation.x=-angle;
      weights.position.set(0,22-10*Math.cos(angle),10*Math.sin(angle));
    }
    if(key==='fent'){
      rig.body.rotation.x=active?1.30*Math.sin(Math.PI*t/2):0;
      rig.leftArm.rotation.x=rig.rightArm.rotation.x=-rig.body.rotation.x;
    }
    if(key==='pre'){
      const stride=active?.78*Math.sin(8*t)*pulse:0;
      rig.leftLeg.rotation.x=rig.rightArm.rotation.x=stride;
      rig.rightLeg.rotation.x=rig.leftArm.rotation.x=-stride;
      body.position.y=2*Math.abs(stride);
    }
    if(dial){
      const step=active?Math.min(1,t*2,2*(2-t)):0;
      body.position.set(9*(1-step),2*step+Math.sin(step*Math.PI)*2,4*(1-step));
      note.innerHTML=step===1?label(413,40,'150',15,tint)+label(413,55,'lb',13):'';
    }
    glow.forEach((s,i)=>{
      const k=(i/3+t*.65)%1;
      s.visible=active;s.position.set(i%2?12:-12,9+18*k,5);
      s.scale.setScalar(Math.sin(k*Math.PI)*pulse);
    });
    renderer.render(scene,camera);
  }
  function tick(t){
    if(!then || t-then>40){
      if(then)clock=(clock+Math.min(100,t-then)/1000)%6;
      then=t;draw();
    }
    frame=requestAnimationFrame(tick);
  }
  const detach=SBGuide.motion(root,on=>{
    paused=!on;
    cancelAnimationFrame(frame);then=0;draw();
    if(on)frame=requestAnimationFrame(tick);
  },direction=>{clock=(Math.floor(clock/2)+direction+3)%3*2+1;draw()});
  return ()=>{
    cancelAnimationFrame(frame);
    stage.onpointerdown=stage.onpointermove=stage.onlostpointercapture=null;
    detach();
    art.dispose(scene);renderer.dispose();renderer.forceContextLoss();
  };
});
