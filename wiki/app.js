'use strict';
const $ = s => document.querySelector(s);
const items = window.ITEMS;
const groups = [...new Set(items.map(i=>i.category))];
const styles = {pub:window.FIELD_NOTES?' Field Notes':' Pub',gazette:' Gazette',workbench:' Workbench',index:' Index'};
const url = new URL(location.href);
let style = Object.hasOwn(styles,url.searchParams.get('style'))?url.searchParams.get('style'):'pub';
const esc = s=>String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const no = n=>String(n).padStart(2,'0');
const slug = s=>s.toLowerCase().replace(/\s+/g,'-');
const query = $('#search'), chapter = $('#chapters'), detail = $('#detail');
let unmount = () => {};
const findCurrent = ()=> items.find(i=>'#'+i.id===location.hash || i.id===new URL(location.href).searchParams.get('item')&&!location.hash)||items[0];
let item=findCurrent(), batch=1, expanded=new Set([item.category]);
const icon = (i,cls='')=>'<img class="'+cls+'" src="'+esc(i.image)+'" alt="">';
const link = (i,content)=>'<a href="#'+i.id+'" data-item="'+i.id+'"'+(item===i?' aria-current="page"':'')+'>'+content+'</a>';
function themes(){
  document.documentElement.dataset.style=style;
  $('#suffix').textContent=styles[style];
  document.querySelectorAll('[data-style-link]').forEach(el=>{
    const name=el.dataset.styleLink;
    el.href='?style='+name+'#'+item.id;
    el.setAttribute('aria-pressed',name===style);
  });
  $('#total').innerHTML=items.length+' entries<br><b>'+groups.length+' chapters</b>';
}
function matches(i){
  const text=[i.name,i.category, i.id,...i.ingredients.map(a=>a.name)].join(' ').toLowerCase().replace(/[-_]/g,' ');
  return query.value.toLowerCase().trim().replace(/[-_]/g,' ').split(/\s+/).every(word=>text.includes(word));
}
function rail(){
  const results=items.filter(matches), searching=query.value.trim();
  chapter.classList.toggle('filtered',Boolean(searching));
  const openAll=style!=='gazette';
  chapter.innerHTML=groups.map((name,j)=>{
    const subset=results.filter(i=>i.category===name);
    if(!subset.length)return '';
    const show=Boolean(searching)||(openAll?!expanded.has('!'+name):expanded.has(name));
    return '<section><button class="chapter" data-group="'+name+'" aria-expanded="'+show+'"><span class="bookno">'+no(j+1)+'</span><span>'+name+'</span><small>'+no(subset.length)+'</small><span class="plus">'+(show?'−':'+')+'</span></button><div class="links" '+(show?'':'hidden')+'>'+subset.map(i=>link(i,icon(i)+'<span>'+esc(i.name)+'</span>')).join('')+'</div></section>';
  }).join('')||'<p class="empty">No matches for “'+esc(query.value)+'”.</p><button data-clear>Clear search</button>';
  if(style==='workbench'||style==='pub')chapter.querySelectorAll('a[data-item]').forEach(el=>{el.title=el.textContent;el.setAttribute('aria-label',el.title)});
}
function recipe(){
  const cells=item.grid || item.ingredients.flatMap(a=>Array(a.count).fill(a));
  if(!cells.length)return '';
  const slots=Array.from({length:9},(_,n)=>{
    const a=cells[n];
    return a?'<button class="slot" data-ingredient="'+esc(a.name)+'" title="Find recipes with '+esc(a.name)+'"><img src="ingredients/'+slug(a.name)+'.png" alt="'+esc(a.name)+'"></button>':'<span class="slot"></span>';
  }).join('');
  return '<section class="recipe"><h2>Crafting<span class="meta">'+(item.shaped?'Shaped':'Shapeless')+'</span></h2><div class="matrix"><div class="grid" aria-label="Crafting table for one batch">'+slots+'</div><span class="arrow" aria-hidden="true">⟶</span><div class="yield">'+icon(item)+'<b>×'+item.count+'</b></div></div><div class="mult"><span>Ingredients</span><div><button data-add="-1" aria-label="Remove one batch">−</button><output id="batch"></output><button data-add="1" aria-label="Add one batch">+</button></div></div><ul class="ingredients">'+item.ingredients.map(a=>'<li><button data-ingredient="'+esc(a.name)+'"><img alt="" src="ingredients/'+slug(a.name)+'.png">'+esc(a.name)+'</button><b data-num="'+a.count+'"></b></li>').join('')+'</ul></section>';
}
function quantities(){
  if(!$('#batch'))return;
  $('#batch').textContent=batch+' craft'+(batch===1?'':'s');
  $('.yield b').textContent='×'+item.count*batch;
  document.querySelectorAll('[data-num]').forEach(el=>el.textContent='× '+batch*Number(el.dataset.num));
  $('[data-add="-1"]').disabled=batch===1;$('[data-add="1"]').disabled=batch===64;
}
function render(){
  unmount();
  themes(); rail();
  document.title=item.name+' • Small Batch'+styles[style];
  const index=items.indexOf(item), prev=items[(index+items.length-1)%items.length], next=items[(index+1)%items.length];
  const group=items.filter(i=>i.category===item.category);
  const head='<div class="intro"><div class="overline"><span>'+esc(item.category)+'</span> <i></i> '+no(group.indexOf(item)+1)+' / '+no(group.length)+'</div><h1>'+esc(item.name)+'</h1><p>'+esc(item.description)+'</p>'+window.SBGuide.trade(item)+'</div>';
  const figure='<figure><div class="print">'+icon(item,'object')+'</div><figcaption>Fig. '+no(index+1)+' &nbsp; / &nbsp; '+esc(item.name)+'</figcaption></figure>';
  const procedure='<section class="steps"><h2>How to use</h2><div class="howto" role="group" aria-label="'+esc(item.steps.join(' '))+'"></div></section>';
  detail.innerHTML='<article class="feature">'+head+figure+'</article><div class="manual">'+(item.ingredients.length?recipe()+procedure:procedure)+'</div><nav class="pager" aria-label="Adjacent entries">'+link(prev,'← &nbsp;'+esc(prev.name))+link(next,esc(next.name)+' &nbsp;→')+'</nav>';
  quantities();
  unmount = window.SBGuide.mount(item, detail.querySelector('.howto'));
}
function mobile(open){document.body.classList.toggle('browsing',open);$('#browse').setAttribute('aria-expanded',open);$('#browse').textContent=open?'Close':'Browse';}
function navigate(i){
  item=i;batch=1;expanded.add(i.category);expanded.delete('!'+i.category);
  mobile(false);render();window.scrollTo(0,0);
  if(!matchMedia('(max-width:760px)').matches){
    const current=chapter.querySelector('[aria-current]');
    if(current){const c=current.getBoundingClientRect(),r=$('#rail'); if(c.bottom>innerHeight||c.top<75)r.scrollTop+=c.top-140;}
  }
}
function ingredient(name){
  query.value=name;mobile(true);rail();$('#rail').scrollTop=0;query.focus();query.select();
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button');if(!el)return;
 if(el.matches('.skip')){e.preventDefault();mobile(false);detail.focus();return}
 if(el.dataset.styleLink){
   if(e.ctrlKey||e.metaKey)return;
   e.preventDefault();style=el.dataset.styleLink;history.pushState({},'',el.href);render();
 }else if(el.dataset.group){
   const key=(style==='gazette'?'':'!')+el.dataset.group;
   if(query.value.trim()) {
     query.value='';
     if(style==='gazette')expanded.add(key);else expanded.delete(key);
   }else if(expanded.has(key))expanded.delete(key);else expanded.add(key);
   rail();
   chapter.querySelector('[data-group="'+el.dataset.group+'"]')?.focus({preventScroll:true});
 }else if(el.matches('[data-ingredient]'))ingredient(el.dataset.ingredient);
 else if(el.matches('[data-clear]')){query.value='';rail();query.focus()}
 else if(el.matches('[data-add]')){batch=Math.max(1,Math.min(64,batch+Number(el.dataset.add)));quantities()}
 else if(el.id==='browse')mobile(!document.body.classList.contains('browsing'));
 else if(el.matches('[data-item],#brand')&&el.hash===location.hash){mobile(false);window.scrollTo(0,0)}
});
query.addEventListener('input',rail);
window.addEventListener('popstate',()=>{const n=new URL(location.href).searchParams.get('style');style=Object.hasOwn(styles,n)?n:'pub';navigate(findCurrent())});
window.addEventListener('hashchange',()=>{if(item!==findCurrent())navigate(findCurrent())});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.target.closest('.howto')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){query.value='';query.blur();mobile(false);rail();return}
 if(e.target===query){
  if(['Enter','ArrowDown'].includes(e.key)){
   e.preventDefault();const first=chapter.querySelector('a');if(first)e.key==='Enter'?first.click():first.focus();
  }
  return;
 }
 if(e.key==='/'){e.preventDefault();mobile(true);query.focus();query.select()}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const links=$('.pager').children;links[e.key==='ArrowRight'?1:0].click()}
});
render();
