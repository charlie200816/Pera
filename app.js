'use strict';
// Refuse to run inside another site's frame (clickjacking); a static host cannot send frame-ancestors.
if(window.top!==window.self){document.documentElement.replaceChildren();throw new Error('framed')}
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=PeraCore,K='pera_v1',pad=n=>String(n).padStart(2,'0'),uid=C.uid,nowL=C.nowL,r2=C.r2,msum=C.msum;
let S;try{S=C.sanitize(JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S=C.sanitize({})}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){toast('Could not save, phone storage is full')}};
const today=()=>nowL().slice(0,10),mk=()=>today().slice(0,7);
const peso=n=>(n<0?'−':'')+'₱'+Math.abs(n).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const foreign=n=>{const r=S.rates[S.cur];if(!r)return'—';try{return new Intl.NumberFormat('en',{style:'currency',currency:S.cur}).format(n*r)}catch(e){return(n*r).toFixed(2)+' '+S.cur}};
const inM=m=>S.tx.filter(x=>x.ts.slice(0,7)===m);
const days=d=>Math.round((new Date(d+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const dueTxt=n=>n<0?'overdue by '+(-n)+' day'+(n==-1?'':'s'):n==0?'due today':n==1?'due tomorrow':'due in '+n+' days';
const fdt=ts=>new Date(ts).toLocaleString('en-PH',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const ymd=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());
const ord=n=>n+(n%10==1&&n!=11?'st':n%10==2&&n!=12?'nd':n%10==3&&n!=13?'rd':'th');
const acctOf=id=>S.accts.find(a=>a.id===id),aName=id=>(acctOf(id)||{name:'Unknown'}).name;
const KIND={cash:'Cash',wallet:'E-wallet',bank:'Bank',credit:'Credit card'};
const SV={
 cash:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
 wallet:'<svg viewBox="0 0 24 24"><path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H6a2 2 0 0 0 0 4h13a1 1 0 0 1 1 1v3h-4a2 2 0 0 0 0 4h4v2a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V6"/></svg>',
 bank:'<svg viewBox="0 0 24 24"><path d="M3 21h18M5 18v-7M10 18v-7M14 18v-7M19 18v-7M3 9l9-5 9 5z"/></svg>',
 xfer:'<svg viewBox="0 0 24 24"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>',
 dots:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
 down:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'};
let type='out',editId=null,dk='owe',ps='acct',cp=S.cp,editD=null,payD=null,editA=null,dm=null,dh=false;
const openPays=new Set();
let hf={s:'new',c:'all',a:'all',d:'all',from:'',to:''};

function tap(){try{if(navigator.vibrate&&navigator.vibrate(8))return}catch(e){}
 try{const l=document.createElement('label'),n=document.createElement('input');n.type='checkbox';n.setAttribute('switch','');l.style.display='none';l.appendChild(n);document.head.appendChild(l);l.click();l.remove()}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)}
function dl(n,m,t){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:m}));a.href=u;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}

// [name, light accent (white text >= 4.5:1), dark-mode accent (dark text)]
const PAL={default:['Coral','#b5532f','#d97757'],purple:['Purple','#6a4cc0','#a58be0'],sage:['Sage','#4f6f4b','#8fb38a'],blue:['Blue','#2b63a6','#6fa8e8'],wine:['Wine','#8e2f45','#d0718a'],pink:['Pink','#b23a6c','#ee86b0'],yellow:['Amber','#8a6500','#e6be4a']};
function theme(){const r=document.documentElement.style,p=PAL[S.pal]||PAL.default,dark=S.theme==='dark'||(S.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
 const v=dark?{bg:'#161513',card:'#1c1a18',raise:'#262421',ink:'#efe9de',sec:'#aaa398',mut:'#8a847a',line:'rgba(239,233,222,.08)',line2:'rgba(239,233,222,.16)',acc:p[2],accink:'#1a1410',out:'#e5484d',in:'#4cc38a',warn:'#e6be4a'}
  :{bg:'#f7f4ee',card:'#fdfbf7',raise:'#efe9df',ink:'#1f1b16',sec:'#5e554a',mut:'#6f675c',line:'rgba(31,27,22,.08)',line2:'rgba(31,27,22,.16)',acc:p[1],accink:'#fff',out:'#b4321f',in:'#2f7a46',warn:'#9a6a00'};
 Object.entries(v).forEach(([k,x])=>r.setProperty('--'+k,x));r.setProperty('--cardacc',p[1]);r.setProperty('color-scheme',dark?'dark':'light');$('meta[name=theme-color]').content=v.bg;
 $$('#tseg button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
 $('#pseg2').innerHTML=Object.entries(PAL).map(([k,q])=>`<button data-p="${k}" class="${k===S.pal?'on':''}"><i style="background:${q[1]}"></i>${q[0]}</button>`).join('')}

const SHEETS=['#sheet','#nsheet','#ssheet','#dsheet','#psheet','#asheet'];
const sc=()=>$('#scrim').classList.toggle('open',$$('.sheet.open').length>0);
function openX(sel,o){$(sel).classList.toggle('open',o);if(o)setTimeout(()=>{const f=$(sel+' input:not([type=hidden]):not([hidden]),'+sel+' select');if(f&&matchMedia('(pointer:fine)').matches)f.focus()},50);sc()}
function closeAll(){SHEETS.forEach(s=>$(s).classList.remove('open'));editId=null;sc()}

function acctOpts(sel,none,all){const v=$(sel).value;$(sel).innerHTML=(all?'<option value="all">All accounts</option>':'')+(none?'<option value="">Not tracked</option>':'')+S.accts.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('');if([...$(sel).options].some(o=>o.value===v))$(sel).value=v}
const opts=(l,s)=>l.map(c=>`<option ${c===s?'selected':''}>${esc(c)}</option>`).join('');
function curs(){const o=Object.keys(S.rates).filter(k=>k!=='PHP').sort().map(k=>`<option ${k===S.cur?'selected':''}>${esc(k)}</option>`).join('');$$('.curSel').forEach(s=>s.innerHTML=o)}
function spentBy(m){const b={};inM(m).filter(x=>x.type==='out').forEach(x=>b[x.cat]=(b[x.cat]||0)+x.amt);return b}

/* entry sheet */
function setType(t){type=t;$$('#f .seg button').forEach(b=>b.classList.toggle('on',b.dataset.type===t));
 $('#catWrap').hidden=t!=='out';$('#toWrap').hidden=t!=='xfer';$('#scanB').hidden=t!=='out';
 $('#acctLbl').textContent={out:'Paid with',in:'Received in',xfer:'From'}[t];
 $('#noteLbl').textContent={out:'What was it for',in:'Where it came from',xfer:'Note'}[t];
 $('#note').placeholder={out:'Jeepney fare to school',in:'Allowance',xfer:'Optional, like Paid Visa bill'}[t];
 $('#fT').textContent=editId?'Edit entry':'New entry';$('#del').hidden=!editId;
 $('#go').textContent=editId?'Save changes':{out:'Add expense',in:'Add income',xfer:'Add transfer'}[t];$('#err').textContent=''}
function resetForm(){editId=null;$('#f').reset();$('#scanS').hidden=true;acctOpts('#acct');acctOpts('#to');$('#acct').value=S.accts[0].id;$('#to').value=(S.accts[1]||S.accts[0]).id;$('#ts').value=nowL();setType('out');amtCv()}
const amtCv=()=>$('#amtCv').textContent='≈ '+foreign(parseFloat($('#amt').value)||0);
function edit(id){const t=S.tx.find(x=>x.id===id);if(!t)return;resetForm();editId=id;setType(t.type);$('#amt').value=t.amt;$('#note').value=t.note;$('#ts').value=t.ts;$('#acct').value=t.acct;if(t.to)$('#to').value=t.to;if(t.cat){if(!S.cats.includes(t.cat))$('#cat').insertAdjacentHTML('beforeend',`<option>${esc(t.cat)}</option>`);$('#cat').value=t.cat}amtCv();openX('#sheet',true)}
function payCard(id){const a=acctOf(id);if(!a)return;resetForm();setType('xfer');$('#to').value=id;const from=S.accts.find(x=>x.kind!=='credit');if(from)$('#acct').value=from.id;const b=C.acctBal(S,id);if(b>0)$('#amt').value=b;$('#note').value='Paid '+a.name+' bill';amtCv();openX('#sheet',true)}

/* home */
const LB={day:['Today','yesterday'],week:['This week','last week'],month:['This month','last month'],year:['This year','last year']};
function rng(p,o){const d=new Date(today()+'T00:00:00');let a,b;
 if(p==='day'){d.setDate(d.getDate()-o);a=new Date(d);b=new Date(d)}
 else if(p==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7)-7*o);a=new Date(d);b=new Date(d);b.setDate(b.getDate()+6)}
 else if(p==='month'){a=new Date(d.getFullYear(),d.getMonth()-o,1);b=new Date(d.getFullYear(),d.getMonth()-o+1,0)}
 else{a=new Date(d.getFullYear()-o,0,1);b=new Date(d.getFullYear()-o,11,31)}
 return[ymd(a),ymd(b)]}
