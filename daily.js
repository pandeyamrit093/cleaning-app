// Daily confirm, extra jobs, Excel email. Loads after extras.js.
(()=>{
let xj=[],dc=[];
const today=()=>iso(new Date());
const mins=(id,d)=>visits.filter(v=>v.cleaner_id===id&&v.finished_at&&siteDate(v)===d).reduce((a,v)=>a+Math.round((new Date(v.finished_at)-new Date(v.started_at))/60000),0);
const xh=(id,d)=>xj.filter(x=>x.cleaner_id===id&&x.work_date===d).reduce((a,x)=>a+Number(x.hours),0);
const sn=id=>(sites.find(s=>s.id===id)||{}).name||'Site';
const _load=load;load=async function(){await _load();const m=iso(monday());
  try{[xj,dc]=await Promise.all([db('extra_jobs?select=*&order=id.desc&work_date=gte.'+m),db('day_confirm?select=*&work_date=gte.'+m)])}catch(e){xj=[];dc=[]}};
const dayBox=()=>{const d=today(),m=mins(me.id,d),x=xh(me.id,d),c=dc.find(r=>r.cleaner_id===me.id&&r.work_date===d);
  return `<section><h2>My day, ${d}</h2><div><b>Regular: ${hm(m)}</b></div><div><b>Extra jobs: ${x} h</b></div>${xj.filter(e=>e.cleaner_id===me.id&&e.work_date===d).map(e=>`<div class="row"><span style="flex:1">${esc(sn(e.site_id))}: ${e.hours} h${e.note?' · '+esc(e.note):''}</span>${btn('xdel',e.id,'Remove')}</div>`).join('')}<div><b>Total: ${hm(m+Math.round(x*60))}</b></div>${c?`<div class="mute">Confirmed ✓ ${clock(c.confirmed_at)}</div>`:''}${btn('dayok','',c?'Confirm again':'Confirm my day','go')}${btn('mail','',"Email me this week's Excel sheet")}</section>`};
const frBox=()=>{const ids=people.filter(p=>p.franchise_id===me.id).map(p=>p.id);
  return `<section><h2>Extra jobs this week</h2>${xj.filter(e=>ids.includes(e.cleaner_id)).map(e=>`<div><b>${esc(nameOf(e.cleaner_id))}</b>, ${esc(sn(e.site_id))}: ${e.hours} h<div class="mute">${e.work_date}${e.note?' · '+esc(e.note):''}</div></div>`).join('')||'<p class="mute">None.</p>'}</section>`};
const _home=home;home=function(){const h=_home();
  if(me.role==='cleaner')return h.replace('<section><h2>Hours worked',dayBox()+'<section><h2>Hours worked');
  if(me.role==='franchise')return h.replace('<section><h2>Change my password',frBox()+'<section><h2>Change my password');
  return h};
const _site=sitePage;sitePage=function(){const h=_site();if(me.role!=='cleaner')return h;
  return h+`<section><h2>Extra job on this site</h2><div class="mute">Anything beyond your usual tasks.</div><input type="text" id="xh" inputmode="decimal" placeholder="Hours, e.g. 1.5" aria-label="Extra hours">${field('xn','What did you do?','')}${btn('xadd','','Save extra job','go')}</section>`};
const _act=act;act=async function(a,id){
  if(a==='xadd'){const h=+val('xh');if(!(h>0))throw new Error('Type the extra hours, such as 1 or 1.5.');
    await db('extra_jobs','POST',{site_id:open,hours:h,note:val('xn')||null});
    ['xh','xn'].forEach(k=>document.getElementById(k).value='');await load();note='Extra job saved ✓';return}
  if(a==='xdel'){await db('extra_jobs?id=eq.'+id,'DELETE');await load();return}
  if(a==='dayok'){const d=today();await db('day_confirm?cleaner_id=eq.'+me.id+'&work_date=eq.'+d,'DELETE');
    await db('day_confirm','POST',{total_minutes:mins(me.id,d)+Math.round(xh(me.id,d)*60)});await load();note='Day confirmed ✓';scrollTo(0,0);return}
  if(a==='mail'){await db('rpc/send_my_week','POST',{});note='Sent. Check your email in a minute.';scrollTo(0,0);return}
  return _act(a,id)};
})();
