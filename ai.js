// Free Gemini AI (Firebase AI Logic, Gemini Developer API free tier) — kotha theke bill bojha
import {config} from "./firebase-config.js";
const V="12.4.0";
let model=null,tried=false,bad=false;
const MODELS=["gemini-2.5-flash","gemini-flash-latest","gemini-2.5-flash-lite"];
async function getModel(i=0){
 const {initializeApp,getApps}=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
 const {getAI,getGenerativeModel,GoogleAIBackend}=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
 const app=getApps().find(a=>a.name==="ai")||initializeApp(config,"ai");
 if(config.recaptchaKey){try{const {initializeAppCheck,ReCaptchaV3Provider}=await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`);initializeAppCheck(app,{provider:new ReCaptchaV3Provider(config.recaptchaKey),isTokenAutoRefreshEnabled:true})}catch(e){}}
 const ai=getAI(app,{backend:new GoogleAIBackend()});
 const name=localStorage.getItem("aiModel")||MODELS[i];
 return {name,m:getGenerativeModel(ai,{model:name,generationConfig:{responseMimeType:"application/json",temperature:0}})};
}
const RULES=`তুমি একটা ভারতীয় মুদি/সাধারণ দোকানের বিলিং সহকারী। দোকানদার বাংলায় (কখনো ইংরেজি/হিন্দি মিশিয়ে) মুখে যা বলেছে সেটা থেকে বিল বানাও।
শুধু এই JSON দাও, আর কিছু না:
{"name":string|null,"phone":string|null,"items":[{"name":string,"qty":number,"unit":string|null,"rate":number|null,"amount":number|null}],"discount":number|null,"paid":number|null,"paidFull":boolean,"due":number|null,"allDue":boolean,"mode":"cash"|"upi"|null,"action":"save"|"print"|"whatsapp"|null}
নিয়ম:
- name: কাস্টমারের নাম (শুধু নাম, "বাবু/দা" বাদ দিও না)। phone: ১০ সংখ্যার মোবাইল, বাংলা/কথার সংখ্যা ইংরেজি অঙ্কে।
- items: প্রতিটা জিনিস। "৫ কেজি ৬০ টাকা" মানে qty 5, rate 60 (প্রতি কেজি)। "৫ কেজি মোট ২০০" বা "৫ কেজি ২০০ টাকার" মানে amount 200। "২০ টাকার বিস্কুট" মানে qty 1, rate 20। দাম না বললে rate null।
- জিনিসের নাম দোকানের দামের তালিকার সঙ্গে মিললে তালিকার নামটাই লেখো।
- paid: কত টাকা জমা/দিল। "পুরো টাকা দিল" হলে paidFull true। "বাকি/ধার ১০০" হলে due 100। "পুরো ধার/সব বাকি" হলে allDue true।
- mode: নগদ/ক্যাশ হলে cash; UPI/ফোন পে/গুগল পে/পেটিএম/অনলাইন হলে upi।
- action: শেষে "সেভ" বললে save, "প্রিন্ট" বললে print, "হোয়াটসঅ্যাপ" বললে whatsapp।
- বাংলা সংখ্যা ও কথায় বলা সংখ্যা (দেড়, আড়াই, সাড়ে তিন, একশো আশি) ঠিক অঙ্কে লেখো। যা বলেনি সেটা null।`;
window.aiParse=async(text,ctx)=>{
 if(bad)return null;
 for(let i=0;i<MODELS.length;i++){
  try{
   if(!model||tried&&!model.ok)model=await getModel(i);
   const prompt=`${RULES}\n\nদোকানের দামের তালিকা: ${JSON.stringify(ctx.prices||[]).slice(0,1500)}\nপুরনো কাস্টমার: ${JSON.stringify(ctx.customers||[]).slice(0,1500)}\n\nদোকানদার বলেছে: "${text}"`;
   const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),12000);
   const r=await model.m.generateContent(prompt,{signal:ctl.signal});clearTimeout(to);
   let s=r.response.text().trim().replace(/^```(json)?|```$/g,"");
   const o=JSON.parse(s);model.ok=true;tried=true;localStorage.setItem("aiModel",model.name);return o;
  }catch(e){
   const msg=String(e&&(e.message||e));window.aiErr=msg;
   if(/not.?found|404|not supported/i.test(msg)&&!localStorage.getItem("aiModel")){model=null;continue}
   if(/not.?found|404/i.test(msg)){localStorage.removeItem("aiModel");model=null;continue}
   if(/API.*(not been used|disabled)|PERMISSION|403|app.?check|ailogic/i.test(msg))bad=true;
   return null;
  }
 }
 return null;
};
window.aiReady=true;