const inR=r=>S.tx.filter(x=>{const k=x.ts.slice(0,10);return k>=r[0]&&k<=r[1]});
const catSum=a=>{const b={};a.filter(x=>x.type==='out').forEach(x=>b[x.cat]=(b[x.cat]||0)+x.amt);return b};
const ldr=(l,v,cls,extra)=>`<div class="ldr"><span>${l}</span><i></i><b class="${cls||''}">${v}</b>${extra||''}</div>`;
function home(){const d=new Date(),hd=S.hide,m=inM(mk());
 $('#mTitle').textContent=d.toLocaleDateString('en',{month:'long',year:'numeric'});
 $('#date').textContent=d.toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'})+(S.name?' · '+S.name:'');
 const assets=S.accts.filter(a=>a.kind!=='credit'),cards=S.accts.filter(a=>a.kind==='credit'),hide=v=>hd?'••••':peso(v);
 const avail=r2(assets.reduce((s,a)=>s+C.acctBal(S,a.id),0)),owed=r2(cards.reduce((s,a)=>s+Math.max(0,C.acctBal(S,a.id)),0));
 $('#bal').textContent=hd?'₱ ••••':peso(avail);$('#balCv').textContent=hd?'••••':'≈ '+foreign(avail);
 $('#mo').textContent=hd?'Tap the amount to show it':peso(msum(m,'in'))+' in · '+peso(msum(m,'out'))+' out this month';
 $('#accSum').innerHTML=assets.map(a=>ldr(esc(a.name),hide(C.acctBal(S,a.id)))).join('')+cards.map(a=>ldr(esc(a.name)+' owed',hide(Math.max(0,C.acctBal(S,a.id))),'out')).join('')+(owed?ldr('After card debt',hide(avail-owed)):'');
 const n=notifs().filter(x=>x.t!=='Budget');
 $('#due').innerHTML=n.length?'<h2>Due soon</h2><div class="card due">'+n.map(x=>ldr(esc(x.txt),peso(x.amt))).join('')+'</div>':'';
 const ds=[];for(let i=6;i>=0;i--){const x=new Date();x.setDate(x.getDate()-i);const k=ymd(x);ds.push({l:['Su','Mo','Tu','We','Th','Fr','Sa'][x.getDay()],v:S.tx.filter(t=>t.type==='out'&&t.ts.slice(0,10)===k).reduce((s,t)=>s+t.amt,0),t:i==0})}
 const mx=Math.max(1,...ds.map(x=>x.v));
 $('#chart').innerHTML=ds.map(x=>`<div class="${x.t?'t':''}"><span>${x.v?Math.round(x.v).toLocaleString():''}</span><i style="height:${Math.max(2,x.v/mx*80)}%"></i><span>${x.l}</span></div>`).join('');
 const R0=inR(rng(cp,0)),R1=inR(rng(cp,1)),so=msum(R0,'out'),po=msum(R1,'out'),si=msum(R0,'in'),pi=msum(R1,'in');
 $('#cmpH').textContent=LB[cp][0]+' vs '+LB[cp][1];$$('#cseg button').forEach(b=>b.classList.toggle('on',b.dataset.cp===cp));
 const chg=(a,b,bad)=>{if(!b)return`<span class="chg">No data for ${LB[cp][1]}</span>`;const p=Math.round((a-b)/b*100);return`<span class="chg ${p===0?'':(p>0)===bad?'bad':'good'}">${p>0?'+':p<0?'−':''}${Math.abs(p)}% vs ${LB[cp][1]}</span>`};
 const k0=catSum(R0),k1=catSum(R1),cs=[...new Set([...Object.keys(k0),...Object.keys(k1)])].sort((a,b)=>(k0[b]||0)-(k0[a]||0)).slice(0,5);
 $('#cmp').innerHTML=`<div class="grid" style="margin-top:12px"><div class="card stat"><span class="m">Spent</span><b class="fig">${peso(so)}</b>${chg(so,po,true)}</div><div class="card stat"><span class="m">Income</span><b class="fig">${peso(si)}</b>${chg(si,pi,false)}</div></div>`+
  (cs.length?`<div class="card"><div class="row sp m"><span>Top categories</span><span>${LB[cp][1]}</span></div>${cs.map(c=>ldr(esc(c),peso(k0[c]||0),'',`<span class="m mono prev">${peso(k1[c]||0)}</span>`)).join('')}</div>`:'');
 const c1=spentBy(mk()),bs=Object.keys(S.budgets).filter(c=>S.budgets[c]);
 $('#hbud').innerHTML=bs.length?bs.map(c=>`<div class="card bud"><div class="row sp"><span>${esc(c)}</span><span class="m mono">${peso(c1[c]||0)} of ${peso(S.budgets[c])}</span></div>${bud(c,c1[c]||0)}${upl(c)}</div>`).join(''):'<div class="card"><span class="m">No budgets yet. Set them in Plan</span></div>';
 $('#cat').innerHTML=opts(S.cats,$('#cat').value);amtCv()}

