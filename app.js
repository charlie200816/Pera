const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const K='pera_v1',pad=n=>String(n).padStart(2,'0');
const C=PeraCore,DEF=C.DEF;
let S;try{S=C.sanitize(JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S=C.sanitize({})}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
const uid=C.uid;
const nowL=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
const today=()=>nowL().slice(0,10),mk=()=>today().slice(0,7);
const peso=n=>(n<0?'−':'')+'₱'+Math.abs(n).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const foreign=n=>{const r=S.rates[S.cur];if(!r)return'—';try{return new Intl.NumberFormat('en',{style:'currency',currency:S.cur}).format(n*r)}catch(e){return(n*r).toFixed(2)+' '+S.cur}};
const msum=(a,t)=>a.filter(x=>x.type===t).reduce((s,x)=>s+x.amt,0),sum=t=>msum(S.tx,t);
const inM=m=>S.tx.filter(x=>x.ts.slice(0,7)===m);
const prevM=()=>{const d=new Date(mk()+'-01T00:00:00');d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const days=d=>Math.round((new Date(d+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const dueTxt=n=>n<0?'overdue by '+(-n)+' day'+(n==-1?'':'s'):n==0?'due today':n==1?'due tomorrow':'due in '+n+' days';
const fdt=ts=>new Date(ts).toLocaleString('en-PH',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
let type='out',editId=null,dk='owe',ps='bud',cp=S.cp||'month';
let hf={s:'new',c:'all',d:'all',from:'',to:''};
let editD=null,dm=null,dh=false;

function tap(){try{if(navigator.vibrate&&navigator.vibrate(8))return}catch(e){}
 try{const l=document.createElement('label'),n=document.createElement('input');n.type='checkbox';n.setAttribute('switch','');l.style.display='none';l.appendChild(n);document.head.appendChild(l);l.click();l.remove()}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1700)}
function dl(n,m,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()}
const PAL={
default:['Default',['#FAF9F5','#F0EEE6','#E8E6DC','#C6613F','#F5E4DC'],['#262624','#30302E','#3A3936','#41403C','#D97757','#1F1E1D','#4A3A33']],
purple:['Purple',['#FAF9FC','#EFEDF5','#E4E0EE','#7355C4','#E9E3F7'],['#1F1D26','#2A2733','#34303F','#3E3A4B','#A58BE0','#1F1D26','#3C3556']],
sage:['Sage green',['#F6F8F4','#E9EEE5','#DCE4D6','#5F7F5B','#E0EAD9'],['#1F2420','#29302A','#323A33','#3B443C','#8FB38A','#17201A','#36443A']],
blue:['Blue',['#F5F8FC','#E8EEF6','#D9E3F0','#2F6DB5','#DCE8F6'],['#1A2027','#232B35','#2C3642','#364252','#6FA8E8','#0F1822','#2B3C52']],
wine:['Wine red',['#FBF7F7','#F3E9EA','#EADADC','#8E2F45','#F2DDE1'],['#261D20','#302528','#3A2D31','#46363B','#D0718A','#240F14','#4A2B34']],
pink:['Pink',['#FDF7F9','#F8EBF0','#F0DCE4','#C9457B','#FADCE8'],['#271D22','#32252C','#3C2D35','#48363F','#EE86B0','#2A1019','#4C2E3C']],
yellow:['Yellow',['#FBFAF2','#F3F0DC','#E8E4C8','#A07600','#F6EBC2'],['#25231A','#2F2C20','#393628','#443F2F','#E6BE4A','#221C08','#463E1F']]};
function theme(){const r=document.documentElement,p=PAL[S.pal]||PAL.default;
 const dark=S.theme==='dark'||(S.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches),l=p[1],d=p[2];
 const v=dark?{bg:d[0],card:d[1],card2:d[2],line:d[3],acc:d[4],accink:d[5],soft:d[6],ink:'#FAF9F5',mut:'#A6A39A',out:'#E88B6D','in':'#7FC08F'}:{bg:l[0],card:'#fff',card2:l[1],line:l[2],acc:l[3],accink:'#fff',soft:l[4],ink:'#141413',mut:'#73726C',out:'#B5432A','in':'#3F7D4E'};
 Object.entries(v).forEach(([k,x])=>r.style.setProperty('--'+k,x));$('meta[name=theme-color]').content=v.bg;
 $$('#tseg button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
 $('#pseg2').innerHTML=Object.entries(PAL).map(([k,q])=>`<button data-p="${k}" class="${k===S.pal?'on':''}"><i style="background:${q[1][3]}"></i>${q[0]}</button>`).join('')}
const sc=()=>$('#scrim').classList.toggle('open',$$('.sheet.open').length>0);
const openS=o=>{$('#ssheet').classList.toggle('open',o);sc()};
const openD=o=>{$('#dsheet').classList.toggle('open',o);sc()};
function openSheet(o){$('#sheet').classList.toggle('open',o);if(!o)editId=null;sc()}
function openN(o){if(o){const n=notifs();$('#nlist').innerHTML=n.length?n.map(x=>`<div class="card" style="margin-top:8px;padding:14px 16px"><div class="m">${x.t}</div><div>${esc(x.txt)}</div></div>`).join(''):'<p class="sub">You are all caught up.</p>';S.seen=n.map(x=>x.id);save();bell()}$('#nsheet').classList.toggle('open',o);sc()}
function setType(t){type=t;$$('#f .seg button').forEach(b=>b.classList.toggle('on',b.dataset.type===t));$('#catWrap').hidden=t==='in';
 $('#noteLbl').textContent=t==='out'?'What is this expense for?':'Where is this income from?';$('#note').placeholder=t==='out'?'e.g. Jeepney fare to school':'e.g. Allowance, freelance edit';
 $('#go').textContent=editId?'Save changes':t==='out'?'Add expense':'Add income'}
function resetForm(){editId=null;$('#f').reset();$('#ts').value=nowL();setType('out');$('#amtCv').textContent=foreign(0)}
const opts=(l,s)=>l.map(c=>`<option ${c===s?'selected':''}>${esc(c)}</option>`).join('');
function curs(){const o=Object.keys(S.rates).filter(k=>k!=='PHP').sort().map(k=>`<option ${k===S.cur?'selected':''}>${k}</option>`).join('');$$('.curSel').forEach(s=>s.innerHTML=o)}
function spentBy(m){const b={};inM(m).filter(x=>x.type==='out').forEach(x=>b[x.cat]=(b[x.cat]||0)+x.amt);return b}

function shiftP(d,e,k){const x=new Date(d+'T00:00:00'),n=x.getDate();if(e==='week')x.setDate(n+7*k);else{x.setDate(1);if(e==='year')x.setFullYear(x.getFullYear()+k);else x.setMonth(x.getMonth()+k);x.setDate(Math.min(n,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())}
function subDue(s){const m=mk();let d=s.due,n=0;if(d.slice(0,7)<m)return s.amt;while(d.slice(0,7)===m){n++;if(s.every!=='week')break;d=shiftP(d,'week',1)}return n*s.amt}
const upc=c=>S.subs.filter(s=>s.cat===c).reduce((t,s)=>t+subDue(s),0);
function bud(c,sp){const l=S.budgets[c];if(!l)return'';const u=upc(c),p=sp/l*100,q=Math.min(Math.max(0,100-p),u/l*100);return`<div class="prog ${p>=100?'o':p>=85?'w':''}"><i style="width:${Math.min(100,p)}%"></i><b style="width:${q}%"></b></div>`}
function upl(c){const u=upc(c),l=S.budgets[c];return u&&l?`<div class="m" style="margin-top:8px">${peso(u)} in subscriptions still due this month${(spentBy(mk())[c]||0)+u>l?', which would put you over this budget':''}</div>`:''}
const LB={day:['Today','yesterday'],week:['This week','last week'],month:['This month','last month'],year:['This year','last year']};
function rng(p,o){const d=new Date(today()+'T00:00:00');let a,b;
 if(p==='day'){d.setDate(d.getDate()-o);a=new Date(d);b=new Date(d)}
 else if(p==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7)-7*o);a=new Date(d);b=new Date(d);b.setDate(b.getDate()+6)}
 else if(p==='month'){a=new Date(d.getFullYear(),d.getMonth()-o,1);b=new Date(d.getFullYear(),d.getMonth()-o+1,0)}
 else{a=new Date(d.getFullYear()-o,0,1);b=new Date(d.getFullYear()-o,11,31)}
 const f=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());return[f(a),f(b)]}
const inR=r=>S.tx.filter(x=>{const k=x.ts.slice(0,10);return k>=r[0]&&k<=r[1]});
const catSum=a=>{const b={};a.filter(x=>x.type==='out').forEach(x=>b[x.cat]=(b[x.cat]||0)+x.amt);return b};
function home(){
 const h=new Date().getHours();$('#hi').textContent=(h<12?'Good morning':h<18?'Good afternoon':'Good evening')+(S.name?', '+S.name:'');
 $('#date').textContent=new Date().toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'});
 const bal=sum('in')-sum('out'),m=inM(mk());const hd=S.hide;$('#bal').textContent=hd?'₱***':peso(bal);$('#balCv').textContent=hd?'***':foreign(bal);
 $('#mo').textContent=hd?'Tap the balance to show':peso(msum(m,'in'))+' in, '+peso(msum(m,'out'))+' out this month';
 const d=S.subs.filter(s=>days(s.due)<=s.lead).sort((a,b)=>a.due>b.due?1:-1);
 $('#due').innerHTML=d.length?'<div class="warn"><b>Subscriptions to pay</b>'+d.map(s=>`<div class="m" style="color:inherit">${esc(s.name)}: ${peso(s.amt)}, ${dueTxt(days(s.due))}</div>`).join('')+'</div>':'';
 const ds=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());ds.push({k,l:['S','M','T','W','Th','F','S'][d.getDay()],v:S.tx.filter(x=>x.type==='out'&&x.ts.slice(0,10)===k).reduce((s,x)=>s+x.amt,0),t:i==0})}
 const mx=Math.max(1,...ds.map(x=>x.v));
 $('#chart').innerHTML=ds.map(x=>`<div class="${x.t?'t':''}"><span>${x.v?Math.round(x.v).toLocaleString():''}</span><i style="height:${Math.max(3,x.v/mx*82)}%"></i><span>${x.l}</span></div>`).join('');
 const R0=inR(rng(cp,0)),R1=inR(rng(cp,1)),so=msum(R0,'out'),po=msum(R1,'out'),si=msum(R0,'in'),pi=msum(R1,'in');$('#cmpH').textContent=LB[cp][0]+' vs '+LB[cp][1];$$('#cseg button').forEach(b=>b.classList.toggle('on',b.dataset.cp===cp));
 const dl_=(a,b,bad)=>{if(!b)return`<span class="m">no data for ${LB[cp][1]}</span>`;const p=Math.round((a-b)/b*100);return`<span class="${(p>0)===bad?'up':'dn'}">${p>0?'▲':p<0?'▼':''} ${Math.abs(p)}%</span>`};
 const c1=spentBy(mk()),k0=catSum(R0),k1=catSum(R1),cs=[...new Set([...Object.keys(k0),...Object.keys(k1)])].sort((a,b)=>(k0[b]||0)-(k0[a]||0)).slice(0,5);
 $('#cmp').innerHTML=`<div class="grid"><div class="card"><div class="m">Spent</div><b>${peso(so)}</b><div>${dl_(so,po,true)}</div></div><div class="card"><div class="m">Income</div><b>${peso(si)}</b><div>${dl_(si,pi,false)}</div></div></div>`+
 (cs.length?`<div class="card">${cs.map(c=>`<div class="row sp" style="padding:6px 0"><span>${esc(c)}</span><span class="a">${peso(k0[c]||0)} <small>${LB[cp][1]} ${peso(k1[c]||0)}</small></span></div>`).join('')}</div>`:'');
 const bs=Object.keys(S.budgets).filter(c=>S.budgets[c]);
 $('#hbud').innerHTML=bs.length?bs.map(c=>`<div class="card" style="margin-top:8px;padding:14px 18px"><div class="row sp"><span>${esc(c)}</span><span class="m">${peso(c1[c]||0)} of ${peso(S.budgets[c])}</span></div>${bud(c,c1[c]||0)}${upl(c)}</div>`).join(''):'<div class="card"><span class="m">No budgets yet. Set one in Plan.</span></div>';
 $('#cat').innerHTML=opts(S.cats,$('#cat').value);$('#amtCv').textContent=foreign(parseFloat($('#amt').value)||0)}

function hfList(){
 if(hf.c!=='all'&&!S.cats.includes(hf.c))hf.c='all';
 $('#hc').innerHTML='<option value="all">All categories</option>'+S.cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
 $('#hs').value=hf.s;$('#hc').value=hf.c;$('#hd').value=hf.d;$('#hfrom').value=hf.from;$('#hto').value=hf.to;$('#hr').hidden=hf.d!=='custom';
 let a=[...S.tx];
 const r=hf.d==='custom'?[hf.from||'0000-00-00',hf.to||'9999-12-31']:hf.d==='all'?null:rng(hf.d,0);
 if(r)a=a.filter(x=>{const k=x.ts.slice(0,10);return k>=r[0]&&k<=r[1]});
 if(hf.c!=='all')a=a.filter(x=>x.type==='out'&&x.cat===hf.c);
 const only={exp:'out',cheap:'out',inc:'in',inclow:'in'}[hf.s];if(only)a=a.filter(x=>x.type===only);
 a.sort({new:(x,y)=>x.ts<y.ts?1:-1,old:(x,y)=>x.ts>y.ts?1:-1,exp:(x,y)=>y.amt-x.amt,cheap:(x,y)=>x.amt-y.amt,inc:(x,y)=>y.amt-x.amt,inclow:(x,y)=>x.amt-y.amt}[hf.s]);
 const o=msum(a,'out'),i=msum(a,'in');
 $('#hsum').textContent=a.length+(a.length==1?' entry':' entries')+(a.length?': '+(o?'−'+peso(o).replace('−',''):'')+(o&&i?', ':'')+(i?'+'+peso(i):''):'');
 $('#hclr').hidden=hf.s==='new'&&hf.c==='all'&&hf.d==='all';
 return a.slice(0,300)}
function hist(){const h=hfList();
 $('#hist').innerHTML=h.length?h.map(t=>`<li class="tx"><div class="ico">${esc((t.type==='out'?t.cat:'+')[0]||'?')}</div><div class="fx"><div class="n">${esc(t.note)}</div><div class="m">${t.type==='out'?esc(t.cat):'Income'}, ${fdt(t.ts)}</div><div class="act" style="margin-top:6px"><button class="sm" data-edit="${t.id}">Edit</button><button class="sm dng" data-del="${t.id}">Delete</button></div></div><div class="a ${t.type}">${t.type==='out'?'−':'+'}${peso(t.amt)}<small>≈ ${foreign(t.amt)}</small></div></li>`).join(''):'<p class="sub" style="padding:14px 0 0">'+(S.tx.length?'No entries match these filters.':'Nothing yet. Tap + to add your first entry.')+'</p>'}
function edit(id){const t=S.tx.find(x=>x.id===id);if(!t)return;editId=id;setType(t.type);$('#amt').value=t.amt;$('#note').value=t.note;$('#ts').value=t.ts;if(t.cat)$('#cat').value=t.cat;$('#go').textContent='Save changes';$('#amtCv').textContent=foreign(t.amt);openSheet(true)}

let cal=new Date(),calSel=null;cal.setDate(1);
function occ(s,y,m){const dy=+s.due.slice(0,4),dm=+s.due.slice(5,7)-1,dd=+s.due.slice(8),dim=new Date(y,m+1,0).getDate();
 if(s.every==='month')return y*12+m>=dy*12+dm-1?[Math.min(dd,dim)]:[];
 if(s.every==='year')return m===dm&&y>=dy-1?[Math.min(dd,dim)]:[];
 const o=[],f=y+'-'+pad(m+1)+'-01',l=y+'-'+pad(m+1)+'-31';let d=shiftP(s.due,'week',-1),g=0;while(d<=l&&g++<400){if(d>=f)o.push(+d.slice(8));d=shiftP(d,'week',1)}return o}
function subsExtra(){
 const f={week:52/12,month:1,year:1/12},mt=S.subs.reduce((t,s)=>t+s.amt*f[s.every],0),due=S.subs.reduce((t,s)=>t+subDue(s),0);
 $('#subTot').innerHTML=`<div class="m">Still due this month</div><div class="big" style="font-size:30px">${peso(due)}</div><div class="row sp wrap" style="margin-top:12px;gap:10px"><div><div class="m">Monthly total</div><b>${peso(mt)}</b></div><div><div class="m">Subscriptions</div><b>${S.subs.length}</b></div><div><div class="m">Yearly total</div><b>${peso(mt*12)}</b></div></div>`;
 const y=cal.getFullYear(),m=cal.getMonth(),dim=new Date(y,m+1,0).getDate(),st=new Date(y,m,1).getDay(),ev={};
 S.subs.forEach(s=>occ(s,y,m).forEach(d=>(ev[d]=ev[d]||[]).push(s)));
 const t=today(),isT=d=>t===y+'-'+pad(m+1)+'-'+pad(d);
 let g=['S','M','T','W','Th','F','S'].map(x=>`<div class="wd">${x}</div>`).join('')+'<span></span>'.repeat(st);
 for(let d=1;d<=dim;d++)g+=`<button class="cd ${isT(d)?'t':''} ${ev[d]?'e':''} ${calSel===d?'s':''}" data-cd="${d}">${d}${ev[d]?'<i></i>':''}</button>`;
 const sel=calSel&&ev[calSel]?ev[calSel].map(s=>`<div class="row sp" style="padding:6px 0"><span>${esc(s.name)}</span><b>${peso(s.amt)}</b></div>`).join(''):'<div class="m">'+(calSel?'Nothing due on this day.':'Tap a highlighted date to see what is due.')+'</div>';
 $('#subCal').innerHTML=`<div class="row sp"><b>${cal.toLocaleDateString('en',{month:'long',year:'numeric'})}</b><div class="row"><button class="sm" data-cm="-1" aria-label="Previous month">‹</button><button class="sm" data-cm="1" aria-label="Next month">›</button></div></div><div class="cal">${g}</div><div style="margin-top:12px">${sel}</div>`}
function setDk(k){dk=k;$$('[data-dk]').forEach(b=>b.classList.toggle('on',b.dataset.dk===k))}
function openDebt(id){const x=id&&S.debts.find(y=>y.id===id);editD=x?x.id:null;$('#dTitle').textContent=x?'Edit debt':'New debt';setDk(x?x.kind:'owe');$('#dw').value=x?x.who:'';$('#da').value=x?x.amt:'';$('#dn').value=x?x.note||'':'';$('#dd').value=x?x.due||'':'';openD(true)}
function plan(){subsExtra();
 $$('#pseg button').forEach(b=>b.classList.toggle('on',b.dataset.ps===ps));['bud','debt','subs'].forEach(k=>$('#p-'+k).hidden=k!==ps);
 const sp=spentBy(mk());
 if(!$('#budList').contains(document.activeElement))$('#budList').innerHTML=S.cats.map(c=>`<div class="card" style="margin-top:8px;padding:14px 18px"><div class="row sp"><span>${esc(c)}</span><span class="m">${peso(sp[c]||0)} spent</span></div><input data-b="${esc(c)}" type="text" inputmode="decimal" placeholder="Set monthly limit" value="${S.budgets[c]?'₱'+S.budgets[c].toLocaleString('en-PH'):''}" style="margin-top:10px">${bud(c,sp[c]||0)}${upl(c)}</div>`).join('');
 const os=S.debts.filter(x=>x.kind==='owe'&&!x.done).reduce((s,x)=>s+x.amt,0),od=S.debts.filter(x=>x.kind==='owed'&&!x.done).reduce((s,x)=>s+x.amt,0);
 $('#dOwe').textContent=peso(os);$('#dOwed').textContent=peso(od);
 const dr=x=>{const o=x.kind==='owe';
 return`<div class="card" style="margin-top:8px;padding:14px 18px;position:relative"><div class="row sp"><div style="min-width:0"><b>${esc(x.who)}</b><div class="m">${x.done?(o?'You paid':'Paid to you')+', '+(x.paidAt?fdt(x.paidAt):'settled'):(o?'You owe':'Owes you')+(x.note?', '+esc(x.note):'')+(x.due?', '+dueTxt(days(x.due)):'')}</div></div>
 <div class="row" style="gap:2px"><b class="${o?'out':'in'}">${peso(x.amt)}</b><button data-dm="${x.id}" aria-label="More options" style="background:none;padding:6px 8px"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div></div>
 ${x.done?'':`<div class="act"><button class="sm" data-settle="${x.id}">Mark as paid</button></div>`}
 ${dm===x.id?`<div class="dmenu">${x.done?`<button data-dundo="${x.id}">Mark as unpaid</button>`:`<button data-dedit="${x.id}">Edit</button>`}<button class="dng" data-ddel="${x.id}">Delete</button></div>`:''}</div>`};
 const act=S.debts.filter(x=>!x.done).sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1),don=S.debts.filter(x=>x.done).sort((a,b)=>(a.paidAt||'')<(b.paidAt||'')?1:-1);
 $('#debtList').innerHTML=act.length?act.map(dr).join(''):'<p class="sub" style="margin-top:14px">No active debts. Tap + to add one.</p>';
 $('#debtHist').innerHTML=don.length?`<button data-dh style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding:14px 18px;text-align:left"><span>Settled debts (${don.length})</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .3s var(--ease);${dh?'transform:rotate(180deg)':''}"><path d="M6 9l6 6 6-6"/></svg></button>${dh?don.map(dr).join(''):''}`:'';
 $('#sc').innerHTML=opts(S.cats,'Subscriptions');
 $('#subList').innerHTML=[...S.subs].sort((a,b)=>a.due>b.due?1:-1).map(s=>{const n=days(s.due);return`<div class="card" style="margin-top:8px;padding:14px 18px"><div class="row sp"><div><b>${esc(s.name)}</b><div class="m">${esc(s.cat)}, every ${s.every}</div></div><div class="a">${peso(s.amt)}<small>≈ ${foreign(s.amt)}</small></div></div><div class="${n<=s.lead?'warn':'m'}" style="margin-top:8px;${n<=s.lead?'padding:8px 12px':''}">Next payment ${s.due}, ${dueTxt(n)}</div><div class="act"><button class="sm" data-pay="${s.id}">Mark paid</button><button class="sm" data-ics="${s.id}">Calendar</button><button class="sm dng" data-sdel="${s.id}">Delete</button></div></div>`}).join('')}
function addPeriod(d,e){const x=new Date(d+'T00:00:00');if(e==='week')x.setDate(x.getDate()+7);else if(e==='year')x.setFullYear(x.getFullYear()+1);else x.setMonth(x.getMonth()+1);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())}
function pay(id){const s=S.subs.find(x=>x.id===id);if(!s)return;S.tx.push({id:uid(),type:'out',amt:s.amt,note:s.name+' subscription',ts:nowL(),cat:s.cat});s.due=addPeriod(s.due,s.every);save();render();toast('Logged as an expense')}
function ics(id){const s=S.subs.find(x=>x.id===id);if(!s)return;const r={week:'WEEKLY',month:'MONTHLY',year:'YEARLY'}[s.every];
 dl(s.name.replace(/\W+/g,'_')+'.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pera//EN','BEGIN:VEVENT','UID:'+s.id+'@pera','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;VALUE=DATE:'+s.due.replace(/-/g,''),'SUMMARY:Pay '+s.name+' ('+peso(s.amt)+')','RRULE:FREQ='+r,'BEGIN:VALARM','TRIGGER:-P'+s.lead+'D','ACTION:DISPLAY','DESCRIPTION:Pay '+s.name,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'))}

function aiText(){const m=inM(mk()),i=msum(m,'in'),o=msum(m,'out'),c=Object.entries(spentBy(mk())).sort((a,b)=>b[1]-a[1]);
 const bl=Object.keys(S.budgets).filter(k=>S.budgets[k]).map(k=>'- '+k+': limit '+peso(S.budgets[k])+', spent '+peso(spentBy(mk())[k]||0));
 return`I'm a student in the Philippines tracking my money. Here is my ${new Date().toLocaleString('en',{month:'long',year:'numeric'})} summary (amounts in Philippine pesos).\nIncome: ${peso(i)}\nSpent: ${peso(o)}\nLeft: ${peso(i-o)}\n\nSpending by category:\n${c.map(x=>'- '+x[0]+': '+peso(x[1])).join('\n')}\n\nBudgets:\n${bl.join('\n')||'- none set'}\n\nExpenses (date, what for, category, amount):\n${m.filter(x=>x.type==='out').sort((a,b)=>b.amt-a.amt).slice(0,60).map(x=>'- '+x.ts.replace('T',' ')+', '+x.note+', '+x.cat+', '+peso(x.amt)).join('\n')}\n\nPlease tell me: 1) what I should stop or reduce spending on, 2) what is worth spending on, 3) a realistic budget for next month with amounts per category, 4) three habits to build. Be specific and practical.`}
async function copyAI(){const t=aiText();try{await navigator.clipboard.writeText(t);toast('Copied. Paste it into your AI app.')}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0;-webkit-user-select:text;user-select:text';document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Copied. Paste it into your AI app.')}catch(x){toast('Copy failed')}a.remove()}}

