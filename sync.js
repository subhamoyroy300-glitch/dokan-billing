import {db,ADMIN,login,watch,doc,setDoc,getDoc,deleteDoc,onSnapshot,collection} from "./fb.js";
import {config} from "./firebase-config.js";
if(config.apiKey==="PASTE")throw new Error("Firebase config not set; running offline");
const gate=document.createElement('div');
gate.style.cssText='position:fixed;inset:0;z-index:8;background:var(--bg);padding:30vh 24px;text-align:center';
const note=document.createElement('p'),btn=document.createElement('button');
btn.className='pri';btn.style.width='100%';btn.textContent=t('login');btn.onclick=login;gate.append(note,btn);document.body.append(gate);

const local=store;
store=(k,v)=>{
 if(!['bills','pays'].includes(k))return local(k,v);
 const before=load(k,[]),old=new Map(before.map(x=>[x.id,JSON.stringify(x)])),now=new Set(v.map(x=>String(x.id)));
 const fail=e=>toast('Server: '+t('saveFail')+' ('+(e.code||e.message)+')',false);
 v.filter(x=>old.get(x.id)!==JSON.stringify(x)).forEach(x=>setDoc(doc(db,k,String(x.id)),x).catch(fail));
 before.filter(x=>!now.has(String(x.id))).forEach(x=>deleteDoc(doc(db,k,String(x.id))).catch(fail));
 return local(k,v);
};

let subs=[];
const stop=()=>{subs.forEach(f=>f());subs=[]};
function start(){
 if(subs.length)return;
 subs=['bills','pays'].map(k=>onSnapshot(collection(db,k),s=>{
  const a=s.docs.map(d=>d.data()).sort((x,y)=>x.id-y.id);
  local(k,a);if(k==='bills')bills=a;history();
 }));
}
watch(async u=>{
 stop();gate.hidden=false;window.ROLE=null;window.ME=u?.email||null;
 if(!u){btn.hidden=false;note.textContent='';return}
 btn.hidden=true;
 if(u.email===ADMIN){window.ROLE='admin';gate.hidden=true;head();start();return}
 window.ROLE='staff';head();
 const me=doc(db,'users',u.uid);
 if(!(await getDoc(me)).exists())await setDoc(me,{name:u.displayName||'',email:u.email,ok:false});
 onSnapshot(me,s=>{
  const ok=s.data()?.ok===true;gate.hidden=ok;
  note.textContent=t('wait')+' ('+u.email+')';
  ok?start():stop();
 });
});
