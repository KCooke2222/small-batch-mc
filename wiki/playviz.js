// A short, playable fingering guide. Pitches and onset intervals (ms) follow
// the public rehearsal scores. This synthesizer runs only on interaction.
(window.SBScenes ||= []).push(function instrumentGuide(item, root) {
  const part = item.id.split(':')[1];
  if (!item.id.startsWith('jam:') || !['concertina','banjo','fiddle','drum','trombone'].includes(part)) return;
  const tunes = [
    ['1812 Overture', [82,79,75,75,79,75,72,72,72,67,68,75], [1364], 455],
    ['Trumpet Concerto', [70,75,72,75,74,77,70,74,75], [662,220,662,221,220,221,220,221,662], 220],
    ['La donna è mobile', [87,87,87,90,88,85,85,85,85,88,87,83], [435,435,435,326,108,870,435,435,434,326,109,870]],
    ['Boléro', [72,71,72,74,72,71,69,72,72,69,72], [1500,250,250,250,250,250,250,500,250,250,1500]],
    ['Figaro Overture', [62,61,62,61,62,62,61,62,64,66,64,66,67], [117,117,118,117,469], 117],
    ['Menuett', [74,79,81,83,84,81,83,79], [469,469,468,469,937], 469],
    ['What Child Is This?', [55,56,60,65,67,65,68,73,78,68,77,73,68,65], [250,417,167,167,125,125,125,125,125,125,125,125,125,625]]
  ];
  const arr = (n, f) => Array.from({length:n}, (_,i) => f(i)).join('');
  const box = (x,y,w,h,c,attrs='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${attrs}/>`;
  const pads = [0,2,4,5,7,9,11];
  root.innerHTML=`<style>
    .sb-jam{background:#211510;color:#ffeacc;box-shadow:inset 0 0 0 2px #1c100c, inset 0 0 0 3px #855435;padding:10px;margin:0 0 12px}
    .sb-jam .j-strip{display:flex;align-items:center;gap:5px;font:12px var(--mono);padding:0 2px}
    .sb-jam .j-track{flex:1;min-width:0;color:#ffdc9c}
    .sb-jam button{min-height:34px;touch-action:manipulation;-webkit-user-select:none;user-select:none;color:#ffe6b7;font:600 13px DM,sans-serif}
    .sb-jam button:focus-visible{outline-color:#ffcb75}
    .sb-jam .j-face{position:relative;isolation:isolate;overflow:hidden;aspect-ratio:16/9;padding:0;border:0;background:#30211c url("assets/scene-tavern.png") center/cover;display:block;width:100%;cursor:pointer;touch-action:pan-y;-webkit-touch-callout:none}
    .sb-jam .j-face::before{content:"";position:absolute;inset:0;background:#190f085e;z-index:-1}
    .sb-jam .j-face img{display:block;position:absolute;inset:10% 8%;width:84%;height:80%;object-fit:contain;image-rendering:pixelated}
    .sb-jam svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
    .sb-jam [data-lit]{fill:#80ecbd}
    .sb-jam .j-hint{text-align:center;font:11px/1.5 var(--mono);color:#ddc09d;margin:6px 0 0}
  </style><div class="sb-jam">
    <div class="j-strip"><span class="j-track" aria-live="polite"></span></div>
    <button type="button" class="j-face" aria-label="Play ${item.name} sample" aria-description="Press and hold to play. Shift and Enter change tunes. Escape pauses the silent animation."><img src="${item.image}" alt=""><svg viewBox="0 0 320 180" aria-hidden="true">
    <g data-note fill="#a4edc5" visibility="hidden"><path d="M0 0h17v16h-8v-5h5V4H3v16h-9v-5h6z"/></g>
    <g data-pulse></g></svg></button>
    <div class="j-hint">In game · Hold right-click to play<br>Shift + right-click to change tunes</div>
  </div>`;
  const find = s=>root.querySelector(s);
  const face=find('.j-face');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ctx, master, pressedAt=0, index=0, beat=0, held=false, paused=reduced.matches, timer, rest, closed=false;
  const events = new AbortController();
  function on(el, type, fn){ el.addEventListener(type,fn,{signal:events.signal}); }
  // Fall back to the catalogue render of this same item if WebGL is unavailable.
  // Mesh ranges follow the project builders in music/{art,new_art}.py.
  function instrument3D(){
    const T=window.THREE, kit=window.SB3D;
    if(!T || !kit)return;
    const model=kit.model(item.id);
    if(!model)return;
    const meshes=model.children, keys=new Map(), pistons=[];
    if(part==='concertina'){
      let index=59;
      for(let i=0;i<15;i++){
        const pitch=48+pads[i%7]+12*Math.floor(i/7);
        keys.set(meshes[index++],pitch);
        if(i<14 && ![2,6].includes(i%7)){
          keys.set(meshes[index++],pitch+1);
          keys.set(meshes[index++],pitch+1);
        }
      }
    }
    if(part==='banjo')for(const start of [82,91,100])pistons.push(meshes.slice(start,start+3));
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl){kit.dispose(model);return;}
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setSize(960,540,false);
    canvas.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;filter:drop-shadow(0 5px 3px #11090466)';
    const scene=new T.Scene();
    const light=new T.DirectionalLight(0xfff3d9,2.1);
    light.position.set(-2,5,4);
    scene.add(model,light,new T.HemisphereLight(0xfff8ea,0xd6bfaa,1.9));
    const angles={concertina:[57,0,0],banjo:[17,122,-9],fiddle:[18,-12,-9],drum:[35,-26,-5],trombone:[15,121,-8]}[part];
    model.rotation.set(...angles.map(T.MathUtils.degToRad),'ZXY');
    const rest=meshes.map(m=>m.position.clone());
    const slide=part==='trombone'?meshes.slice(85):[];
    const bow=part==='fiddle'?meshes.slice(75):[];
    const bounds=new T.Box3().setFromObject(model,true);
    // Fit both ends of each stroke, including the tip of the bow.
    for(const [moving,axis,extremes] of [[slide,'z',[-5.8,3.56]],[bow,'y',[-1.35,4.55]]]){
      if(!moving.length)continue;
      for(const delta of extremes){
        moving.forEach(m=>m.position[axis]+=delta);
        bounds.expandByObject(model,true);
        moving.forEach(m=>m.position[axis]-=delta);
      }
    }
    const span=bounds.getSize(new T.Vector3());
    const center=bounds.getCenter(new T.Vector3());
    const h=Math.max(span.y/.78,span.x/1.52),w=h*16/9;
    const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,20);
    camera.position.set(center.x,center.y-.025*h,4);
    const render=()=>renderer.render(scene,camera);
    render();
    face.append(canvas);
    face.querySelector('img').remove();
    const ray=new T.Raycaster();
    function hit(e){
      if(!keys.size)return;
      const b=canvas.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
      return keys.get(ray.intersectObjects(meshes,false)[0]?.object);
    }
    const activeKey=new T.MeshStandardMaterial({color:0x75e6bb,emissive:0x16422c});
    const original=meshes.map(m=>m.material);
    const rotations=meshes.map(m=>m.rotation.z);
    let frame;
    function restore(){
      meshes.forEach((m,i)=>{
        m.position.copy(rest[i]);
        m.rotation.z=rotations[i];
        m.material=original[i];
      });
    }
    function play(pitch,i,ms,pressed){
      cancelAnimationFrame(frame);
      const started=performance.now(), duration=Math.min(ms*.92,500);
      function animate(now){
        restore();
        const t=Math.min(1,(now-started)/duration);
        const amount=reduced.matches?0:Math.min(1,t*7,(1-t)*3);
        if(t<1){
          const playing=pressed??(48+((pitch-48)%24));
          keys.forEach((p,m)=>{
            if(p===playing){m.material=activeKey;m.position.y-=.48*amount;}
          });
          pistons.forEach((set,j)=>{
            if((pitch%7+1)&(1<<j))set.forEach(m=>m.position.y-=.91*amount);
          });
          slide.forEach(m=>m.position.z+=((pitch%7)*1.56-5.8)*amount);
          for(const m of bow){
            const travel=(i%2?-1.35:4.55)*amount;
            m.position.y+=travel;m.position.x-=.052*travel;
          }
          if(part==='drum')for(const [start,sign] of [[81,-1],[103,1]]){
            const lift=sign===(i%2?1:-1)?-.32:.63;
            const angle=T.MathUtils.degToRad(-sign*36.45*lift)*amount;
            const pivot=rest[start+1].clone();
            pivot.x+=sign*.13;
            for(const m of meshes.slice(start,start+4)){
              m.position.sub(pivot).applyAxisAngle(new T.Vector3(0,0,1),angle).add(pivot);
              m.position.y+=.62*lift*amount;m.rotation.z+=angle;
            }
          }
          if(!reduced.matches)frame=requestAnimationFrame(animate);
        }
        render();
      }
      animate(started);
    }
    function clear(){cancelAnimationFrame(frame);restore();render();}
    return {hit,play,clear,dispose(){
      cancelAnimationFrame(frame);restore();activeKey.dispose();
      kit.dispose(model);renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }};
  }
  let stage;
  try { stage=instrument3D(); } catch(error) { console.warn('Using catalogue instrument render',error); }
  function title(){
    find('.j-track').textContent=(index+1)+' / '+tunes.length+'  ·  '+tunes[index][0];
    find('[data-pulse]').innerHTML=arr(tunes[index][1].length,i=>box(160+(i-tunes[index][1].length/2)*12,169,9,3,'#ebc088'));
  }
  function muteOutput(){
    if(!ctx)return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0,ctx.currentTime,.008);
  }
  function note(pitch,ms,keyPress) {
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio)return;
    if(!ctx){ctx=new Audio();master=ctx.createGain();master.connect(ctx.destination);}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(.16,t,.005);
    function tone(f, harmonics, length, attack, decay, endFreq=f){
      const osc=ctx.createOscillator(), env=ctx.createGain();
      osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length+1),new Float32Array([0,...harmonics])));
      osc.frequency.setValueAtTime(f,t);
      if(f!==endFreq)osc.frequency.exponentialRampToValueAtTime(endFreq,t+.08);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(.85,t+attack);
      env.gain.exponentialRampToValueAtTime(decay,t+length);
      env.gain.exponentialRampToValueAtTime(.0001,t+length+.05);
      osc.connect(env).connect(master);osc.start(t);osc.stop(t+length+.06);
    }
    if(part==='drum'){tone(186,[1,.2,.16,.02],.18,.003,.004,87);tone(950,[1,.55,.35,.3],.035,.002,.001,480);return;}
    let f=440*2**((pitch-69)/12);
    if(part==='trombone') f/=index===6 ? 2 : 4;
    if(part==='concertina' && (index!==6 || keyPress))f/=2;
    if(part==='banjo' && pitch>82)f/=2;
    const shape={concertina:[1,.45,.14,.09,.035],banjo:[1,.82,.63,.4,.21,.13,.08],fiddle:[1,.42,.56,.23,.28,.14,.11,.08],trombone:[1,.76,.41,.31,.11,.07]}[part];
    const piano=part==='concertina';
    tone(f,shape,ms*.00088,piano ? .004 : .035, piano ? .045 : .48);
  }
  function reset(){
    root.querySelectorAll('[data-lit]').forEach(el=>el.removeAttribute('data-lit'));
    find('[data-note]').setAttribute('visibility','hidden');
  }
  // Only direct input ever creates an audio context. The ambient loop is silent.
  function preview(delay=0){
    clearTimeout(timer);
    if(!closed&&!held&&!paused&&!document.hidden)timer=setTimeout(()=>step(undefined,true),delay);
  }
  function step(key,silent=false){
    if(closed)return;
    clearTimeout(timer);
    clearTimeout(rest);reset();
    const [,line,intervals,base]=tunes[index], i=beat%line.length;
    const pitch=key ?? line[i], ms=key!=null?330:intervals[i]||base;
    find('[data-pulse]').children[i].setAttribute('data-lit','');
    if(!reduced.matches){
      const flag=find('[data-note]');
      flag.setAttribute('visibility','visible');
      flag.setAttribute('transform',`translate(${266+i%3*8},${15+(pitch%7)*5})`);
    }
    stage?.play(pitch,i,ms,key);
    if(!silent)note(key!=null?key+12:pitch,ms,key!=null);
    beat++;
    rest=setTimeout(()=>{reset();if(reduced.matches)stage?.clear();},Math.min(ms*.93,550));
    if(held)timer=setTimeout(()=>step(),ms);
    else preview(silent?ms:1000);
  }
  function stop(tap=false){
    if(closed)return;
    clearTimeout(timer);held=false;
    preview(950);
    if(!tap || performance.now()-pressedAt>145)muteOutput();
    else master?.gain.setTargetAtTime(0,ctx.currentTime+.15,.016);
  }
  function cycle(){stop();stage?.clear();clearTimeout(rest);reset();beat=0;index=(index+1)%tunes.length;title();preview();}
  function start(){stop();pressedAt=performance.now();held=true;step();}
  {
    const button=face;
    on(button,'contextmenu',e=>e.preventDefault());
    on(button,'pointerdown',e=>{
      if(e.button!==0 && e.button!==2)return;
      if(e.shiftKey){cycle();return;}
      button.setPointerCapture(e.pointerId);
      const key=stage?.hit(e);
      if(key){stop();step(Number(key));}
      else start();
    });
    on(button,'lostpointercapture',()=>{if(held)stop(true);});
    on(button,'keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();paused=!paused;stop();stage?.clear();reset();return;}
      if(!['Enter',' '].includes(e.key))return;
      e.preventDefault();
      if(!e.repeat)e.shiftKey?cycle():start();
    });
    on(button,'keyup',e=>{if(['Enter',' '].includes(e.key))stop(true);});
    on(button,'click',e=>{if(e.detail===0&&!held)step();});
  }
  on(reduced,'change',()=>{
    paused=reduced.matches;stop();stage?.clear();reset();
  });
  on(window,'blur',()=>stop());
  on(document,'visibilitychange',()=>{if(document.hidden)stop();else preview();});
  title();preview();
  return ()=>{closed=true;clearTimeout(timer);clearTimeout(rest);events.abort();stage?.dispose();if(ctx)ctx.close().catch(()=>{});};
});