function more(){$$('[data-tg]').forEach(b=>b.classList.toggle('on',(S[b.dataset.tg]?'1':'0')===b.dataset.tv));{const v=Math.round((S.vol==null?.6:S.vol)*100);$('#vol').value=v;$('#vol').style.setProperty('--v',v+'%');$('#volV').textContent=v+'%'}if(document.activeElement!==$('#nm'))$('#nm').value=S.name||'';$('#catList').innerHTML=S.cats.map(c=>`<span>${esc(c)}<button data-cdel="${esc(c)}" aria-label="Delete ${esc(c)}">×</button></span>`).join('');
 $('#rs').textContent=S.ratesAt?'Rates updated '+new Date(S.ratesAt).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})+'.':'Using built-in approximate rates. Tap Update rates when online for live ones and more currencies.'}
async function upd(){$('#rs').textContent='Updating...';try{const r=await fetch('https://open.er-api.com/v6/latest/PHP'),j=await r.json();const rt=C.cleanRates(j);if(!rt)throw 0;S.rates=rt;S.ratesAt=new Date().toISOString();save();render()}catch(e){$('#rs').textContent='Could not update. Check your connection and try again.'}}

let AC;const ac=()=>{try{return AC=AC||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}};
function note(f,t,d,v){const c=AC,o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t,p=v*S.vol;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(p,s+.012);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(c.destination);o.start(s);o.stop(s+d+.03)}
const SFX={tab:[[880,0,.07,.05]],add:[[523,0,.12,.12],[784,.08,.2,.12]],income:[[523,0,.12,.12],[659,.08,.12,.12],[988,.16,.24,.12]],out:[[659,0,.12,.1],[494,.09,.22,.1]],open:[[392,0,.2,.08],[523,.12,.2,.08],[659,.24,.32,.08]],notif:[[988,0,.14,.14],[1319,.14,.3,.14]]};
function sfx(k){if(!S.sound||!(S.vol>0))return;const c=ac();if(!c)return;try{if(c.state!=='running')c.resume();SFX[k].forEach(n=>note(...n))}catch(e){}}
function notifs(){const o=[];
 S.subs.forEach(s=>{const n=days(s.due);if(n<=s.lead)o.push({id:'s'+s.id+s.due,t:'Subscription',txt:s.name+', '+peso(s.amt)+', '+dueTxt(n)})});
 S.debts.filter(x=>!x.done&&x.due&&days(x.due)<=3).forEach(x=>o.push({id:'d'+x.id+x.due,t:'Debt',txt:(x.kind==='owe'?'Pay '+x.who+' '+peso(x.amt):x.who+' owes you '+peso(x.amt))+', '+dueTxt(days(x.due))}));
 const sp=spentBy(mk());Object.keys(S.budgets).forEach(c=>{const l=S.budgets[c];if(!l)return;const p=(sp[c]||0)/l;if(p>=.85)o.push({id:'b'+c+mk()+(p>=1?'o':'w'),t:'Budget',txt:p>=1?c+' is over budget ('+peso(sp[c])+' of '+peso(l)+')':c+' is at '+Math.round(p*100)+'% of its budget'})});return o}
