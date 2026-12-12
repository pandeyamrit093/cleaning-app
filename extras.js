// Extras for Waikato Cleaning: Main owner + Site owner logins, photos, weekly hours.
(()=>{
const SB=BASE+'/storage/v1/object/';
let photos=[];
const shrink=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):no(new Error('Bad photo')),'image/jpeg',.8)};i.onerror=()=>no(new Error('Bad photo'));i.src=URL.createObjectURL(f)});
const url=p=>SB+'public/site-photos/'+esc(p.path);
const photoBox=(s,can)=>`<section><h2>Photos</h2>${can?`${field('plabel','Area, e.g. Kitchen after','')}<input type="file" data-photofile accept="image/*" capture="environment">`:''}<div class="row">${photos.filter(p=>p.site_id===s.id).slice(0,12).map(p=>`<a href="${url(p)}" target="_blank" rel="noopener"><img src="${url(p)}" alt="${esc(p.area||'Site photo')}" style="width:96px;height:96px;object-fit:cover;border-radius:8px"></a>`).join('')||'<span class="mute">No photos yet.</span>'}</div></section>`;
const weekBox=all=>{
  const from=monday().getTime();
  const ids=people.filter(p=>p.role==='cleaner'&&(all||p.franchise_id===me.id)).map(p=>p.id);
  const rows=ids.map(id=>({id,m:visits.filter(v=>v.cleaner_id===id&&v.finished_at&&new Date(v.started_at)>=from).reduce((a,v)=>a+Math.round((new Date(v.finished_at)-new Date(v.started_at))/60000),0)}));
  const text=rows.map(r=>nameOf(r.id)+': '+hm(r.m)).join('\n');
  return `<section><h2>This week's hours (since Monday)</h2>${rows.map(r=>`<div><b>${esc(nameOf(r.id))}</b>: ${hm(r.m)}</div>`).join('')||'<p class="mute">No cleaners.</p>'}<a class="map" href="mailto:?subject=${encodeURIComponent('Weekly hours')}&body=${encodeURIComponent(text)}">Email weekly summary</a></section>`;
};
const viewSite=s=>{
  const date=iso(new Date()),vs=visits.filter(v=>v.site_id===s.id&&siteDate(v)===date),ts=tasks.filter(t=>t.site_id===s.id);
  return head(s.name,(s.address||'')+' · today')+alertBox()
   +`<section><h2>Today</h2>${vs.map(v=>`<div><b>${esc(nameOf(v.cleaner_id))}</b><div class="mute">Start ${clock(v.started_at)}, finish ${v.finished_at?clock(v.finished_at):'not yet'}</div></div>`).join('')||'<p class="mute">No cleaner has started yet.</p>'}</section>`
   +`<section><h2>Tasks today</h2>${ts.map(t=>`<div>${done.some(x=>x.task_id===t.id&&x.done_on===date)?'✓':'○'} ${esc(t.area)}: ${esc(t.title)}</div>`).join('')||'<p class="mute">No tasks.</p>'}</section>`
   +photoBox(s,false)
   +`<section><h2>Messages</h2>${field('msg','Write a message','')}${btn('send','','Send message','go')}${shortList(messages.filter(m=>m.site_id===s.id))}</section>`;
};
const ownerHome=()=>{
  const date=iso(new Date()),main=me.role==='main';
  const list=main?sites:sites.filter(s=>s.id===me.site_id||sites.length===1);
  return head(me.name,main?'Main owner':'Site owner')+alertBox()
   +`<section><h2>${main?'Today, all sites':'My site'}</h2>${list.map(s=>{const vs=visits.filter(v=>v.site_id===s.id&&siteDate(v)===date);const st=vs.some(v=>v.finished_at)?'Done ✓':vs.length?'In progress':'Not started';return btn('open',s.id,`<b>${esc(s.name)}</b><br><span class="mute">${main?esc(nameOf(s.franchise_id))+' · ':''}${st}</span>`,'site')}).join('')||'<p class="mute">No sites yet.</p>'}</section>`
   +(main?weekBox(true)+`<section><h2>Supply shortages and messages</h2>${shortList(messages)}</section>`:'')
   +btn('reload','','Refresh');
};
const _load=load;load=async function(){await _load();try{photos=await db('photos?select=*&order=id.desc')}catch(e){photos=[]}};
const _act=act;act=async function(a,id){
  if(a==='role'&&(id==='main'||id==='site')){loginRole=id;return}
  return _act(a,id);
};
const _home=home;home=function(){
  if(me.role==='main'||me.role==='site')return ownerHome();
  const h=_home();
  return me.role==='franchise'?h.replace('<section><h2>Change my password',weekBox(false)+'<section><h2>Change my password'):h;
};
const _site=sitePage;sitePage=function(){
  const s=sites.find(x=>x.id===open);
  if(me.role==='main'||me.role==='site')return viewSite(s);
  return _site()+photoBox(s,true);
};
app.addEventListener('change',e=>{
  const f=e.target.hasAttribute('data-photofile')&&e.target.files[0];if(!f)return;
  const label=val('plabel'),sid=open;
  run(async()=>{
    const blob=await shrink(f),path=sid+'/'+Date.now()+'.jpg';
    const r=await fetch(SB+'site-photos/'+path,{method:'POST',headers:{apikey:APIKEY,Authorization:'Bearer '+session.access_token,'Content-Type':'image/jpeg'},body:blob});
    if(!r.ok)throw new Error('Photo upload failed.');
    await db('photos','POST',{site_id:sid,area:label||null,path});
    await load();
  },'photo');
});
})();
