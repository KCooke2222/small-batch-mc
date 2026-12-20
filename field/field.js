window.FIELD_NOTES = true;
(() => {
'use strict';
const ingredients = {
  F:'Feather', L:'Leather', S:'String', D:'Diamond', H:'Tripwire hook',
  I:'Iron ingot', T:'Stick', R:'Redstone dust', B:'Bone', C:'Copper ingot',
  X:'TNT', A:'Amethyst shard', N:'Nether star'
};
const recipes = [
  {
    id:'wingsuit', group:'Slipstream', name:'Wingsuit', slots:grids.wingsuit, command:'gear set 2',
    intro:'Equip in your chest slot. Jump while falling to glide.',
    actions:[
      ['Space','Open your wings midair'],
      ['Look down','Dive to build speed'],
      ['Look up','Pull up gently to climb'],
      ['Hold Shift','Open the parachute'],
      ['Release','Resume gliding']
    ]
  },
  {
    id:'hook', group:'Slipstream', name:'Reel Hook', slots:grids.reel_hook, command:'gear set 3',
    intro:'Hook a solid block 4–48 blocks away. No wings needed.',
    actions:[
      ['Aim','Choose a solid block'],
      ['Hold right-click','Reel in and steer'],
      ['Release','Coast past the anchor'],
      ['Space','Optional · Glide out with a wingsuit']
    ]
  },
  {
    id:'whistle', group:'Wolfpack', name:'Pack Whistle', slots:grids.whistle, command:'gear set 1',
    intro:'Right-click the air to command your tamed wolves within 64 blocks.',
    modes:{
      Orders:[['Right-click','Open orders'],['Shift + use','Sit'],['Shift + use','Follow'],['G','Wolfpack → Dismiss to exit']],
      Battle:[['Orders','Select Battle'],['Attack','Wolves rush your target'],['Regroup','Wolves return to formation']],
      Sled:[['Orders','Ride the sled on open ground'],['W A S D','Steer · More wolves add speed'],['Shift','Dismount']],
      Jet:[['Choose shape','Select Jet, then glide with Elytra'],['5–8 wolves','Carry 1–4 bombs'],['Right-click','Drop a bomb · 2s cooldown'],['Shift + use','Exit Jet']],
      Mech:[['8+ wolves','Choose Dog mech'],['20+ wolves','Heavy frame'],['Right-click','Fire four shots · 1.4s reload'],['Shift','Dismount']]
    }
  },
  ...[
    ['echo','Echo',3,3],['extreme','Extreme',5,5.5],['super','Super',11,20]
  ].map(([id,tier,depth,radius],i) => ({
    id, group:'Afterblast', name:tier+' TNT', slots:grids[id], command:'blast set '+(i+1),
    intro:'Temporary crater up to '+depth+' blocks deep · '+radius+' block radius.',
    actions:[
      ['Right-click','Place the charge'],
      ['2s fuse','Step clear of the blast'],
      [depth+' blocks','Maximum depth · Falls still hurt'],
      ['~30s','Keep the area clear to rebuild']
    ],
    warning:'Ordinary TNT is permanent. Spills and fires can outlast the rewind.'
  })),
  {
    id:'eggs', group:'Silk', name:'Spider Eggs', slots:'.........', command:'spiders',
    intro:'Regal Jumper, Huntsman and Tarantula spawn eggs. Hatch a spider on any block in the Overworld.',
    actions:[
      ['/trigger spiders','Get all three eggs'],
      ['Right-click','Hatch a spider on the block you aim at'],
      ['Overworld','Eggs only hatch in the Overworld']
    ]
  },
  {
    id:'prank', group:'Silk', name:'Prank Egg', slots:'.........', command:'spiders set 4', image:'silk/huntsman.png',
    intro:'A huntsman that hides on the ceiling and drops on the next player to walk underneath. It never bites whoever placed it.',
    actions:[
      ['/trigger spiders set 4','Get a Prank Egg'],
      ['Right-click','Hatch it in a room · It climbs to the ceiling and waits'],
      ['Walk under it','Safe for you · Anyone else gets grabbed'],
      ['/trigger spiders set 3','Show its path while it climbs']
    ]
  }
];

window.ITEMS = recipes.map(r => {
  const grid = [...r.slots].map(k=> k==='.' ? null : {name:ingredients[k]});
  const counts = new Map();
  for (const a of grid) if (a) counts.set(a.name, (counts.get(a.name)||0)+1);
  return {...r, category:r.group, grid, shaped:r.group==='Slipstream',
    ingredients:[...counts].map(([name,count])=>({name,count})),
    count:1, image:r.image||(r.group==='Afterblast'?'ingredients/tnt.png':r.group==='Silk'?'silk/eggs.png':r.id+'.png'),
    description:r.intro, steps:(r.actions||Object.values(r.modes).flat()).map(pair=>pair.join(' '))};
});

function commands(item) {
  const tnt=item.group==='Afterblast'||item.group==='Silk';
  const panel=document.createElement(tnt?'div':'details');
  panel.className='commands';
  panel.innerHTML=tnt?'<strong>Get '+item.name+'</strong>':'<summary>Demo commands</summary>';
  function row(value, pack=false) {
    const line=document.createElement('div');
    line.className='command-line';
    const code=document.createElement('code');
    code.textContent='/trigger '+value;
    line.append(code);
    let size;
    if(pack) {
      size=document.createElement('input');
      Object.assign(size,{type:'number',min:0,max:100,value:8,required:true});
      size.setAttribute('aria-label','Wolf count, 0 to 100');
      size.onkeydown=e=>e.stopPropagation();
      line.append(size);
    }
    const button=document.createElement('button');
    button.type='button';
    const label=tnt?'Copy command':'Copy';
    button.textContent=label;
    button.setAttribute('aria-label','Copy '+(pack?'wolf count':item.name)+' command');
    button.onclick=async()=>{
      if(size&&!size.reportValidity()) return;
      const text=code.textContent+(size?' '+size.valueAsNumber:'');
      try {
        await navigator.clipboard.writeText(text);
        button.textContent='Copied · Paste in chat';
      } catch {
        // A selectable full command also works on untrusted LAN hosts.
        window.prompt('Copy command',text);
      }
      setTimeout(()=>button.textContent=label,1200);
    };
    line.append(button);
    panel.append(line);
  }
  row(item.command);
  if(item.id==='whistle') {
    row('wolves set',true);
    panel.insertAdjacentHTML('beforeend','<small>0–100 wolves · Dismiss before reducing</small>');
  }
  document.querySelector('.intro').append(panel);
}

let ready;
function load(src) {
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src; script.onload=resolve; script.onerror=reject;
    document.head.append(script);
  });
}
const images={};
function asset(name) {
  if(!images[name]) {
    const img=images[name]=new Image();
    img.src=(name==='whistle'||name==='hook'?'':['jumper','huntsman','tarantula'].includes(name)?'silk/':'assets/')+name+'.png';
  }
  return images[name];
}