/* budgets + subscriptions */
function shiftP(d,e,k){const x=new Date(d+'T00:00:00'),n=x.getDate();if(e==='week')x.setDate(n+7*k);else{x.setDate(1);if(e==='year')x.setFullYear(x.getFullYear()+k);else x.setMonth(x.getMonth()+k);x.setDate(Math.min(n,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}return ymd(x)}
function subDue(s){const m=mk();let d=s.due,n=0;if(d.slice(0,7)<m)return s.amt;while(d.slice(0,7)===m){n++;if(s.every!=='week')break;d=shiftP(d,'week',1)}return n*s.amt}
const upc=c=>S.subs.filter(s=>s.cat===c).reduce((t,s)=>t+subDue(s),0);
function bud(c,sp){const l=S.budgets[c];if(!l)return'';const u=upc(c),p=sp/l*100,q=Math.min(Math.max(0,100-p),u/l*100);return`<div class="prog ${p>=100?'o':p>=85?'w':''}"><i style="width:${Math.min(100,p)}%"></i><b style="width:${q}%"></b></div>`}
function upl(c){const u=upc(c),l=S.budgets[c];return u&&l?`<p class="m" style="margin-top:8px">${peso(u)} in subscriptions still due this month${(spentBy(mk())[c]||0)+u>l?', which would put you over':''}</p>`:''}
const addPeriod=(d,e)=>shiftP(d,e==='week'?'week':e,1);
function pay(id){const s=S.subs.find(x=>x.id===id);if(!s)return;S.tx.push({id:uid(),type:'out',amt:s.amt,note:s.name+' subscription',ts:nowL(),cat:s.cat,acct:acctOf(s.acct)?s.acct:S.accts[0].id});s.due=addPeriod(s.due,s.every);save();render();toast('Logged as an expense')}
function ics(id){const s=S.subs.find(x=>x.id===id);if(!s)return;const r={week:'WEEKLY',month:'MONTHLY',year:'YEARLY'}[s.every],t=v=>v.replace(/[\\;,\n]/g,' ');
 dl(s.name.replace(/\W+/g,'_')+'.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pera//EN','BEGIN:VEVENT','UID:'+s.id+'@pera','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;VALUE=DATE:'+s.due.replace(/-/g,''),'SUMMARY:'+t('Pay '+s.name+' ('+peso(s.amt)+')'),'RRULE:FREQ='+r,'BEGIN:VALARM','TRIGGER:-P'+s.lead+'D','ACTION:DISPLAY','DESCRIPTION:'+t('Pay '+s.name),'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'))}
let cal=new Date(),calSel=null;cal.setDate(1);
function occ(s,y,m){const dy=+s.due.slice(0,4),dm_=+s.due.slice(5,7)-1,dd=+s.due.slice(8),dim=new Date(y,m+1,0).getDate();
 if(s.every==='month')return y*12+m>=dy*12+dm_-1?[Math.min(dd,dim)]:[];
 if(s.every==='year')return m===dm_&&y>=dy-1?[Math.min(dd,dim)]:[];
 const o=[],f=y+'-'+pad(m+1)+'-01',l=y+'-'+pad(m+1)+'-31';let d=shiftP(s.due,'week',-1),g=0;while(d<=l&&g++<400){if(d>=f)o.push(+d.slice(8));d=shiftP(d,'week',1)}return o}
function subsView(){const f={week:52/12,month:1,year:1/12},mt=S.subs.reduce((t,s)=>t+s.amt*f[s.every],0),due=S.subs.reduce((t,s)=>t+subDue(s),0);
 $('#subTot').innerHTML=`<span class="m">Still due this month</span><div class="big" style="cursor:default">${peso(due)}</div><div class="ldrs">${ldr('Monthly total',peso(mt))}${ldr('Yearly total',peso(mt*12))}${ldr('Subscriptions',S.subs.length)}</div>`;
 const y=cal.getFullYear(),m=cal.getMonth(),dim=new Date(y,m+1,0).getDate(),st=new Date(y,m,1).getDay(),ev={};
 S.subs.forEach(s=>occ(s,y,m).forEach(d=>(ev[d]=ev[d]||[]).push(s)));
 const t=today(),isT=d=>t===y+'-'+pad(m+1)+'-'+pad(d);
 let g=['Su','Mo','Tu','We','Th','Fr','Sa'].map(x=>`<div class="wd">${x}</div>`).join('')+'<span></span>'.repeat(st);
 for(let d=1;d<=dim;d++)g+=`<button class="cd ${isT(d)?'t':''} ${ev[d]?'e':''} ${calSel===d?'s':''}" data-cd="${d}" aria-label="${d}${ev[d]?', payment due':''}">${d}${ev[d]?'<i></i>':''}</button>`;
 const sel=calSel&&ev[calSel]?ev[calSel].map(s=>ldr(esc(s.name),peso(s.amt))).join(''):'<p class="m">'+(calSel?'Nothing due on this day':'Tap a marked day to see what is due')+'</p>';
 $('#subCal').innerHTML=`<div class="row sp"><b style="font-weight:500">${cal.toLocaleDateString('en',{month:'long',year:'numeric'})}</b><div class="row"><button class="icon" data-cm="-1" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button class="icon" data-cm="1" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div><div class="cal">${g}</div><div style="margin-top:12px">${sel}</div>`;
 $('#sc').innerHTML=opts(S.cats,S.cats.includes('Subscriptions')?'Subscriptions':S.cats[0]);acctOpts('#sacct');
 $('#subList').innerHTML=S.subs.length?[...S.subs].sort((a,b)=>a.due>b.due?1:-1).map(s=>{const n=days(s.due),id=esc(s.id);return`<div class="card debt"><div class="row sp"><div class="fx"><span class="n" style="display:block;font-weight:500">${esc(s.name)}</span><span class="m">${esc(s.cat)} · ${{week:'weekly',month:'monthly',year:'yearly'}[s.every]} · ${esc(aName(s.acct))}</span></div><span class="a">${peso(s.amt)}<small>≈ ${esc(foreign(s.amt))}</small></span></div><p class="m ${n<=s.lead?'warn':''}" style="margin-top:8px">Next payment ${esc(s.due)}, ${dueTxt(n)}</p><div class="act"><button class="sec sm" data-pay="${id}">Mark paid</button><button class="sm" data-ics="${id}">Add to calendar</button><button class="sm dng" data-sdel="${id}">Delete</button></div></div>`}).join(''):'<p class="sub note">No subscriptions yet</p>'}

/* accounts */
function acctView(){$('#acctList').innerHTML=S.accts.map(a=>{const b=C.acctBal(S,a.id),id=esc(a.id);
 if(a.kind==='credit'){const o=Math.max(0,b),p=a.limit?Math.min(100,o/a.limit*100):0;
  return`<div class="ccard"><div class="row sp"><span class="chip"></span><span class="m">${esc(a.name)}</span></div><div><span class="m">Owed</span><div class="fig">${peso(o)}</div>${a.limit?`<div class="prog"><i style="width:${p}%"></i></div><div class="row sp m mono" style="margin-top:8px"><span>${peso(Math.max(0,a.limit-o))} left</span><span>of ${peso(a.limit)}</span></div>`:''}${a.dueDay?`<span class="m">Payment due every ${ord(a.dueDay)}</span>`:''}${b<0?`<span class="m">Credit of ${peso(-b)} on the card</span>`:''}</div></div><div class="ccard-act"><button class="sec" data-paycard="${id}">Pay card</button><button class="sm" data-aedit="${id}">Edit</button></div>`}
 return`<button class="acc" data-aedit="${id}"><span class="ico">${SV[a.kind]}</span><span class="fx"><span class="n" style="display:block">${esc(a.name)}</span><span class="m">${KIND[a.kind]}</span></span><span class="a ${b<0?'out':''}">${peso(b)}</span></button>`}).join('')}
function openAcct(id){const a=id&&acctOf(id);editA=a?a.id:null;$('#aT').textContent=a?'Edit account':'New account';$('#an').value=a?a.name:'';$('#ak').value=a?a.kind:'wallet';$('#as').value=a&&a.start?a.start:'';$('#al').value=a&&a.limit?a.limit:'';$('#adue').value=a&&a.dueDay?a.dueDay:'';$('#adel').hidden=!a;akind();openX('#asheet',true)}
function akind(){const cr=$('#ak').value==='credit';$('#credWrap').hidden=!cr;$('#asLbl').textContent=(editA?'Starting ':'')+(cr?(editA?'amount owed':'Amount owed right now'):(editA?'balance':'Balance right now'))}
const acctUsed=id=>S.tx.some(t=>t.acct===id||t.to===id)||S.subs.some(s=>s.acct===id)||S.debts.some(d=>d.acct===id||d.pays.some(p=>p.acct===id));

/* debts */
function setDk(k){dk=k;$$('[data-dk]').forEach(b=>b.classList.toggle('on',b.dataset.dk===k));$('#daLbl').textContent=k==='owe'?'Borrowed money went into':'Lent money came from'}
function openDebt(id){const x=id&&S.debts.find(y=>y.id===id);editD=x?x.id:null;$('#dTitle').textContent=x?'Edit debt':'New debt';acctOpts('#dacct',true);setDk(x?x.kind:'owe');$('#dw').value=x?x.who:'';$('#da').value=x?x.amt:'';$('#dn').value=x?x.note:'';$('#dd').value=x?x.due:'';$('#dacct').value=x?x.acct:'';openX('#dsheet',true)}
function openPay(id){const x=S.debts.find(y=>y.id===id);if(!x)return;payD=id;const l=C.debtLeft(x),o=x.kind==='owe';$('#pT').textContent=o?'Payment to '+x.who:'Payment from '+x.who;$('#pLeft').textContent=peso(l)+' left of '+peso(x.amt);$('#paLbl').textContent=o?'Paid from':'Received in';acctOpts('#pacct',true);$('#pacct').value=S.accts[0].id;$('#pa').value=l;$('#pa').max=l;$('#pts').value=nowL();openX('#psheet',true)}
function debtsView(){
 const left=k=>S.debts.filter(x=>x.kind===k).reduce((s,x)=>s+C.debtLeft(x),0);$('#dOwe').textContent=peso(left('owe'));$('#dOwed').textContent=peso(left('owed'));
 const dr=x=>{const o=x.kind==='owe',l=C.debtLeft(x),paid=C.debtPaid(x),done=l<=0,open=openPays.has(x.id),id=esc(x.id);
  return`<div class="card debt"><div class="row sp"><div class="fx"><span class="n" style="display:block;font-weight:500">${esc(x.who)}</span><span class="m">${done?(o?'You paid it all':'Paid back in full'):(o?'You owe':'Owes you')+(x.note?' · '+esc(x.note):'')+(x.due?' · '+dueTxt(days(x.due)):'')}</span></div>
  <div class="row"><span class="a"><span class="${done?'':o?'out':'in'}">${peso(l)}</span><small>${done?'settled':'left of '+peso(x.amt)}</small></span><button class="icon" data-dm="${id}" aria-label="More options for ${esc(x.who)}">${SV.dots}</button></div></div>
  ${paid&&!done?`<div class="prog paid"><i style="width:${Math.min(100,paid/x.amt*100)}%"></i></div>`:''}
  <div class="act">${done?'':`<button class="sec sm" data-dpay="${id}">Record payment</button>`}${x.pays.length?`<button class="sm" data-dpays="${id}">${open?'Hide':'Show'} payments (${x.pays.length})</button>`:''}</div>
  ${open&&x.pays.length?`<div class="pays">${[...x.pays].sort((a,b)=>a.ts<b.ts?1:-1).map(p=>ldr(fdt(p.ts)+(p.acct?' · '+esc(aName(p.acct)):''),peso(p.amt),'',`<button class="sm" data-pdel="${id}:${esc(p.id)}" aria-label="Remove this payment">×</button>`)).join('')}</div>`:''}
  ${dm===x.id?`<div class="dmenu"><button data-dedit="${id}">Edit</button><button class="dng" data-ddel="${id}">Delete</button></div>`:''}</div>`};
 const act=S.debts.filter(x=>C.debtLeft(x)>0).sort((a,b)=>(a.due||'9')>(b.due||'9')?1:-1),don=S.debts.filter(x=>C.debtLeft(x)<=0).sort((a,b)=>{const t=d=>d.pays.length?d.pays[d.pays.length-1].ts:'';return t(a)<t(b)?1:-1});
 $('#debtList').innerHTML=act.length?act.map(dr).join(''):'<p class="sub note">No open debts</p>';
 $('#debtHist').innerHTML=don.length?`<button class="fold ${dh?'open':''}" data-dh><span>Settled (${don.length})</span>${SV.down}</button>${dh?don.map(dr).join(''):''}`:''}

function plan(){$$('#pseg button').forEach(b=>b.classList.toggle('on',b.dataset.ps===ps));['acct','bud','debt','subs'].forEach(k=>$('#p-'+k).hidden=k!==ps);
 acctView();subsView();debtsView();const sp=spentBy(mk());
 if(!$('#budList').contains(document.activeElement))$('#budList').innerHTML=S.cats.map(c=>`<div class="card bud"><div class="row sp"><label for="b-${esc(c)}" style="margin:0;color:var(--ink);font-size:15px">${esc(c)}</label><span class="m mono">${peso(sp[c]||0)} spent</span></div><input id="b-${esc(c)}" class="mono" data-b="${esc(c)}" type="text" inputmode="decimal" placeholder="No limit" value="${S.budgets[c]?peso(S.budgets[c]):''}" style="margin-top:12px">${bud(c,sp[c]||0)}${upl(c)}</div>`).join('')}

/* history */
function hfList(){
 if(hf.c!=='all'&&!S.cats.includes(hf.c))hf.c='all';if(hf.a!=='all'&&!acctOf(hf.a))hf.a='all';
 $('#hc').innerHTML='<option value="all">All categories</option>'+S.cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');acctOpts('#ha',false,true);
 $('#hs').value=hf.s;$('#hc').value=hf.c;$('#ha').value=hf.a;$('#hd').value=hf.d;$('#hfrom').value=hf.from;$('#hto').value=hf.to;$('#hr').hidden=hf.d!=='custom';
 let a=[...S.tx];const r=hf.d==='custom'?[hf.from||'0000-00-00',hf.to||'9999-12-31']:hf.d==='all'?null:rng(hf.d,0);
 if(r)a=a.filter(x=>{const k=x.ts.slice(0,10);return k>=r[0]&&k<=r[1]});
 if(hf.c!=='all')a=a.filter(x=>x.type==='out'&&x.cat===hf.c);
 if(hf.a!=='all')a=a.filter(x=>x.acct===hf.a||x.to===hf.a);
 const only={exp:'out',cheap:'out',inc:'in',inclow:'in'}[hf.s];if(only)a=a.filter(x=>x.type===only);
 a.sort({new:(x,y)=>x.ts<y.ts?1:-1,old:(x,y)=>x.ts>y.ts?1:-1,exp:(x,y)=>y.amt-x.amt,cheap:(x,y)=>x.amt-y.amt,inc:(x,y)=>y.amt-x.amt,inclow:(x,y)=>x.amt-y.amt}[hf.s]);
 const o=msum(a,'out'),i=msum(a,'in');
 $('#hsum').textContent=a.length+(a.length==1?' entry':' entries')+(o?' · −'+peso(o):'')+(i?' · +'+peso(i):'');
 $('#hclr').hidden=hf.s==='new'&&hf.c==='all'&&hf.a==='all'&&hf.d==='all';
 return a.slice(0,300)}
function hist(){const h=hfList();
 $('#hist').innerHTML=h.length?h.map(t=>{const x=t.type==='xfer',ic=x?SV.xfer:t.type==='in'?'+':esc((t.cat||'?')[0]);
  const meta=x?esc(aName(t.acct))+' → '+esc(aName(t.to)):(t.type==='out'?esc(t.cat):'Income')+' · '+esc(aName(t.acct));
  return`<li><button class="tx" data-edit="${esc(t.id)}"><span class="ico">${ic}</span><span class="fx"><span class="n" style="display:block">${esc(t.note)}</span><span class="m" style="display:block">${meta} · ${fdt(t.ts)}</span></span><span class="a ${x?'':t.type}">${x?'':t.type==='out'?'−':'+'}${peso(t.amt)}<small>≈ ${esc(foreign(t.amt))}</small></span></button></li>`}).join('')
  :'<li class="empty">'+(S.tx.length?'No entries match these filters':'Nothing yet. Tap + to add your first entry')+'</li>'}

/* AI summary */
function aiText(){const m=inM(mk()),i=msum(m,'in'),o=msum(m,'out'),sp=spentBy(mk()),c=Object.entries(sp).sort((a,b)=>b[1]-a[1]);
 const bl=Object.keys(S.budgets).filter(k=>S.budgets[k]).map(k=>'- '+k+': limit '+peso(S.budgets[k])+', spent '+peso(sp[k]||0));
 const al=S.accts.map(a=>'- '+a.name+' ('+KIND[a.kind]+'): '+(a.kind==='credit'?'owed ':'')+peso(C.acctBal(S,a.id)));
 const dl_=S.debts.filter(d=>C.debtLeft(d)>0).map(d=>'- '+(d.kind==='owe'?'I owe '+d.who:d.who+' owes me')+' '+peso(C.debtLeft(d))+(d.due?', due '+d.due:''));
 return`I'm a student in the Philippines tracking my money. Here is my ${new Date().toLocaleString('en',{month:'long',year:'numeric'})} summary (amounts in Philippine pesos).\nIncome: ${peso(i)}\nSpent: ${peso(o)}\nLeft: ${peso(i-o)}\n\nAccounts:\n${al.join('\n')}\n\nOpen debts:\n${dl_.join('\n')||'- none'}\n\nSpending by category:\n${c.map(x=>'- '+x[0]+': '+peso(x[1])).join('\n')||'- none'}\n\nBudgets:\n${bl.join('\n')||'- none set'}\n\nExpenses (date, what for, category, paid with, amount):\n${m.filter(x=>x.type==='out').sort((a,b)=>b.amt-a.amt).slice(0,60).map(x=>'- '+x.ts.replace('T',' ')+', '+x.note+', '+x.cat+', '+aName(x.acct)+', '+peso(x.amt)).join('\n')}\n\nPlease tell me: 1) what I should stop or reduce spending on, 2) what is worth spending on, 3) a realistic budget for next month with amounts per category, 4) how to pay down any card or debt balances, 5) three habits to build. Be specific and practical.`}
async function copyAI(){const t=aiText();try{await navigator.clipboard.writeText(t);toast('Copied. Paste it into your AI app')}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Copied. Paste it into your AI app')}catch(x){toast('Copy failed')}a.remove()}}

/* settings */
function more(){$$('[data-tg]').forEach(b=>b.classList.toggle('on',(S[b.dataset.tg]?'1':'0')===b.dataset.tv));const v=Math.round(S.vol*100);$('#vol').value=v;$('#vol').style.setProperty('--v',v+'%');$('#volV').textContent=v+'%';
 if(document.activeElement!==$('#nm'))$('#nm').value=S.name;
 $('#catList').innerHTML=S.cats.map(c=>`<span>${esc(c)}<button data-cdel="${esc(c)}" aria-label="Delete ${esc(c)}">×</button></span>`).join('');
 $('#rs').textContent=S.ratesAt?'Rates updated '+new Date(S.ratesAt).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'}):'Using built-in approximate rates. Update when online for live ones'}
async function upd(){$('#rs').textContent='Updating';try{const r=await fetch('https://open.er-api.com/v6/latest/PHP',{referrerPolicy:'no-referrer',credentials:'omit'}),rt=C.cleanRates(await r.json());if(!rt)throw 0;S.rates=rt;S.ratesAt=new Date().toISOString();save();render()}catch(e){$('#rs').textContent='Could not update. Check your connection and try again'}}

/* sound */
let AC;const ac=()=>{try{return AC=AC||new(window.AudioContext||window.webkitAudioContext)()}catch(e){}};
function note(f,t,d,v){const c=AC,o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t,p=v*S.vol;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(p,s+.012);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(c.destination);o.start(s);o.stop(s+d+.03)}
const SFX={tab:[[880,0,.07,.05]],add:[[523,0,.12,.12],[784,.08,.2,.12]],income:[[523,0,.12,.12],[659,.08,.12,.12],[988,.16,.24,.12]],out:[[659,0,.12,.1],[494,.09,.22,.1]],open:[[392,0,.2,.08],[523,.12,.2,.08],[659,.24,.32,.08]],notif:[[988,0,.14,.14],[1319,.14,.3,.14]]};
function sfx(k){if(!S.sound||!(S.vol>0))return;const c=ac();if(!c)return;try{if(c.state!=='running')c.resume();SFX[k].forEach(n=>note(...n))}catch(e){}}

/* reminders */
function nextDue(day){const d=new Date(today()+'T00:00:00'),mk_=(y,m)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));let x=mk_(d.getFullYear(),d.getMonth());if(x<d)x=mk_(d.getFullYear(),d.getMonth()+1);return ymd(x)}
function notifs(){const o=[];
 S.subs.forEach(s=>{const n=days(s.due);if(n<=s.lead)o.push({id:'s'+s.id+s.due,t:'Subscription',txt:s.name+', '+dueTxt(n),amt:s.amt})});
 S.debts.forEach(x=>{const l=C.debtLeft(x);if(l>0&&x.due&&days(x.due)<=3)o.push({id:'d'+x.id+x.due,t:'Debt',txt:(x.kind==='owe'?'Pay '+x.who:x.who+' pays you')+', '+dueTxt(days(x.due)),amt:l})});
 S.accts.forEach(a=>{if(a.kind!=='credit'||!a.dueDay)return;const b=C.acctBal(S,a.id);if(b<=0)return;const d=nextDue(a.dueDay),n=days(d);if(n<=3)o.push({id:'c'+a.id+d,t:'Card',txt:a.name+' bill, '+dueTxt(n),amt:b})});
 const sp=spentBy(mk());Object.keys(S.budgets).forEach(c=>{const l=S.budgets[c],p=(sp[c]||0)/l;if(p>=.85)o.push({id:'b'+c+mk()+(p>=1?'o':'w'),t:'Budget',txt:p>=1?c+' is over budget':c+' is at '+Math.round(p*100)+'% of budget',amt:sp[c]})});return o}
function bell(){$('#bell').classList.toggle('dot',notifs().some(x=>!S.seen.includes(x.id)))}
function openN(){const n=notifs();$('#nlist').innerHTML=n.length?'<div class="card due" style="margin-top:0">'+n.map(x=>ldr(esc(x.txt),peso(x.amt))).join('')+'</div>':'<p class="sub">You are all caught up</p>';S.seen=n.map(x=>x.id);save();bell();openX('#nsheet',true)}
function banner(n){$('#nbT').textContent=n.length+(n.length>1?' reminders':' reminder');$('#nbS').textContent=n[0].txt+', '+peso(n[0].amt);$('#nb').classList.add('show');clearTimeout(banner.t);banner.t=setTimeout(()=>$('#nb').classList.remove('show'),6000)}
function startup(){const n=notifs(),b=S.alerts&&n.length;if(b)banner(n);let done=0;
 const play=()=>{if(done++)return;sfx('open');if(b)setTimeout(()=>sfx('notif'),650)};
 const wait=()=>document.addEventListener('pointerdown',play,{once:true});
 const c=ac();if(!c)return;if(c.state==='running')play();else{try{c.resume().then(()=>c.state==='running'?play():wait()).catch(wait)}catch(e){wait()}}}

function render(){theme();curs();home();hist();plan();more();bell()}
function show(v){closeAll();dm=null;sfx('tab');$$('.view').forEach(x=>x.hidden=x.id!=='v-'+v);$$('nav [data-v]').forEach(b=>{b.classList.toggle('on',b.dataset.v===v);b.toggleAttribute('aria-current',b.dataset.v===v)});render();scrollTo(0,0)}

/* receipt scan */
async function scanFile(f){const st=$('#scanS');st.hidden=false;st.textContent='Reading receipt';
 try{if(!window.PeraScan)throw new Error('scanner missing');const text=await PeraScan.read(f,p=>st.textContent=p<0?'Downloading the scanner, one time only (about 7 MB)':'Reading receipt '+Math.round(p*100)+'%');const r=C.parseReceipt(text,S.cats);
  if(r.amt)$('#amt').value=r.amt.toFixed(2);if(r.store)$('#note').value=r.store;if(r.date)$('#ts').value=r.date+'T'+($('#ts').value.slice(11)||'12:00');if(r.cat)$('#cat').value=r.cat;amtCv();
  st.textContent=r.amt?'Filled in from the receipt. Check the amount before saving':'Could not find the total. Type it in'}
 catch(e){st.textContent='Could not read that photo. Try again in better light, flat and close up'}
 finally{$('#scanF').value=''}}

/* events */
document.addEventListener('click',e=>{if(dm&&!e.target.closest('[data-dm],.dmenu')){dm=null;debtsView()}const b=e.target.closest('button');if(!b)return;tap();const d=b.dataset;
 if(d.v)show(d.v);else if(b.id==='addB'){resetForm();openX('#sheet',true)}
 else if(d.type)setType(d.type);else if(d.cp){cp=d.cp;S.cp=cp;save();home()}
 else if(d.cm){cal.setMonth(cal.getMonth()+parseInt(d.cm));calSel=null;subsView()}else if(d.cd){calSel=parseInt(d.cd);subsView()}
 else if(b.id==='hclr'){hf={s:'new',c:'all',a:'all',d:'all',from:'',to:''};hist()}
 else if(b.id==='debtAdd')openDebt();else if(b.id==='acctAdd')openAcct();else if(d.aedit)openAcct(d.aedit);else if(d.paycard)payCard(d.paycard);
 else if(d.dm){dm=dm===d.dm?null:d.dm;debtsView()}else if(d.dedit){dm=null;openDebt(d.dedit)}else if(d.dpay)openPay(d.dpay);
 else if(d.dpays){openPays.has(d.dpays)?openPays.delete(d.dpays):openPays.add(d.dpays);debtsView()}
 else if(d.pdel){const[di,pi]=d.pdel.split(':'),x=S.debts.find(y=>y.id===di);if(x&&confirm('Remove this payment?')){x.pays=x.pays.filter(p=>p.id!==pi);save();render()}}
 else if(d.dh!==undefined){dh=!dh;debtsView()}
 else if(b.id==='subAdd'){if(!$('#sd').value)$('#sd').value=today();openX('#ssheet',true)}
 else if(d.tg){S[d.tg]=d.tv==='1';save();render();if(d.tg==='sound'&&S.sound)sfx('add')}
 else if(b.id==='bell'||b.id==='nb'){$('#nb').classList.remove('show');closeAll();openN()}
 else if(d.edit)edit(d.edit);
 else if(b.id==='del'){if(editId&&confirm('Delete this entry?')){S.tx=S.tx.filter(x=>x.id!==editId);save();closeAll();render();toast('Deleted')}}
 else if(b.id==='adel'){if(S.accts.length<2)toast('Keep at least one account');else if(acctUsed(editA))toast('This account has entries. Delete or move them first');else if(confirm('Delete this account?')){S.accts=S.accts.filter(a=>a.id!==editA);save();closeAll();render()}}
 else if(d.sdel){if(confirm('Delete this subscription?')){S.subs=S.subs.filter(x=>x.id!==d.sdel);save();render()}}
 else if(d.ddel){dm=null;const fx=Object.entries(C.debtEffect(S,d.ddel)).map(([a,v])=>aName(a)+(v>0?' goes up by ':' goes down by ')+peso(Math.abs(v)));if(confirm('Delete this debt and its payments?'+(fx.length?'\n\n'+fx.join('\n'):''))){S.debts=S.debts.filter(x=>x.id!==d.ddel);save()}render()}
 else if(d.ps){ps=d.ps;plan()}else if(d.dk)setDk(d.dk)
 else if(d.t){S.theme=d.t;save();render()}else if(d.p){S.pal=d.p;save();render()}
 else if(d.pay)pay(d.pay);else if(d.ics)ics(d.ics);
 else if(d.cdel){if(confirm('Delete the '+d.cdel+' category? Past entries keep it')){S.cats=S.cats.filter(c=>c!==d.cdel);delete S.budgets[d.cdel];save();render()}}
 else if(b.id==='copy')copyAI();else if(b.id==='upd')upd();
 else if(b.id==='scanB')$('#scanF').click();
 else if(b.id==='bal'){S.hide=!S.hide;save();home()}
 else if(b.id==='exp')dl('pera-backup-'+today()+'.json','application/json',JSON.stringify(S));
 else if(b.id==='impB')$('#imp').click()});
$('#scrim').onclick=closeAll;
// App feel. iOS Safari ignores user-scalable=no, so pinch is blocked here too; form fields keep selection and paste.
const inField=e=>{const el=e.target.nodeType===1?e.target:e.target.parentElement;return el&&el.closest('input,textarea,select')};
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault()));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
document.addEventListener('selectstart',e=>{if(!inField(e))e.preventDefault()});
document.addEventListener('contextmenu',e=>{if(!inField(e))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(!inField(e))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$$('.sheet.open').length)closeAll()});
document.addEventListener('change',e=>{const t=e.target;
 if(t.classList.contains('curSel')){S.cur=t.value;save();render()}
 else if(t.dataset.b!==undefined){const v=r2(parseFloat(t.value.replace(/[^0-9.]/g,'')));if(v>0&&v<=1e9)S.budgets[t.dataset.b]=v;else delete S.budgets[t.dataset.b];save();render()}
 else if(['hs','hc','ha','hd','hfrom','hto'].includes(t.id)){hf={s:$('#hs').value,c:$('#hc').value,a:$('#ha').value,d:$('#hd').value,from:$('#hfrom').value,to:$('#hto').value};hist()}
 else if(t.id==='nm'){S.name=t.value.trim().slice(0,24);save();render()}
 else if(t.id==='vol'){S.vol=t.value/100;save();sfx('add')}
 else if(t.id==='ak')akind();
 else if(t.id==='scanF'&&t.files[0])scanFile(t.files[0]);
 else if(t.id==='imp'){const f=t.files[0];t.value='';if(!f)return;if(f.size>5e6){toast('That file is too big to be a Pera backup');return}
  f.text().then(x=>{let j;try{j=JSON.parse(x);if(!j||!Array.isArray(j.tx))throw 0}catch(err){toast('That file is not a Pera backup');return}
   if(!confirm('Replace everything on this phone with this backup?'))return;S=C.sanitize(j);cp=S.cp;save();render();toast('Backup imported')})}});
