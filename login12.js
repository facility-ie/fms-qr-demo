const $=id=>document.getElementById(id)
const status=$('status'),login=$('login'),logout=$('logout')
if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)$('mode').textContent='主畫面獨立模式'
const prefix='https://www.gstatic.com/firebasejs/13.5.1/firebase-'
let epoch=0
async function start(){
 const [{initializeApp},A,D,{default:config}]=await Promise.all(['app','auth','database'].map(k=>import(prefix+k+'.js')).concat(import('./config12.js')))
 const app=initializeApp(config), auth=A.getAuth(app), db=D.getDatabase(app)
 const provider=new A.GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 let user,manager=false
 function clear(){user=null;manager=false;$('work').hidden=true;$('records').replaceChildren();$('form').reset();$('save').textContent='';$('heading').textContent='巡檢工作台'}
 async function refresh(n){
 const path=manager?'checks':'checks/'+user.uid
 const s=await D.get(manager?D.ref(db,path):D.query(D.ref(db,path),D.orderByChild('at'),D.limitToLast(10)))
 if(n!==epoch)return
 const rows=manager?Object.values(s.val()||{}).flatMap(group=>Object.values(group)):Object.values(s.val()||{})
 const root=$('records');root.replaceChildren()
 if(!rows.length)root.textContent='尚無測試紀錄'
 for(const r of rows.sort((x,y)=>y.at-x.at).slice(0,10)){const item=document.createElement('article');item.textContent=[new Date(r.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}),r.device,r.result,r.note].join(' · ');root.append(item)}
 }
 async function permitted(role){
 try{await D.get(D.ref(db,'roles/'+role));return true}catch(e){if(/permission.denied/i.test(e.code+' '+e.message))return false;throw e}
 }
 A.onAuthStateChanged(auth,async u=>{
 const n=++epoch;clear();login.hidden=!!u;logout.hidden=!u;login.disabled=false
 if(!u){status.textContent='請使用已授權的 Google 帳戶登入。';return}
 status.textContent='正在核對權限…'
 try{
 const admin=await permitted('manager'),allowed=admin||await permitted('tech')
 if(n!==epoch)return
 if(!allowed){status.textContent='此帳戶尚未獲授權，請登出後更換帳戶。';return}
 manager=admin;user=u;status.textContent=u.email;$('heading').textContent=manager?'主管工作台':'現場技術員工作台';$('history').textContent=manager?'全部人員最近巡檢':'本人最近巡檢'
 $('work').hidden=false;$('send').disabled=false;await refresh(n)
 }catch(e){if(n===epoch){clear();status.textContent='權限檢查未完成，請再次登入。 '+(e.code||'NETWORK')}}
 })
 login.onclick=async()=>{login.disabled=true;status.textContent='請在 Google 視窗選擇帳戶…'
 try{await A.signInWithPopup(auth,provider)}catch(e){status.textContent=e.code==='auth/popup-blocked'?'請允許本網站開啟登入視窗，再重試。':'登入尚未完成，請重試。 '+e.code}finally{login.disabled=false}}
 logout.onclick=async()=>{epoch++;clear();await A.signOut(auth)}
 $('form').onsubmit=async e=>{e.preventDefault();if(!user||$('send').disabled)return
 const n=epoch, note=$('note').value.trim(),result=$('result').value
 if(result==='異常'&&!note){$('save').textContent='請填寫異常說明';return}
 $('send').disabled=true;$('save').textContent='儲存中…'
 try{await D.set(D.push(D.ref(db,'checks/'+user.uid)),{at:D.serverTimestamp(),device:$('device').value,result,note});if(n!==epoch)return;$('save').textContent='已儲存於獨立 DEMO';$('form').reset();await refresh(n).catch(()=>{if(n===epoch)$('save').textContent='已儲存，請重新整理紀錄'})}
 catch(e){if(n===epoch)$('save').textContent='儲存失敗 '+e.code}finally{if(n===epoch)$('send').disabled=false}}
}
start().catch(e=>status.textContent='登入服務未載入，請檢查網路並重新整理。 '+(e.code||'INIT'))