const clamp=n=>Math.max(0,Math.min(1,n));
function smooth(n) {n=clamp(n);return n*n*(3-2*n);}
const wave=n=>Math.sin(Math.PI*n);
function draw(ctx,item,mode,t) {
  const phase=Math.floor(t), f=t-phase;
  ctx.clearRect(0,0,400,215);
  function stamp(name,x,y,w,angle=0,flip=false) {
    const img=asset(name);
    if(!img.naturalWidth)return;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(angle);
    if(flip)ctx.scale(-1,1);
    ctx.drawImage(img,-w/2,-w/2,w,w);
    ctx.restore();
  }
  function line(x,y,a,b) {
    ctx.strokeStyle='#f3e8d0';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
  }
  // A 128-pixel cube projects to a 106×53 diamond with 65px sides.
  function island(x,y,n,size,material='grass') {
    for(let r=0;r<2*n-1;r++)for(let i=0;i<n;i++) {
      const j=r-i;
      if(j>=0&&j<n)stamp(material,x+(i-j)*size*.41,y+(r-n+1)*size*.205,size);
    }
  }
  function shadow(x,y,w) {
    ctx.fillStyle='rgba(17,11,7,.33)';
    ctx.beginPath();
    ctx.ellipse(x,y,w/2,w/8,0,0,Math.PI*2);
    ctx.fill();
  }
  function burst(x,y,r) {
    if(r<=0||r>=1)return;
    ctx.save();ctx.globalAlpha=1-r*r;
    for(let i=0;i<20;i++){
      const a=i*2.4, d=(28+i*2.4)*Math.sqrt(r);
      const size=(i%5+6)*(1-r*.6);
      ctx.fillStyle=['#fff3cf','#f8bd50','#f0ebe0','#b4ae9e'][i%4];
      ctx.fillRect(x+d*Math.cos(a),y+d*Math.sin(a)-25*r,size,size);
    }
    ctx.restore();
  }
  if(item.group==='Afterblast') {
    const reach={echo:1.6,extreme:2.6,super:4.1}[item.id];
    // Block the horizon behind the opened cross section.
    const shade=ctx.createLinearGradient(0,73,0,190);
    shade.addColorStop(0,'rgba(24,14,10,0)');
    shade.addColorStop(.15,'rgba(24,14,10,.88)');
    shade.addColorStop(1,'#0d0908');
    ctx.fillStyle=shade;
    ctx.fillRect(0,73,400,142);
    // Section view. Delay each column slightly as the wave moves outward.
    for(let z=0;z<3;z++)for(let i=-7;i<=7;i++) {
      const x=200+i*32+((z%2)*16),y=74+z*8;
      const d=Math.hypot((x-200)/32,z-1);
      const depth=Math.ceil(reach-d+(i%2)*.18);
      for(let j=0;j<8;j++) {
        if(j<depth && t>2+d*.045 && t<3.15+(depth-j)*.12)continue;
        stamp(j===0?'grass':j===1?'dirt':'stone',x,y+j*20,39);
      }
    }
    if(t<2) {
      ctx.save();
      if(t>1&&Math.cos(t*26)>0)ctx.filter='brightness(2.5)';
      stamp('tnt',200,43,48+3*wave(f));
      ctx.restore();
    }
    burst(200,56,(t-2)*1.7);
    return;
  }
  if(item.group==='Silk') {
    for(let i=4;i>=0;i--)island(262,128+i*25,3,52,i?'stone':'grass');
    shadow(92,170,55);
    stamp('pilot',92,124,98);
    const eggs=['jumper','huntsman','tarantula'];
    if(phase===0)eggs.forEach((n,i)=>stamp(n,62+i*30,58-12*smooth(f*3-i*.4),26));
    else {
      const p=smooth((f-.1)*2.2), egg=eggs[(phase-1)%3];
      if(p<1)stamp(egg,116+146*p,104-70*wave(p)+10*p,26,p*6);
      burst(262,110,(f-.55)*1.8);
      if(f>.6)stamp(egg,262,104,34);
    }
    return;
  }
  if(item.group==='Slipstream') {
    const hook=item.id==='hook';
    for(let i=6;i>=0;i--){
      island(42,159+i*25,3,52,i?'stone':'grass');
      island(356,(hook?101:206)+i*25,3,52,i?'stone':'grass');
    }
    if(hook) {
      const p=smooth((t-.8)/1.9), open=smooth(t-2.7);
      const x=60+251*p+40*open,y=114-70*p+7*wave(p)-6*open;
      if(t<2.35)line(x+11,y, x+11+(306-x)*smooth((t-.35)*2),y+(72-y)*smooth((t-.35)*2));
      stamp(t<3?'pilot':'glide',x,y,t<3?67:80,t<3?.25*wave(p):-.1);
      if(t<2.35)stamp('hook',x+14,y,26);
    } else {
      const x=60+281*smooth(t/5),y=109+32*wave((t-.8)/2.03)*smooth(t-.6)+14*smooth(t-3)-25*wave(clamp(t/2));
      const chute=t>3&&t<4;
      stamp(t<.55?'pilot':chute?'chute':'glide',x,chute?Math.max(64,y):y,chute?119:t<.55?75:96,
            t<.55||chute?0:.37*Math.cos((t-.8)*Math.PI/2.03));
    }
    return;
  }
  if(mode==='Jet') {
    const sway=wave(t*2)*5;

    for(let r=-4;r<=4;r++) {
      const x=272-Math.abs(r)*34, y=77+r*14+sway;
      stamp('wolf',x,y,45);
      if(Math.abs(r)<3)stamp('wolf',x-47,y,45);
      if(!r)stamp('glide',154,y,75);
    }
    for(let j=0;j<4;j++) {
      const u=clamp((t-2-j*.13)*1.6);
      if(u<1)stamp('wolf',190-j*24-32*u,106+sway+86*u*u,27,.65*u);
      burst(158-j*24,188,(t-2.6-j*.13)*2.7);
    }
    return;
  }
  if(mode==='Mech') {
    shadow(160,171,112);
    const lift=phase===3?0:3*wave(t*2);
    const heavy=t>1;
    for(const dir of [-1,1]) {
      const x=160+dir*22;
      for(let i=0;i<3;i++)stamp('front',x,148-22*i+lift,39);
      if(heavy)for(let i=0;i<3;i++)stamp('front',x+dir*16,148-22*i+lift,34);
      for(let i=0;i<3;i++)stamp('wolf',x+dir*16,96-i*20+lift,39,0,dir<0);
    }
    for(let i=0;i<3;i++)stamp('wolf',160,109-i*15+lift,47);
    stamp('pilot',160,60+lift,68);
    for(let i=0;i<3;i++)stamp('wolf',211+i*23,81+lift,43);
    for(let i=0;i<4;i++){
      const u=(t-2-i*.15)*3;
      if(u<0||u>1)stamp('wolf',228,104+i*13+lift,30);
      else stamp('wolf',258+130*u,80+lift+40*u*u,30,.36*u);
    }
    return;
  }
  if(mode==='Sled'){
    shadow(92,157,116);
    stamp('pilot',78,95-25*wave(phase===2?f:0),80);
    stamp('sled',94,128,118);
    // Fan six traces from the runners, with each end following its collar.
    for(const side of [-1,1]) {
      const team=Array.from({length:3},(_,i)=>({
        x:199+i*64+8*side,
        y:110+(64-19*i)*side+3*wave(t*8+i)
      }));
      for(const {x,y} of team)shadow(x,y+22,49);
      ctx.save();
      ctx.lineCap='round';
      for(const [i,{x,y}] of team.entries()) {
        const start=side<0?88+i*8:108+i*8, end=x+9;
        ctx.beginPath();
        const height=side<0?121+i*5:151-i*5;
        ctx.moveTo(start,height);
        ctx.quadraticCurveTo((start+end)/2,(height+y)*.5+5,end,y-2);
        ctx.strokeStyle='#382619';ctx.lineWidth=2.2;ctx.stroke();
        ctx.strokeStyle='#f2cf91';ctx.lineWidth=1.1;ctx.stroke();
      }
      ctx.restore();
      for(const {x,y} of team)stamp('wolf',x,y,55);
    }
    return;
  }

  const attack=mode==='Battle'?wave(clamp(t-1)*.5)*(1-smooth(t-2)):0;
  const sit=mode==='Orders'&&phase===1;
  const run=mode==='Orders'&&phase===2?wave(f):0;
  const playerX=171+run*46;
  for(const r of [-1,1]) {
    if(r===1){
      shadow(playerX,143,55);
      stamp('pilot',playerX,98,98);
      stamp('whistle',playerX+24,103,32,-.3);
    }
    for(let i=0;i<4;i++){
      const x=66+71*i+r*9+attack*(153-34*i)+run*24;
      const y=134+r*30+Math.abs(i-1.6)*4+wave(t*6+i)*(run+attack)*4;
      shadow(x,y+20,53);
      stamp(sit?'sit':'wolf',x,y,62);
    }
  }
  if(mode==='Battle')burst(323,125,(t-1.62)*3);
}