$('#amt').addEventListener('input',amtCv);
$('#f').onsubmit=e=>{e.preventDefault();const amt=r2(parseFloat($('#amt').value)),note=$('#note').value.trim(),ts=$('#ts').value,acct=$('#acct').value,to=$('#to').value,err=m=>$('#err').textContent=m;
 if(!(amt>0)||amt>1e9)return err('Enter an amount above 0');if(!ts)return err('Pick a date and time');
 if(type!=='xfer'&&!note)return err(type==='out'?'Say what this expense was for':'Say where this income came from');
 if(type==='xfer'&&acct===to)return err('Pick two different accounts');
 const t={id:editId||uid(),type,amt,note:note||'Transfer to '+aName(to),ts,cat:type==='out'?$('#cat').value:'',acct};if(type==='xfer')t.to=to;
 const i=editId?S.tx.findIndex(x=>x.id===editId):-1;if(i>=0)S.tx[i]=t;else S.tx.push(t);
 save();const k=type;closeAll();resetForm();render();toast('Saved');sfx(k==='in'?'income':k==='out'?'out':'add')};
$('#sf').onsubmit=e=>{e.preventDefault();const a=r2(parseFloat($('#sa').value));if(!(a>0))return;S.subs.push({id:uid(),name:$('#sn').value.trim().slice(0,60),amt:a,cat:$('#sc').value,due:$('#sd').value,every:$('#se').value,lead:Math.min(30,Math.max(0,parseInt($('#sl').value)||0)),acct:$('#sacct').value});save();$('#sf').reset();$('#sl').value=3;closeAll();render();toast('Subscription saved');sfx('add')};
$('#df').onsubmit=e=>{e.preventDefault();const a=r2(parseFloat($('#da').value));if(!(a>0))return;const o={kind:dk,who:$('#dw').value.trim().slice(0,40),amt:a,note:$('#dn').value.trim().slice(0,80),due:$('#dd').value,acct:$('#dacct').value};
 if(editD){const x=S.debts.find(y=>y.id===editD);if(x)Object.assign(x,o)}else S.debts.push(Object.assign({id:uid(),pays:[]},o));
 save();$('#df').reset();editD=null;closeAll();render();toast('Saved');sfx('add')};
