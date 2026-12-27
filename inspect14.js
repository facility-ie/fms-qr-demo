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
 function clear(){seq++;$('cases').replaceChildren();$('feedback').textContent=$('total').textContent='';stop();discard();$('raw').value='';message('');user=null;manager=false;$('work').hidden=true;$('records').replaceChildren();$('form').reset();$('save').textContent='';$('heading').textContent='巡檢工作台'}
 let seq=0
 const ref=p=>D.ref(db,p),read=async p=>(await D.get(ref(p))).val(),mk=(tag,text,parent)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
 const date14=t=>new Date(t).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})
 async function jpeg(file){
 if(!file)throw Error('請先拍攝或選取佐證照片。')
 const im=new Image(),url=URL.createObjectURL(file),c=document.createElement('canvas')
 try{
 im.src=url;await im.decode()
 for(let size of [1280,960,720,540,400]){
 const k=Math.min(1,size/Math.max(im.width,im.height))
 c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k))
 c.getContext('2d').drawImage(im,0,0,c.width,c.height)
 for(let q of [.82,.64,.48]){const data=c.toDataURL('image/jpeg',q);if(data.startsWith('data:image/jpeg;base64,/9j/')&&data.length<=120000)return data}
 }
 }catch{}finally{URL.revokeObjectURL(url);c.width=c.height=1}
 throw Error('影像無法處理，請改用 JPG 或 PNG。')
 }
 function preview(input,img){
 input.onchange=async()=>{img.hidden=true;img.removeAttribute('src');const f=input.files[0];if(!f)return
 try{const src=await jpeg(f);if(input.files[0]===f){img.src=src;img.hidden=false}}catch(e){if(input.files[0]===f){input.value='';alert(e.message)}}}
 }
 preview($('proof'),$('preview'))
 $('questions').onchange=()=>{$('proofBox').hidden=![...$('questions').querySelectorAll('select')].some(x=>x.value==='1')}
 function evidence(parent,path,label){
 const b=mk('button',label,parent);b.className='light';const im=mk('img','',parent);im.alt=label;im.hidden=true
 b.onclick=async()=>{if(im.src){im.hidden=!im.hidden;return}
 b.disabled=true;try{const s=await read('media14/'+path);if(!s?.startsWith('data:image/jpeg;base64,/9j/'))throw Error();im.src=s;im.hidden=false}catch{b.textContent='照片讀取失敗，點此重試'}finally{b.disabled=false}}
 }
 async function refresh(n){
 const turn=++seq,uid=user.uid,root=$('records'),box=$('cases')
 const [runs,flows,queue]=await Promise.all(['runs14','flow14','queue14'].map(p=>manager&&p==='queue14'?null:read(p+(manager||p==='queue14'?'':'/'+uid))))
 const rows=new Map()
 for(const [who,group] of Object.entries(manager?runs||{}:{[uid]:runs}))for(const [id,r] of Object.entries(group||{}))rows.set(who+'/'+id,{r,flow:(manager?flows?.[who]:flows)?.[id],own:who===uid})
 for(const [who,group] of Object.entries(queue||{}))for(const id in group){
 const path=who+'/'+id;if(!rows.has(path)){const [r,flow]=await Promise.all(['runs14','flow14'].map(p=>read(p+'/'+path)));if(r&&flow)rows.set(path,{r,flow,own:false})}}
 if(n!==epoch||seq!==turn)return
 root.replaceChildren();box.replaceChildren()
 let count=0,open=0
 for(const [path,{r,flow,own}] of [...rows].sort((a,b)=>b[1].r.at-a[1].r.at)){
 const title=date14(r.at)+' · '+r.device+' · '+r.result
 if((manager||own)&&count++<10){const item=mk('article',title,root);mk('p',r.note,item);const more=mk('details','',item);mk('summary','查看巡檢明細',more);Array.from(r.answers).forEach((v,i)=>mk('p',items[r.type][i]+' · '+['正常','異常','免查'][v],more))}
 if(r.result!=='異常')continue
 const history=[];for(let k=flow?.head;k&&k!=='-';k=flow.events[k].prev)history.unshift([k,flow.events[k]])
 const last=history.at(-1)?.[1].action,state=({指派:'改善中',回報:'待複核',退回:'退回改善',結案:'已結案'})[last]||'待指派'
 if(last!=='結案')open++
 const card=mk('details','',box);mk('summary',r.device+' · '+state,card)
 mk('small',date14(r.at)+' · '+path.slice(-6)+' · '+(own?'本人填報':manager?'技術員填報':'主管填報'),card)
 mk('p',items[r.type].filter((_,i)=>r.answers[i]==='1').join('、')+' ｜ '+r.note,card)
 evidence(card,path+'/before','查看異常照片')
 for(const [key,h] of history){
 const d=mk('article','',card);mk('strong',h.action+(h.due?'給現場技術員 · 期限 '+h.due:''),d);mk('div',h.note,d);mk('small',h.actor+' · '+date14(h.at),d)
 if(h.action==='回報')evidence(d,path+'/'+key,'查看改善照片')
 }
 const actions=manager?(!last?['指派']:last==='回報'?['結案','退回']:[]):['指派','退回'].includes(last)?['回報']:[]
 if(!actions.length)continue
 const form=mk('form','',card)
 let due,photo
 if(!last){due=mk('input','',mk('label','現場技術員（唯一測試人員） · 改善期限',form));due.type='date';due.required=true;due.min=new Date(Date.now()+28800000).toISOString().slice(0,10)}
 const note=mk('textarea','',mk('label',!last?'派工說明':manager?'複核意見':'改善內容',form));note.maxLength=160;note.required=true
 if(!manager){photo=mk('input','',mk('label','改善後照片（必填）',form));photo.type='file';photo.accept='image/*';photo.required=true;const im=mk('img','',form);im.hidden=true;preview(photo,im)}
 const buttons=actions.map(a=>{const b=mk('button',({指派:'指派給現場技術員',回報:'送主管複核',結案:'核准結案',退回:'退回改善'})[a],form);b.value=a;if(a==='退回')b.className='light';return b})
 const msg=mk('output','',form)
 form.onsubmit=async e=>{
 e.preventDefault();const action=e.submitter?.value
 if(!actions.includes(action)||!note.value.trim()){msg.textContent='請填寫說明並選擇操作';return}
 if(n!==epoch||turn!==seq||buttons[0].disabled)return
 buttons.forEach(b=>b.disabled=true);msg.textContent='儲存中…'
 const base='flow14/'+path,key=D.push(ref(base+'/events')).key
 const ev={action,prev:flow?.head||'-',actor:user.email,at:D.serverTimestamp(),note:note.value.trim()}
 const update={[base+'/events/'+key]:ev,[base+'/head']:key}
 if(due){ev.due=due.value;update['queue14/'+path]=true}
 try{
 if(photo)update['media14/'+path+'/'+key]=await jpeg(photo.files[0])
 if(n!==epoch||turn!==seq)return
 await D.update(D.ref(db),update)
 if(n!==epoch)return
 $('feedback').textContent=r.device+' 已完成'+action;msg.textContent='已儲存'
 await refresh(n).catch(()=>{msg.textContent='已儲存，請重新整理'})
 }catch(err){msg.textContent=err.message.startsWith('影像')?err.message:'未確認儲存，請更新案件再核對。';buttons.forEach(b=>b.disabled=false)}
 }
 }
 $('total').textContent='未結案 '+open+' 件 ｜ 全部 '+box.childElementCount+' 件'
 if(!count)root.textContent='尚無測試紀錄'
 if(!box.childElementCount)box.textContent='尚無異常案件'
 }
 $('sync').onclick=()=>{if(user)refresh(epoch).catch(()=>$('feedback').textContent='更新失敗，請檢查連線再試')}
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

