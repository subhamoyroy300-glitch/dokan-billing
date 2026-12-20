import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeFirestore,persistentLocalCache} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
export * from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {config,ADMIN,SUPPORT} from "./firebase-config.js";
const app=initializeApp(config),auth=getAuth(app);
export const db=initializeFirestore(app,{localCache:persistentLocalCache()});
export {ADMIN,SUPPORT};
export const logout=()=>signOut(auth);
let busy=false;
export const login=async()=>{
 if(busy)return;busy=true;
 const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
 try{await signInWithPopup(auth,p)}
 catch(e){
  if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/web-storage-unsupported'].includes(e.code))return signInWithRedirect(auth,p);
  if(!['auth/cancelled-popup-request','auth/popup-closed-by-user'].includes(e.code))alert('Login holo na: '+e.code);
 }finally{busy=false}
};
export const watch=f=>onAuthStateChanged(auth,f);