$('#pf').onsubmit=e=>{e.preventDefault();const x=S.debts.find(y=>y.id===payD),want=r2(parseFloat($('#pa').value));if(!x||!(want>0))return;const n=C.payDebt(S,payD,want,$('#pacct').value,$('#pts').value);
 if(!n){toast('Nothing left to pay');return}save();closeAll();render();toast(n<want?'Saved '+peso(n)+', the amount that was left':C.debtLeft(x)<=0?'Settled':'Payment saved');sfx('add')};
$('#af').onsubmit=e=>{e.preventDefault();const kind=$('#ak').value,o={name:$('#an').value.trim().slice(0,30)||'Account',kind,start:r2(parseFloat($('#as').value)||0),limit:kind==='credit'?r2(Math.max(0,parseFloat($('#al').value)||0)):0,dueDay:kind==='credit'?Math.min(31,Math.max(0,parseInt($('#adue').value)||0)):0};
 if(editA){const a=acctOf(editA);if(a)Object.assign(a,o)}else S.accts.push(Object.assign({id:uid()},o));save();closeAll();render();toast('Account saved')};
$('#cf').onsubmit=e=>{e.preventDefault();const n=$('#cn').value.trim().slice(0,30);if(n&&!S.cats.some(c=>c.toLowerCase()===n.toLowerCase())){S.cats.push(n);save()}$('#cn').value='';render()};
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',theme);
document.addEventListener('input',e=>{if(e.target.id==='vol'){S.vol=e.target.value/100;e.target.style.setProperty('--v',e.target.value+'%');$('#volV').textContent=e.target.value+'%'}});
document.addEventListener('focusin',e=>{const t=e.target;if(t.dataset&&t.dataset.b!==undefined)t.value=S.budgets[t.dataset.b]||''});
document.addEventListener('focusout',e=>{const t=e.target;if(t.dataset&&t.dataset.b!==undefined){const v=S.budgets[t.dataset.b];t.value=v?peso(v):'';setTimeout(plan,60)}});

resetForm();show('home');
setTimeout(startup,500);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if(navigator.onLine&&(!S.ratesAt||Date.now()-new Date(S.ratesAt)>864e5))upd();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