const items={"FE": ["位置與標示、取用動線", "瓶身外觀、底座或掛鉤", "壓力表指針在綠區（無表 CO₂ 可免查）", "安全插梢與封條", "噴嘴、皮管及接頭", "藥劑效期與檢修環"], "WD": ["機台外觀與設備標示", "出水口及接水盤清洗", "漏水及管路外觀", "出水功能與控制面板", "濾心更換與維護紀錄", "消毒紀錄"]};
const video=document.querySelector('video'),button=$('camera'),message=s=>$('msg').textContent=s;let asset=null,revision=0;
let ticket=0,running=false
function stop(){
 ticket++;running=false;video.srcObject?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;video.hidden=true;button.textContent='開啟相機'
}
function reset(){stop();discard();$('raw').value='';$('save').textContent=''}
function result(r){
 reset()
 if(!r||r.error)return message(r?.error||'未讀到 QR Code，請靠近並避免反光。')
 const code=r.text.trim().toUpperCase()
 if(!/^[A-Z0-9]+(-[A-Z0-9]+)+$/.test(code)||code.length>48||code.startsWith('FE-'))return message('請掃描原始設備編號，不加 FE-。也可手動查詢。')
 $('raw').value=code;lookup(code)
}
button.onclick=async()=>{
 if(running){stop();return message('已停止掃碼。')}
 reset();const id=ticket;running=true;button.textContent='停止掃碼';message('請允許此網站使用相機。')
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw {name:'Unavailable'}
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
 if(ticket!==id){stream.getTracks().forEach(t=>t.stop());return}
 video.srcObject=stream;video.hidden=false;await video.play()
 if(ticket!==id)return
 message('請對準一張 QR Code，保持手機穩定。')
 const start=Date.now()
 while(id===ticket){
 if(Date.now()-start>45000)return result(null)
 const hit=await scan(video,true)
 if(ticket!==id)return
 if(hit)return result(hit)
 await new Promise(resolve=>setTimeout(resolve,180))
 }
 }catch(e){if(id!==ticket)return;stop();message(({NotAllowedError:'請在 Safari 網站設定允許相機，再重試。',NotFoundError:'找不到鏡頭，請改用相簿。',NotReadableError:'相機忙碌中，請關閉其他相機程式。',Unavailable:'請用 Safari 直接開啟掃碼頁。'})[e.name]||'掃碼中斷，請改用拍照。 '+e.name)}
}
$('photo').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value='';reset();const id=ticket,url=URL.createObjectURL(f),im=new Image()
 message('正在辨識…')
 try{im.src=url;await im.decode();const r=await scan(im);if(ticket===id)result(r)}
 catch{if(ticket===id)message('讀圖失敗，請改用 JPEG 或 PNG。')}finally{URL.revokeObjectURL(url)}
}
function pause(){if(running){stop();message('相機已關閉，可重新開啟。')}}
window.onpagehide=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()}