function lesson(item,box) {
  const canvas=document.createElement('canvas');
  canvas.width=800;canvas.height=430;canvas.className='field-stage';
  canvas.setAttribute('role','img');
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);ctx.imageSmoothingEnabled=false;
  const hint=document.createElement('div');
  hint.className='field-hint';
  const key=document.createElement('strong'), desc=document.createElement('span');
  hint.append(key,desc);
  let mode='Orders', actions=item.actions||item.modes[mode], elapsed=0, last=-1, frame, live=true;
  function paint() {
    const t=elapsed%actions.length,i=Math.floor(t);
    draw(ctx,item,mode,t);
    if(i!==last){
      [key.textContent,desc.textContent]=actions[i];
      canvas.setAttribute('aria-label',actions[i].join(' · '));
      last=i;
    }
  }
  if(item.modes){
    const menu=document.createElement('div');
    menu.className='field-modes';menu.setAttribute('role','group');
    menu.setAttribute('aria-label','Wolfpack order');
    for(const name of Object.keys(item.modes)){
      const b=document.createElement('button');
      b.type='button';b.textContent=name;
      b.setAttribute('aria-pressed',String(name===mode));
      b.onclick=()=>{
        mode=name;actions=item.modes[mode];elapsed=0;last=-1;
        for(const el of menu.children)el.setAttribute('aria-pressed',String(el===b));
        paint();
      };
      menu.append(b);
    }
    box.append(menu);
  }
  box.append(canvas,hint);
  if(item.warning) {
    const warning=document.createElement('small');
    warning.className='field-caution';
    warning.textContent=item.warning;
    box.append(warning);
  }
  const assets=item.id==='whistle'?['grass','stone','pilot','glide','wolf','front','sit','sled','whistle']:
    item.group==='Afterblast'?['grass','stone','dirt','tnt']:
    item.group==='Silk'?['grass','stone','pilot','jumper','huntsman','tarantula']:['pilot','glide','grass','stone','hook','chute'];
  Promise.allSettled(assets.map(n=>asset(n).decode())).then(()=>{if(live)paint()});
  let visible=true,running=false,prev=0;
  function step(now){
    if(prev)elapsed+=Math.min(100,now-prev)/1900;
    prev=now;
    paint();
    frame=requestAnimationFrame(step);
  }
  function sync(){
    cancelAnimationFrame(frame);prev=0;paint();
    if(visible&&running)frame=requestAnimationFrame(step);
  }
  const obs=new IntersectionObserver(([entry])=>{if(live){visible=entry.isIntersecting;sync()}});
  obs.observe(canvas);
  const release=window.SBGuide.motion(canvas, value=>{running=value;sync()},dir=>{
    elapsed=(Math.floor(elapsed)+dir+actions.length)%actions.length+.45;
    paint();
  });
  return ()=>{live=false;release();obs.disconnect();cancelAnimationFrame(frame)};
}

window.SBGuide.mount=(item,box)=>{
  commands(item);
  const release=lesson(item,box);
  const frame=document.querySelector('.print');
  let off;
  if(window.top===window && item.group!=='Afterblast' && item.group!=='Silk') {
    ready ||= Promise.all([load('../wiki/three.min.js'),load('models.js'),load('viewer.js')]);
    ready.then(()=>{if(frame.isConnected) off=window.fieldViewer(item.id,frame)}).catch(()=>{});
  }
  return ()=>{release();off?.()};
};
})();
