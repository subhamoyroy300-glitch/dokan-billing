import {db,ADMIN,SUPPORT,login,logout,watch,doc,setDoc,getDoc,deleteDoc,onSnapshot,collection} from "./fb.js";
import {config} from "./firebase-config.js";
if(config.apiKey==="PASTE")throw new Error("Firebase config not set; running offline");
const ALL={bill:true,khata:true,report:true,voice:true},TRIAL=7*864e5;let PAYREQ=null;
window.FEATS={};window.PLANS={m:99,y:999,l:2999};

// ---------- login / recharge screen ----------
const gate=document.createElement('div');gate.id='gate';
gate.innerHTML=`<div class="gbox"><div class="glogo">🧾</div><h2 class="gtitle"></h2><p class="gmsg m"></p><div class="gplans"></div><div class="gacts"></div></div>`;
document.body.append(gate);
const G=s=>gate.querySelector(s);
const B=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;b.className=cls;b.onclick=fn;return b};
function screen(title,msg,buttons,plans){G('.gtitle').textContent=title;G('.gmsg').textContent=msg;G('.gacts').replaceChildren(...buttons);G('.gplans').replaceChildren();if(plans)renderPlans(G('.gplans'));gate.hidden=false}
const contact=email=>B('💬 '+t('contactUs'),'wa',()=>window.open(`https://wa.me/${SUPPORT}?text=${encodeURIComponent(t('activateMsg')+'\n'+email)}`,'_blank'));
const out=()=>B(t('logout'),'ghost',()=>logout());
const retry=()=>B('🔄 '+t('retry'),'gold',()=>location.reload());
const why=(e,email)=>`${email||''}\n⚠️ ${e&&(e.code||'')} ${e&&(e.message||e)}`.trim();
window.appLogout=()=>logout();

// Plan beche admin-er UPI-te taka, tarpor WhatsApp-e janano
let ACC={};
function prices(){const p={...window.PLANS,...(ACC.price||{})};return[['m',t('plan1m')],['y',t('plan1y')],['l',t('planLife')]].map(([k,l])=>({k,l,a:+p[k]||0})).filter(x=>x.a>0)}
function renderPlans(box){
 const list=prices();let pick=list[1]||list[0];
 const draw=()=>{
  const row=document.createElement('div');row.className='plans';
  list.forEach(p=>{const b=B(`${p.l}\n₹${p.a}`,'plan'+(p===pick?' on':''),()=>{pick=p;draw()});row.append(b)});
  const kids=[row];
  const upi=(window.PLANS.upi||'').trim();
  if(pick&&/^[\w.\-]+@[\w.\-]+$/.test(upi)){
   const u=`upi://pay?pa=${upi}&pn=${encodeURIComponent(window.PLANS.name||'Dokan Billing')}&am=${pick.a}.00&cu=INR&tn=${encodeURIComponent('Dokan Billing '+pick.k)}`;
   const q=typeof qrCanvas==='function'&&qrCanvas(u,360);
   const w=document.createElement('div');w.className='payqr';
   if(q)w.append(q);
   const cap=document.createElement('b');cap.textContent=`📱 ${t('scanPay')} ₹${pick.a}`;w.append(cap);
   const open=B(t('payApp'),'pri',()=>{location.href=u});
   kids.push(w,open);
  }
  if(PAYREQ){const d=document.createElement('div');d.className='payok';d.textContent=`✅ ${t('payWait')}\n${PAYREQ.label} — ₹${PAYREQ.amt}${PAYREQ.utr?' · UTR '+PAYREQ.utr:''}`;kids.push(d)}
  const utr=document.createElement('input');utr.className='utr';utr.inputMode='numeric';utr.placeholder=t('utrPh');utr.maxLength=22;kids.push(utr);
  kids.push(B('✅ '+t('paidTell'),'wa',async e=>{
   if(!pick||!uid)return;const btn=e.target;btn.disabled=true;
   const r={k:pick.k,label:pick.l,amt:pick.a,utr:utr.value.replace(/\s/g,'').slice(0,22),email:window.ME||'',name:ACC.name||'',at:Date.now()};
   try{await setDoc(doc(db,'payreq',uid),r);toast('✅ '+t('paySent'))}catch(er){toast('⚠️ '+(er.code||er.message),false);btn.disabled=false}
  }));
  kids.push(B('💬 '+t('waToo'),'ghost',()=>window.open(`https://wa.me/${SUPPORT}?text=${encodeURIComponent(`${t('paidMsg')}\n${t('plan')}: ${pick?pick.l:''} — ₹${pick?pick.a:''}\nGmail: ${window.ME||''}\nUTR: ${utr.value}`)}`,'_blank')));
  box.replaceChildren(...kids);
 };
 draw();
}
window.renderPlans=renderPlans;

