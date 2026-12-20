import {db,ADMIN,SUPPORT,login,logout,watch,doc,setDoc,getDoc,deleteDoc,onSnapshot,collection} from "./fb.js";
import {config} from "./firebase-config.js";
if(config.apiKey==="PASTE")throw new Error("Firebase config not set; running offline");

// ---------- login / waiting screen ----------
const gate=document.createElement('div');gate.id='gate';
gate.innerHTML=`<div class="gbox"><div class="glogo">🧾</div><h2 class="gtitle"></h2><p class="gmsg m"></p><div class="gacts"></div></div>`;
document.body.append(gate);
const G=s=>gate.querySelector(s);
function screen(title,msg,buttons){G('.gtitle').textContent=title;G('.gmsg').textContent=msg;G('.gacts').replaceChildren(...buttons);gate.hidden=false}
const B=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;b.className=cls;b.onclick=fn;return b};
const contact=email=>B('💬 '+t('contactUs'),'wa',()=>window.open(`https://wa.me/${SUPPORT}?text=${encodeURIComponent(t('activateMsg')+'\n'+email)}`,'_blank'));
const out=()=>B(t('logout'),'ghost',()=>logout());
const retry=()=>B('🔄 '+(t('retry')),'gold',()=>location.reload());
const why=(e,email)=>`${email||''}\n⚠️ ${e&&(e.code||'')} ${e&&(e.message||e)}`.trim();
window.appLogout=()=>logout();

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

let accUnsub=null;
watch(async u=>{
 stop();if(accUnsub){accUnsub();accUnsub=null}
 window.ROLE=null;window.ME=u?.email||null;window.UNTIL=null;uid=u?.uid||null;
 if(!u){screen(t('appName'),t('loginMsg'),[B(t('login'),'pri',login)]);return}
 // ek phone-e onno account login korle ager dokaner data muche dao
 if(load('uid',null)!==u.uid){local('bills',[]);local('pays',[]);bills=[];local('uid',u.uid);history()}
 window.ROLE='owner';head();
 screen(t('appName'),t('checking'),[]);
 const me=doc(db,'accounts',u.uid);
 try{
  if(!(await getDoc(me)).exists())await setDoc(me,{name:u.displayName||'',email:u.email,ok:false,created:Date.now()});
 }catch(e){screen(t('accOff'),why(e,u.email),[retry(),contact(u.email),out()]);return}
 accUnsub=onSnapshot(me,s=>{
  const a=s.data()||{},isAdmin=u.email===ADMIN,valid=isAdmin||(a.ok===true&&(!a.until||a.until>Date.now()));
  window.UNTIL=isAdmin?0:(a.until||0);head();
  if(valid){gate.hidden=true;start();return}
  stop();
  if(a.ok===true&&a.until&&a.until<=Date.now())screen(t('expired'),`${t('expiredOn')} ${new Date(a.until).toLocaleDateString('en-IN')} · ${u.email}`,[contact(u.email),out()]);
  else if(a.ok===false&&a.off)screen(t('accOff'),u.email+'\n'+t('offMsg'),[contact(u.email),out()]);
  else screen(t('waitAcc'),`${u.email}\n${t('waitAccMsg')}`,[contact(u.email),out()]);
 },e=>screen(t('accOff'),why(e,u.email),[retry(),contact(u.email),out()]));
});
