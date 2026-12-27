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
 function clear(){clear15();seq++;$('cases').replaceChildren();$('feedback').textContent=$('total').textContent='';stop();discard();$('raw').value='';message('');user=null;manager=false;$('work').hidden=true;$('records').replaceChildren();$('form').reset();$('save').textContent='';$('heading').textContent='巡檢工作台'}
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
 b.disabled=true;try{const s=await read('media15/'+path);if(!s?.startsWith('data:image/jpeg;base64,/9j/'))throw Error();im.src=s;im.hidden=false}catch{b.textContent='照片讀取失敗，點此重試'}finally{b.disabled=false}}
 }
 async function refresh(n){
 const turn=++seq,uid=user.uid,root=$('records'),box=$('cases')
 const [runs,flows,queue]=await Promise.all(['runs15','flow15','queue15'].map(p=>manager&&p==='queue15'?null:read(p+(manager||p==='queue15'?'':'/'+uid))))
 const rows=new Map()
 for(const [who,group] of Object.entries(manager?runs||{}:{[uid]:runs}))for(const [id,r] of Object.entries(group||{}))rows.set(who+'/'+id,{r,flow:(manager?flows?.[who]:flows)?.[id],own:who===uid})
 for(const [who,group] of Object.entries(queue||{}))for(const id in group){
 const path=who+'/'+id;if(!rows.has(path)){const [r,flow]=await Promise.all(['runs15','flow15'].map(p=>read(p+'/'+path)));if(r&&flow)rows.set(path,{r,flow,own:false})}}
 if(n!==epoch||seq!==turn)return
 root.replaceChildren();box.replaceChildren()
 let count=0,open=0
 for(const [path,{r,flow,own}] of [...rows].sort((a,b)=>b[1].r.at-a[1].r.at)){
 const title=date14(r.at)+' · '+r.device+' · '+r.result
 if((manager||own)&&count++<10){const item=mk('article',title,root);mk('p',r.note,item);const more=mk('details','',item);mk('summary','查看巡檢明細',more);mk('p','G17-15 回執 '+path.split('/')[1],more);Array.from(r.answers).forEach((v,i)=>mk('p',items[r.type][i]+' · '+['正常','異常','免查'][v],more))}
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
 const base='flow15/'+path,key=D.push(ref(base+'/events')).key
 const ev={action,prev:flow?.head||'-',actor:user.email,at:D.serverTimestamp(),note:note.value.trim()}
 const update={[base+'/events/'+key]:ev,[base+'/head']:key}
 if(due){ev.due=due.value;update['queue15/'+path]=true}
 try{
 if(photo)update['media15/'+path+'/'+key]=await jpeg(photo.files[0])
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
 const names={T:'現場技術員',M:'主管',U:'待分派'},types={FE:'滅火器',WD:'飲水機',HY:'消防栓'}
 let roster={},done={},period='',online=false,offset=0,refreshTicket=0
 const month=()=>new Date(Date.now()+offset+28800000).toISOString().slice(0,7)
 const myRole=()=>manager?'M':'T'
 const ok=code=>online&&month()===period&&roster[code]?.owner===myRole()&&!done[code]
 const report=t=>$('result15').textContent=t
 function clear15(){
 refreshTicket++;roster={};done={};period=''
 for(const id of ['taskList','counts','result15','receipt','month'])$(id).replaceChildren()
 $('setup').hidden=$('admin').hidden=true;$('codes').value='';$('find').value='';$('who').value='mine';$('kind').value='';$('stage').value=''
 }
 D.onValue(ref('.info/serverTimeOffset'),v=>offset=v.val()||0)
 D.onValue(ref('.info/connected'),v=>{
 online=v.val()===true;$('network').textContent=online?'已連線 · Firebase DEMO':'離線或連線中，請勿重複送出'
 if(user&&online)sync15()
 })
 function draw15(){
 const all=Object.keys(roster).sort((a,b)=>a.localeCompare(b,'zh-TW',{numeric:true})),todo=all.filter(c=>!done[c]),mine=todo.filter(c=>roster[c].owner===myRole())
 $('month').textContent=period+' 月度巡檢'
 $('counts').textContent='我的待辦 '+mine.length+' ｜ 全部 '+all.length+' ｜ 已檢 '+(all.length-todo.length)+' ｜ 待分派 '+todo.filter(c=>roster[c].owner==='U').length
 $('admin').hidden=!manager;$('setup').hidden=!manager||!!all.length
 const k=$('kind').value,w=$('who').value,f=$('find').value.trim().toUpperCase(),s=$('stage').value
 const show=all.filter(c=>(!k||roster[c].type===k)&&(!w||roster[c].owner===(w==='mine'?myRole():w))&&c.includes(f)&&(!s||!!done[c]===(s==='done')))
 $('shown').textContent='符合 '+show.length+' 台'
 const div=$('taskList');div.replaceChildren()
 for(const c of show){
 const a=roster[c],line=mk('label','',div);line.className='task'
 if(manager&&!done[c]){const cb=mk('input','',line);cb.type='checkbox';cb.value=c;cb.setAttribute('aria-label','選取 '+c)}
 const desc=mk('span',c,line);mk('small',types[a.type]+' · '+names[a.owner]+(done[c]?' · 已檢 '+done[c].slice(-6):' · 待檢'),desc)
 if(ok(c)){const go=mk('button','巡檢',line);go.type='button';go.onclick=e=>{e.preventDefault();$('raw').value=c;lookup(c)}}
 }
 if(!show.length)div.textContent='目前沒有符合的設備'
 }
 for(const id of ['who','kind','stage','find'])$(id).oninput=draw15
 $('all15').onclick=()=>{const list=[...$('taskList').querySelectorAll('input')],b=list.some(x=>!x.checked);list.forEach(x=>x.checked=b)}
 async function load15(n){
 const t=++refreshTicket,p=month()
 const [a,b]=await Promise.all([read('roster15'),read('done15/'+p)])
 if(n!==epoch||t!==refreshTicket)return
 roster=a||{};done=b||{};period=p;draw15()
 if(asset&&!ok(asset.code)){$('send').disabled=true;message('任務狀態已改變，請重新查詢。')}
 }
 async function sync15(){
 if(!user||!online)return
 const n=epoch
 try{await load15(n);if(n!==epoch)return;await refresh(n);if(n===epoch)$('last').textContent='最近更新 '+date14(Date.now()+offset)}
 catch{if(n===epoch)report('同步失敗，請確認網路並更新。')}
 }
 $('sync').onclick=$('sync15').onclick=sync15
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user&&!asset&&!document.querySelector('#cases details[open],#taskList input:checked'))sync15()})
 setInterval(()=>{if(user&&online&&month()!==period&&!document.hidden)sync15()},60000)
 async function store15(changes){
 const n=epoch;if(!manager||!online||!Object.keys(changes).length)return
 $('allocate').disabled=$('create').disabled=true
 try{await D.update(ref('roster15'),changes);if(n!==epoch)return;await load15(n);if(n===epoch)report('雲端已確認 '+Object.keys(changes).length+' 台設備分工')}
 catch{if(n===epoch)report('分工未確認，請重新整理核對。')}
 finally{$('allocate').disabled=$('create').disabled=false}
 }
 $('create').onclick=async()=>{
 if(!manager||Object.keys(roster).length)return
 const a={}
 for(const row of $('codes').value.trim().split(/\s+/)){
 const [code,type]=row.split(',')
 if(!/^[A-Z0-9-]{1,48}$/.test(code)||!['FE','WD'].includes(type)||a[code])return report('編號重複或格式錯誤')
 a[code]={type,owner:'U'}
 }
 if(Object.keys(a).length!==151)return report('請核對 151 台設備')
 if(await read('roster15'))return sync15()
 await store15(a)
 }
 $('allocate').onclick=async()=>{
 if(!manager||!online||month()!==period)return report('請先更新任務')
 const chosen=[...$('taskList').querySelectorAll('input:checked')].map(x=>x.value)
 if(!chosen.length)return report('請先勾選設備')
 const role=$('to').value
 if(chosen.length>1&&!confirm('將 '+chosen.length+' 台交給「'+names[role]+'」，下月沿用此設定？'))return
 await store15(Object.fromEntries(chosen.map(c=>[c+'/owner',role])))
 }
 function receipt15(id,r){
 $('receipt').textContent='G17-15 雲端已確認 ｜ '+r.period+' ｜ '+r.device+' ｜ '+r.result+' ｜ '+user.email+' ｜ 回執 '+id
 }
 setInterval(()=>{
 if(user&&online&&!document.hidden&&!asset&&!running&&!document.querySelector('#cases details[open],#taskList input:checked,#codes:focus')&&!$('allocate').disabled)sync15()
 },30000)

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
 $('work').hidden=false;$('send').disabled=false;await sync15()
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
 if(!ok(code))return message(!online?'連線尚未完成，請稍後再試':done[code]?'本月已巡檢，回執 '+done[code]:!roster[code]||roster[code].owner==='U'?'這台設備尚待主管分派。':'非本人任務或月份已更新，請更新任務。')
 asset={...a,code,key:D.push(D.ref(db,'runs15/'+user.uid)).key}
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
 if(!ok(asset.code))return message('任務已改變或連線中斷，請更新任務。')
 const yr=period,rev=revision,n=epoch,{key,type,code}=asset,answers=[...$('questions').querySelectorAll('select')].map(x=>x.value).join(''),note=$('note').value.trim(),result=answers.includes('1')?'異常':'正常'
 if(answers.length!==6||result==='異常'&&!note){$('save').textContent='請完成六項檢查並填寫異常說明';$('note').focus();return}
 $('send').disabled=true;$('save').textContent='儲存中…'
 try{const path=user.uid+'/'+key,patch={['runs15/'+path]:{period:yr,at:D.serverTimestamp(),device:code,type,answers,result,note}}
 if(result==='異常'){
 try{patch['media15/'+path+'/before']=await jpeg($('proof').files[0])}catch(err){if(rev===revision){$('send').disabled=false;$('save').textContent=err.message}return}}
 if(n!==epoch||rev!==revision)return
 patch['done15/'+yr+'/'+code]=key
 await D.update(D.ref(db),patch)
 if(n!==epoch)return
 const saved=await read('runs15/'+path)
 if(n!==epoch)return
 if(!saved||saved.device!==code||saved.period!==yr)throw Error()
 receipt15(key,saved);done[code]=key;draw15()
 if(n!==epoch)return
 if(rev===revision){discard();message('');$('save').textContent=code+' 已存入 DEMO · '+result+' · 回執 '+key}
 await refresh(n).catch(()=>{if(n===epoch)$('save').textContent='已存入 DEMO，請重新整理紀錄'})
 }catch{if(rev===revision){$('send').disabled=false;$('save').textContent='儲存未確認，請核對紀錄後再試。'}}
}
}
start().catch(e=>status.textContent='載入失敗，請重新整理。 '+(e.code||'INIT'))