// ---------- per-shop storage ----------
let uid=null;
const path=k=>['shops',uid,k];
const local=store;
store=(k,v)=>{
 if(!['bills','pays'].includes(k)||!uid)return local(k,v);
 const before=load(k,[]),old=new Map(before.map(x=>[x.id,JSON.stringify(x)])),now=new Set(v.map(x=>String(x.id)));
 const fail=e=>toast('Server: '+t('saveFail')+' ('+(e.code||e.message)+')',false);
 v.filter(x=>old.get(x.id)!==JSON.stringify(x)).forEach(x=>setDoc(doc(db,...path(k),String(x.id)),x).catch(fail));
 before.filter(x=>!now.has(String(x.id))).forEach(x=>deleteDoc(doc(db,...path(k),String(x.id))).catch(fail));
 return local(k,v);
};
let subs=[];
const stop=()=>{subs.forEach(f=>f());subs=[]};
function start(){
 if(subs.length)return;
 subs=['bills','pays'].map(k=>onSnapshot(collection(db,...path(k)),s=>{
  const a=s.docs.map(d=>d.data()).sort((x,y)=>x.id-y.id);
  local(k,a);if(k==='bills')bills=a;history();
 },e=>{stop();screen(t('accOff'),why(e,window.ME),[retry(),contact(window.ME||''),out()])}));
}

let accUnsub=null,planUnsub=null,payUnsub=null;
const bar=document.createElement('div');bar.id='trialbar';bar.hidden=true;const hd=document.querySelector('header');hd?hd.after(bar):document.body.prepend(bar);
bar.onclick=()=>{if(window.show){show('set');setTimeout(()=>document.getElementById('rechb')?.click(),80)}};
function trialBar(a,valid){const left=a.until?Math.ceil((a.until-Date.now())/864e5):null;bar.hidden=!(valid&&left!=null&&(a.trial||left<=5));if(!bar.hidden)bar.textContent=(a.trial?'🎁 '+t('trialOn'):'⏳ '+t('validTill'))+` · ${left} ${t('daysLeft')} — ${t('recharge')} ›`}
let last=null;function regate(){if(last)last()}
watch(async u=>{
 stop();if(accUnsub){accUnsub();accUnsub=null}if(planUnsub){planUnsub();planUnsub=null}if(payUnsub){payUnsub();payUnsub=null}PAYREQ=null;bar.hidden=true;
 window.ROLE=null;window.ME=u?.email||null;window.UNTIL=null;window.FEATS={};uid=u?.uid||null;
 if(!u){screen(t('appName'),t('loginMsg'),[B(t('login'),'pri',login)]);return}
 if(load('uid',null)!==u.uid){local('bills',[]);local('pays',[]);bills=[];local('uid',u.uid);history()}
 window.ROLE='owner';head();
 screen(t('appName'),t('checking'),[]);
 planUnsub=onSnapshot(doc(db,'meta','plans'),s=>{window.PLANS={...window.PLANS,...(s.data()||{})}},()=>{});
 const me=doc(db,'accounts',u.uid);
 try{
  if(!(await getDoc(me)).exists()){const now=Date.now();await setDoc(me,{name:u.displayName||'',email:u.email,ok:true,trial:true,until:now+TRIAL,feats:{...ALL},created:now})}
 }catch(e){screen(t('accOff'),why(e,u.email),[retry(),contact(u.email),out()]);return}
 payUnsub=onSnapshot(doc(db,'payreq',u.uid),s=>{PAYREQ=s.exists()?s.data():null;regate();const sp=document.getElementById('setplans');if(sp&&sp.children.length)renderPlans(sp)},()=>{});
 accUnsub=onSnapshot(me,s=>{
  const a=ACC=s.data()||{},isAdmin=u.email===ADMIN,valid=isAdmin||(a.ok===true&&(!a.until||a.until>Date.now()));
  window.UNTIL=isAdmin?0:(a.until||0);
  window.FEATS=isAdmin?{...ALL}:(a.feats||(a.ok?{...ALL}:{}));
  head();if(window.applyLocks)applyLocks();trialBar(a,valid);
  if(valid){last=null;gate.hidden=true;start();return}
  stop();
  (last=()=>{
  if(a.ok===true&&a.until&&a.until<=Date.now())screen(a.trial?t('trialEnd'):t('expired'),`${t('expiredOn')} ${new Date(a.until).toLocaleDateString('en-IN')} · ${u.email}\n${t('rechargeMsg')}`,[out()],true);
  else if(a.ok===false&&a.off)screen(t('accOff'),u.email+'\n'+t('offMsg'),[contact(u.email),out()]);
  else screen(t('waitAcc'),`${u.email}\n${t('rechargeMsg')}`,[out()],true);
  })();
 },e=>screen(t('accOff'),why(e,u.email),[retry(),contact(u.email),out()]));
});