function bell(){const seen=S.seen||[];$('#bell').classList.toggle('dot',notifs().some(x=>!seen.includes(x.id)))}
function banner(n){$('#nbT').textContent=n.length+(n.length>1?' reminders':' reminder');$('#nbS').textContent=n[0].txt;$('#nb').classList.add('show');clearTimeout(banner.t);banner.t=setTimeout(()=>$('#nb').classList.remove('show'),6000)}
function startup(){const n=notifs(),b=S.alerts&&n.length;if(b)banner(n);let done=0;
 const play=()=>{if(done++)return;sfx('open');if(b)setTimeout(()=>sfx('notif'),650)};
 const wait=()=>document.addEventListener('pointerdown',play,{once:true});
 const c=ac();if(!c)return;if(c.state==='running')play();else{try{c.resume().then(()=>c.state==='running'?play():wait()).catch(wait)}catch(e){wait()}}}
function render(){theme();curs();home();hist();plan();more();bell()}
function show(v){openSheet(false);openN(false);openS(false);openD(false);dm=null;sfx('tab');$$('.view').forEach(x=>x.hidden=x.id!=='v-'+v);$$('nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));render();scrollTo(0,0)}

document.addEventListener('click',e=>{if(dm&&!e.target.closest('[data-dm],.dmenu')){dm=null;plan()}const b=e.target.closest('button');if(!b)return;tap();const d=b.dataset;
 if(d.v)show(d.v);else if(b.id==='addB'){resetForm();openSheet(true)}
 else if(d.type)setType(d.type);else if(d.cp){cp=d.cp;S.cp=cp;save();home()}else if(d.cm){cal.setMonth(cal.getMonth()+parseInt(d.cm));calSel=null;subsExtra()}else if(d.cd){calSel=parseInt(d.cd);subsExtra()}else if(b.id==='hclr'){hf={s:'new',c:'all',d:'all',from:'',to:''};hist()}else if(b.id==='debtAdd')openDebt();else if(d.dm){dm=dm===d.dm?null:d.dm;plan()}else if(d.dedit){dm=null;openDebt(d.dedit)}else if(d.dundo){const x=S.debts.find(y=>y.id===d.dundo);if(x){x.done=false;delete x.paidAt}dm=null;save();render()}else if(d.dh!==undefined){dh=!dh;plan()}else if(b.id==='subAdd'){if(!$('#sd').value)$('#sd').value=today();openS(true)}else if(d.tg){S[d.tg]=d.tv==='1';save();render();if(d.tg==='sound'&&S.sound)sfx('add')}else if(b.id==='bell'){openSheet(false);openN(true)}else if(b.id==='nb'){b.classList.remove('show');openSheet(false);openN(true)}else if(d.edit)edit(d.edit);
 else if(d.del){if(confirm('Delete this entry?')){S.tx=S.tx.filter(x=>x.id!==d.del);save();render()}}
 else if(d.sdel){if(confirm('Delete this subscription?')){S.subs=S.subs.filter(x=>x.id!==d.sdel);save();render()}}
 else if(d.ddel){dm=null;if(confirm('Delete this debt?'))S.debts=S.debts.filter(x=>x.id!==d.ddel);save();render()}
 else if(d.settle){const x=S.debts.find(y=>y.id===d.settle);if(x){x.done=true;x.paidAt=nowL();dm=null;save();render()}}
 else if(d.ps){ps=d.ps;plan()}
 else if(d.dk)setDk(d.dk)
 else if(d.t){S.theme=d.t;save();render()}else if(d.p){S.pal=d.p;save();render()}
 else if(d.pay)pay(d.pay);else if(d.ics)ics(d.ics);
 else if(d.cdel){S.cats=S.cats.filter(c=>c!==d.cdel);save();render()}
 else if(b.id==='copy')copyAI();else if(b.id==='upd')upd();
 else if(b.id==='exp')dl('pera-backup-'+today()+'.json','application/json',JSON.stringify(S));
 else if(b.id==='impB')$('#imp').click()});
$('#scrim').onclick=()=>{openSheet(false);openN(false);openS(false);openD(false)};
document.addEventListener('change',e=>{const t=e.target;
 if(t.classList.contains('curSel')){S.cur=t.value;save();render()}
 else if(t.dataset.b!==undefined){const v=parseFloat(t.value.replace(/[^0-9.]/g,''));if(v>0)S.budgets[t.dataset.b]=v;else delete S.budgets[t.dataset.b];save();render()}
 else if(t.id==='hs'||t.id==='hc'||t.id==='hd'||t.id==='hfrom'||t.id==='hto'){hf.s=$('#hs').value;hf.c=$('#hc').value;hf.d=$('#hd').value;hf.from=$('#hfrom').value;hf.to=$('#hto').value;hist()}else if(t.id==='nm'){S.name=t.value.trim();save();render()}else if(t.id==='vol'){S.vol=t.value/100;save();sfx('add')}else if(t.id==='imp'){const f=t.files[0];if(!f)return;f.text().then(x=>{try{const j=JSON.parse(x);if(!Array.isArray(j.tx))throw 0;S=C.sanitize(j);save();render();toast('Backup imported')}catch(err){toast('That file is not a Pera backup')}})}});
$('#amt').addEventListener('input',()=>$('#amtCv').textContent=foreign(parseFloat($('#amt').value)||0));
$('#f').onsubmit=e=>{e.preventDefault();const amt=parseFloat($('#amt').value),note=$('#note').value.trim(),ts=$('#ts').value;
 if(!note){$('#err').textContent='Say what this '+(type==='out'?'expense':'income')+' is for.';return}
 if(!(amt>0)||!ts){$('#err').textContent='Enter an amount above 0 and a date.';return}
 $('#err').textContent='';if(editId)S.tx=S.tx.filter(x=>x.id!==editId);
 S.tx.push({id:editId||uid(),type,amt,note,ts,cat:type==='out'?$('#cat').value:''});save();const inc=type==='in';openSheet(false);resetForm();render();toast('Saved');sfx(inc?'income':'out')};
$('#sf').onsubmit=e=>{e.preventDefault();S.subs.push({id:uid(),name:$('#sn').value.trim(),amt:parseFloat($('#sa').value),cat:$('#sc').value,due:$('#sd').value,every:$('#se').value,lead:parseInt($('#sl').value)||0});save();$('#sf').reset();$('#sl').value=3;openS(false);render();toast('Subscription saved');sfx('add')};
$('#df').onsubmit=e=>{e.preventDefault();const o={kind:dk,who:$('#dw').value.trim(),amt:parseFloat($('#da').value),note:$('#dn').value.trim(),due:$('#dd').value};
 if(editD){const x=S.debts.find(y=>y.id===editD);if(x)Object.assign(x,o)}else S.debts.push(Object.assign({id:uid(),done:false},o));
 save();$('#df').reset();editD=null;setDk('owe');openD(false);render();toast('Saved');sfx('add')};
$('#cf').onsubmit=e=>{e.preventDefault();const n=$('#cn').value.trim();if(n&&!S.cats.some(c=>c.toLowerCase()===n.toLowerCase())){S.cats.push(n);save()}$('#cn').value='';render()};
matchMedia('(prefers-color-scheme:dark)').addEventListener&&matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);

$('#bal').addEventListener('click',()=>{S.hide=!S.hide;save();tap();home()});
$('#bal').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#bal').click()}});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('input',e=>{if(e.target.id==='vol'){S.vol=e.target.value/100;e.target.style.setProperty('--v',e.target.value+'%');$('#volV').textContent=e.target.value+'%'}});
document.addEventListener('focusin',e=>{const t=e.target;if(t.dataset&&t.dataset.b!==undefined)t.value=S.budgets[t.dataset.b]||''});
document.addEventListener('focusout',e=>{const t=e.target;if(t.dataset&&t.dataset.b!==undefined){const v=S.budgets[t.dataset.b];t.value=v?'₱'+v.toLocaleString('en-PH'):'';setTimeout(plan,60)}});
const inField=e=>{const el=e.target.nodeType===1?e.target:e.target.parentElement;return el&&el.closest('input,textarea')};
document.addEventListener('selectstart',e=>{if(!inField(e))e.preventDefault()});
document.addEventListener('contextmenu',e=>{if(!inField(e))e.preventDefault()});
document.addEventListener('dragstart',e=>e.preventDefault());
resetForm();render();
setTimeout(startup,500);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if(navigator.onLine&&(!S.ratesAt||Date.now()-new Date(S.ratesAt)>864e5))upd();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