$('album').onchange=$('photo').onchange
function discard(){$('preview').removeAttribute('src');$('preview').hidden=$('proofBox').hidden=true;revision++;asset=null;$('panel').hidden=true;$('questions').replaceChildren();$('form').reset();for(const k of ['category','code','place','dates','warning'])$(k).textContent=''}
$('raw').oninput=()=>{stop();discard();message('');$('save').textContent=''}
$('lookup').onsubmit=e=>{e.preventDefault();lookup($('raw').value.trim().toUpperCase())}
async function lookup(code){
 stop();discard();$('save').textContent=''
 if(!user||!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(code)||code.length>48||code.startsWith('FE-'))return message('請使用原始 QR 編號，不加 FE-')
 const rev=revision;message('查詢設備中…')
 try{
 const a=(await D.get(D.ref(db,'catalog13/'+code))).val()
 if(rev!==revision)return
 if(!a||!items[a.type])return message('查無可巡檢設備，請核對編號與使用狀態。')
 asset={...a,code,key:D.push(D.ref(db,'runs14/'+user.uid)).key}
 $('category').textContent=(a.type==='FE'?'滅火器':'飲水機')+' · 每月巡檢'
 $('code').textContent=code;$('place').textContent=a.place
 $('warning').textContent='原主檔狀態 · '+a.state+(a.state==='異常'?'（須另行追蹤）':'')
 $('dates').textContent=a.type==='FE'?'下次檢驗日 '+a.next+' ｜ 藥劑效期 '+a.expiry:'壓力桶與 SGS 暫緩維護'
 items[a.type].forEach((name,i)=>{const l=document.createElement('label');l.textContent=a.type+'-0'+(a.type==='WD'&&i===5?8:i+1)+' '+name
 const s=document.createElement('select');s.required=true;s.add(new Option('請選擇',''));s.add(new Option('正常','0'));s.add(new Option('異常','1'));if(i===2&&a.na)s.add(new Option('免查','2'));s.onchange=()=>s.classList.toggle('bad',s.value==='1');l.append(s);$('questions').append(l)})
 $('panel').hidden=false;$('send').disabled=false;message('已找到 '+code+'，請核對位置。');$('panel').scrollIntoView({block:'start'})
 }catch{if(rev===revision)message('設備讀取失敗，請確認連線與登入權限。')}
}
$('form').onsubmit=async e=>{
 e.preventDefault();if(!asset||!user||$('send').disabled)return
 const rev=revision,n=epoch,{key,type,code}=asset,answers=[...$('questions').querySelectorAll('select')].map(x=>x.value).join(''),note=$('note').value.trim(),result=answers.includes('1')?'異常':'正常'
 if(answers.length!==6||result==='異常'&&!note){$('save').textContent='請完成六項檢查並填寫異常說明';$('note').focus();return}
 $('send').disabled=true;$('save').textContent='儲存中…'
 try{const path=user.uid+'/'+key,patch={['runs14/'+path]:{at:D.serverTimestamp(),device:code,type,answers,result,note}}
 if(result==='異常'){
 try{patch['media14/'+path+'/before']=await jpeg($('proof').files[0])}catch(err){if(rev===revision){$('send').disabled=false;$('save').textContent=err.message}return}}
 if(n!==epoch||rev!==revision)return
 await D.update(D.ref(db),patch)
 if(n!==epoch)return
 if(rev===revision){discard();message('');$('save').textContent=code+' 已存入 DEMO · '+result}
 await refresh(n).catch(()=>{if(n===epoch)$('save').textContent='已存入 DEMO，請重新整理紀錄'})
 }catch{if(rev===revision){$('send').disabled=false;$('save').textContent='儲存未確認，請核對紀錄後再試。'}}
}
}
start().catch(e=>status.textContent='載入失敗，請重新整理。 '+(e.code||'INIT'))
