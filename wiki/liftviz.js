// First-tier rep with the same station models, positions and 20 Hz timing
// as iron:mobile/place, iron:fitness/check and the successful motion tracks.
(window.SBScenes ||= []).push(function gymRep(item, root) {
  const key=item.id.match(/^iron:mobile\/(bench|squat|deadlift|curl|press|run)$/)?.[1];
  const T=window.THREE, api=window.SB3D;
  if (!key || !T || !api) return;
  const bench=key==='bench', run=key==='run', press=key==='press', curl=key==='curl', squat=key==='squat', dead=key==='deadlift';
  const station=api.model('iron:'+key), load=api.model('iron:'+(run?'belt':curl?'dumbbells':'bar'));
  if (!station || !load) return;
  const canvas=document.createElement('canvas');
  let renderer;
  try {renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});}
  catch {api.dispose(station);api.dispose(load);return;}
  const scene=new T.Scene();
  const height=run?3.13:bench?2.96:squat||press?3.45:3.02;
  const width=height*1.23;
  const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,30);
  renderer.setSize(984,800,false);
  canvas.style.cssText='width:69.2%;display:block;touch-action:pan-y;cursor:grab';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',item.name+' in 3D. Drag to rotate. Tap Shift once when green sparks appear.');
  const stage=document.createElement('div');
  stage.style.cssText='display:flex;align-items:center;overflow:hidden;border-radius:7px;background:linear-gradient(90deg,#17100e12 45%,#17100eaa 76%,#17100ee6),url("assets/scene-gym.png") center/cover,#413126;color:#ffefd9;container-type:inline-size';
  const cueBox=document.createElement('div');
  cueBox.style.cssText='flex:1;display:grid;gap:2.2cqw;justify-items:center;text-align:center;padding-right:3.4cqw;font:600 3.1cqw DM,sans-serif;text-shadow:0 1px 3px #190d09';
  cueBox.innerHTML='<b style="font-size:3.7cqw;white-space:nowrap"></b><kbd style="font:700 3.25cqw Plex,monospace;border-radius:4px;min-width:20cqw;padding:1cqw;box-shadow:0 3px #17110d;text-shadow:none"></kbd><div style="width:90%;height:5px;margin-top:1cqw;background:linear-gradient(90deg,#886e5c 44%,#70c485 44% 63%,#886e5c 63%);position:relative"><i style="position:absolute;top:-4px;height:13px;width:4px;background:ivory"></i></div>';
  const title=cueBox.querySelector('b'),badge=cueBox.querySelector('kbd'),marker=cueBox.querySelector('i');
  stage.append(canvas,cueBox);
  root.replaceChildren(stage);
  const V=(x,y,z)=>new T.Vector3(x,y,z), axis=V(0,-1,0), unit=new T.BoxGeometry();
  const hemi=new T.HemisphereLight(0xfff4e6,0xdbcbbf,1.85);
  const keyLight=new T.DirectionalLight(0xffebce,2.05),rim=new T.DirectionalLight(0xd4e5ff,1.4);
  keyLight.position.set(3,6,4);rim.position.set(-3,4,-4);
  scene.add(hemi,keyLight,rim,station,load);
  // Undo the item viewer's bounding-box centering. Mobile stations use a
  // scale-3 item_display, with the model origin at pixel (8,8,8).
  const units=3/16;
  function mount(model,y){
    const c=model.userData.center;
    model.rotation.y=Math.PI;
    model.scale.setScalar(units);
    model.position.set((8-c.x)*units,y+(c.y-8)*units,(8-c.z)*units);
  }
  mount(station,1.5);
  mount(load,0);
  const offset=load.position.clone();
  const treads=run?load.children.slice(1).map(mesh=>({mesh,z:mesh.position.z*units})):[];
  // A soft contact shadow anchors the original rubber mat to the room floor.
  const shade=document.createElement('canvas');shade.width=shade.height=128;
  const ctx=shade.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#110907cc');grad.addColorStop(.68,'#11090780');grad.addColorStop(1,'#11090700');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(shade);
  const shadow=new T.Mesh(new T.PlaneGeometry(run?2.5:3.7,run?3.7:3.2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.008;scene.add(shadow);
  // The same atlas as the shared runner. Each link's +Y end is proximal.
  function part(name,w,h,d=w){
    const m=api.runnerPart(name,w,h,d);
    // Upturned palms expose the arm atlas's sleeve-colored underside.
    // Continue the final row of wrist pixels around the end of the hand.
    if(name.endsWith('Hand')||name.endsWith('Forearm')){
      const uv=m.geometry.attributes.uv;
      for(let i=0;i<4;i++)uv.setXY(12+i,uv.getX(16+i),uv.getY(18)-.5/m.material.map.image.height);
    }
    scene.add(m);return m;
  }
  const torso=part('torso',.50,.715,.25),head=part('head',.473,.473);
  const limbs=[-1,1].map(s=>{
    const side=s>0?'left':'right';
    return {s,arm:part(side+'Sleeve',.226,1),forearm:part(side+'Forearm',.211,1),
      thigh:part(side+'Thigh',.233,1),calf:part(side+'Shin',.224,1),
      hand:part(side+'Hand',.192,.18),shoe:part(side+'Foot',.228,.14,.294)};
  });
  function segment(mesh,a,b){
    const d=b.clone().sub(a);mesh.scale.y=d.length()+.04;
    mesh.position.lerpVectors(a,b,.5);mesh.quaternion.setFromUnitVectors(axis,d.normalize());
  }
  function hinge(a,b,pole,r){
    const delta=b.clone().sub(a),height=Math.sqrt(Math.max(0,r*r-delta.lengthSq()/4));
    delta.normalize();pole.addScaledVector(delta,-delta.dot(pole)).normalize();
    return a.clone().lerp(b,.5).addScaledVector(pole,height);
  }
  const spark=new T.MeshBasicMaterial({color:0x94fc87});
  const sparks=Array.from({length:10},()=>{
    const g=new T.Group();scene.add(g);
    for(const [x,y] of [[.115,.033],[.033,.115]]){const p=new T.Mesh(unit,spark);p.scale.set(x,y,.032);g.add(p);}
    return g;
  });
  const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x));
  // At a rear three-quarter angle the treadmill console faces the viewer.
  let yaw=T.MathUtils.degToRad(run?116:bench?-29:squat?26:dead?38:press?31:24);
  function draw(time){
    const tick=time/50-17,cue=tick>=30&&tick<43, phase=2*Math.PI*clamp((tick-2)/60)*3;
    const p=ease((tick-4)/26)-ease((tick-44)/20);
    const y=bench?1.3-.414*p:squat?1.5-.49*p:dead?.437+.521*p:press?1.35+.753*p:curl?.85+.635*p:.15;
    const z=bench?.09*p:squat?.064*p:dead?.01-.062*p:press?.374*clamp((2.103-y)/.201):curl?.35*Math.sin(Math.PI*p)+.06*p:0;
    load.position.copy(offset);load.position.y+=y;load.position.z+=z;
    // The console and rails stay fixed. Only the belt ribs travel rearward.
    for(const {mesh,z:rest} of treads){
      const travel=clamp((tick-2)/60)*4.32;
      mesh.position.z=((rest+travel+1.08)%2.16-1.08)/units;
    }
    const lean=bench?-Math.PI/2:squat?.08+.462*p:press?-.076:dead?.045+.98*(1-p):run?.18+.03*Math.cos(phase*2):.07;
    const hip=bench?V(0,.75,.56):squat?V(0,y-.661*Math.cos(lean),z+.19-.661*Math.sin(lean)):
      press?V(0,.731,.064):dead?V(0,.535+.325*p,-.548+.232*p):run?V(.024*Math.sin(phase),.903+.068*Math.abs(Math.cos(phase)),-.118):V(0,.846,-.075);
    const up=V(0,Math.cos(lean),Math.sin(lean)), shoulder=hip.clone().addScaledVector(up,.59);
    torso.position.copy(hip).addScaledVector(up,.3575);torso.rotation.x=lean;
    head.rotation.x=bench?-1.26:.14+lean*.38;
    head.position.copy(hip).addScaledVector(up,.725).addScaledVector(V(0,Math.cos(head.rotation.x),Math.sin(head.rotation.x)),.232);
    for(const l of limbs){
      const s=l.s, top=shoulder.clone().add(V(s*.338,0,0)),start=hip.clone().add(V(s*.137,0,0));
      const a=phase+(s>0?Math.PI:0),rise=Math.max(0,-Math.sin(a)),swing=Math.cos(a);
      const ankle=bench?V(.435*s,.15,1.01):run?V(.146*s,.28+.259*rise,-.125+.362*swing-.122*rise):
        V(s*(squat?.292:press?.305:.198),press?.35:dead?.177:curl?.16:.15,squat?.188:press?.637:dead?-.295:-.07);
      let elbow,hand;
      if(run){
        elbow=top.clone().add(V(s*.028,-.292,-.235*swing-.056));
        hand=elbow.clone().add(V(-.042*s,-.224*swing+.041,.272-.066*Math.abs(swing)));
      }else{
        hand=V(s*(curl?.577:dead?.437:.49),y,z);
        elbow=hinge(top,hand,bench?V(s,.12,.64):press?V(s*.89,-.82,.19):curl?V(s*.42,-1,-.67):squat?V(s*.46,-1,-.18):V(s*.36,0,-1),press?.374:curl?.332:.307);
      }
      const knee=bench?V(.357*s,.671,.948):hinge(start,ankle,V(s*(squat?.54:.15),0,1),press?.39:.357);
      segment(l.thigh,start,knee);segment(l.calf,knee,ankle);segment(l.arm,top,elbow);segment(l.forearm,elbow,hand);
      l.hand.position.copy(hand);l.hand.quaternion.copy(l.forearm.quaternion);
      l.shoe.position.copy(ankle).add(V(0,-.035,.034));
    }
    const target=bench?.70:press?1.14:squat?1.12:run?1.02:.96;
    camera.position.set(6*Math.sin(yaw),target+(bench?3.12:run?1.90:1.66),6*Math.cos(yaw));camera.lookAt(0,target,0);
    sparks.forEach((g,i)=>{
      g.visible=cue;if(!cue)return;
      const a=i*2.4,r=.49+(i%4)/7;
      g.position.set(Math.cos(a)*r,(bench?1.31:1.98)+.32*(tick-30)/13+.21*Math.sin(i*5),Math.sin(a)*r);
      g.quaternion.copy(camera.quaternion);
    });
    renderer.render(scene,camera);
    const text=tick<0?'Right-click':tick<30?'Wait for green':cue?'Tap Shift':run?'Keep pace':'Good rep';
    if(title.textContent!==text){
      title.textContent=text;title.style.color=cue?'#9cff94':'#ffefd9';
      badge.textContent=tick<0?'START':tick<43?'SHIFT':'✓';
      badge.style.background=cue?'#9cff94':'#6c5140';badge.style.color=cue?'#212319':'#ffefd9';
    }
    badge.style.transform=tick>=36&&tick<40?'translateY(3px)':'none';
    marker.style.left=(100*clamp(tick/68))+'%';
  }
  let time=matchMedia('(prefers-reduced-motion: reduce)').matches?2480:0,last=0,frame=0;
  function loop(now){
    if(!last||now-last>31){if(last)time=(time+Math.min(120,now-last))%4250;last=now;draw(time)}
    frame=requestAnimationFrame(loop);
  }
  function setPlaying(on){
    cancelAnimationFrame(frame);last=0;
    draw(time);if(on)frame=requestAnimationFrame(loop);
  }
  let drag=null;
  canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.016;drag=e.clientX;draw(time)}};
  canvas.onlostpointercapture=()=>{drag=null};
  const detach=SBGuide.motion(root,setPlaying,direction=>{
    time=(time+direction*425+4250)%4250;draw(time);
  });
  return ()=>{detach();cancelAnimationFrame(frame);api.dispose(scene);map.dispose();renderer.dispose();renderer.forceContextLoss()};
});
