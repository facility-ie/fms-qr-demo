const pick=s=>document.querySelector(s),video=pick('video'),button=pick('button'),go=pick('#go'),message=s=>pick('output').textContent=s
const target='https://script.google.com/macros/s/AKfycbzLYEHTrtS-R6N55pWTEnhbGsOrIa3UbB1dsPu7CwuVHDbGqzMaMf0zo5uj8cA1It2R/exec';
pick('#manual').href=target
let ticket=0,running=false
function stop(){
 ticket++;running=false;video.srcObject?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;video.hidden=true;button.textContent='開啟相機'
}
function reset(){stop();go.hidden=true;go.removeAttribute('href')}
function result(r){
 reset()
 if(!r||r.error)return message(r?.error||'未讀到 QR Code，請靠近並避免反光。')
 const code=r.text.trim().toUpperCase()
 if(!/^[A-Z0-9]+(-[A-Z0-9]+)+$/.test(code)||code.length>48||code.startsWith('FE-'))return message('請掃描原始設備編號，不加 FE-。也可手動查詢。')
 message('已辨識　'+code);go.href=target+'#'+code;go.hidden=false;button.textContent='重新掃碼'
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
pick('input').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value='';reset();const id=ticket,url=URL.createObjectURL(f),im=new Image()
 message('正在辨識…')
 try{im.src=url;await im.decode();const r=await scan(im);if(ticket===id)result(r)}
 catch{if(ticket===id)message('讀圖失敗，請改用 JPEG 或 PNG。')}finally{URL.revokeObjectURL(url)}
}
function pause(){if(running){stop();message('相機已關閉，可重新開啟。')}}
window.onpagehide=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()}
pick('#photo') && (pick('nav label:nth-child(2) input').onchange=pick('input').onchange)
