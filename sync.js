import {db,ADMIN,login,watch,doc,setDoc,getDoc,onSnapshot,collection} from "./fb.js";
import {config} from "./firebase-config.js";
if(config.apiKey==="PASTE")throw new Error("Firebase config not set; running offline");
const gate=document.createElement('div');
gate.style.cssText='position:fixed;inset:0;z-index:8;background:var(--bg);padding:30vh 24px;text-align:center';
const note=document.createElement('p'),btn=document.createElement('button');
btn.textContent='Google দিয়ে লগইন';btn.onclick=login;gate.append(note,btn);document.body.append(gate);

const local=store;
store=(k,v)=>{
 if(!['bills','pays'].includes(k))return local(k,v);
 const old=new Map(load(k,[]).map(x=>[x.id,JSON.stringify(x)]));
 v.filter(x=>old.get(x.id)!==JSON.stringify(x)).forEach(x=>setDoc(doc(db,k,String(x.id)),x).catch(()=>alert('Server-e save holo na')));
 return local(k,v);
};

let subs=[];
const stop=()=>{subs.forEach(f=>f());subs=[]};
function start(){
 if(subs.length)return;
 subs=['bills','pays'].map(k=>onSnapshot(collection(db,k),s=>{
  const a=s.docs.map(d=>d.data()).sort((x,y)=>x.id-y.id);
  local(k,a);if(k==='bills')bills=a;history();suggest();
 }));
}
watch(async u=>{
 stop();gate.hidden=false;
 if(!u)return;
 btn.hidden=true;
 if(u.email===ADMIN){gate.hidden=true;start();return}
 const me=doc(db,'users',u.uid);
 if(!(await getDoc(me)).exists())await setDoc(me,{name:u.displayName||'',email:u.email,ok:false});
 onSnapshot(me,s=>{
  const ok=s.data()?.ok===true;gate.hidden=ok;
  note.textContent='Admin-er permission-er jonno opekkha korun';
  ok?start():stop();
 });
});

const list=document.createElement('datalist');list.id='cl';document.body.append(list);
function suggest(){
 const names=new Set(bills.filter(b=>b.cname).map(b=>b.cname+(b.cphone?' | '+b.cphone:'')));
 list.replaceChildren(...[...names].map(n=>new Option(n,n)));
}
$('cname').addEventListener('input',()=>{
 const [n,p]=$('cname').value.split(' | ');
 if(p){$('cname').value=n;$('cphone').value=p;draw()}
});
suggest();
