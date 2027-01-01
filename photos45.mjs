const el=(p,t,v='')=>{const x=document.createElement(t);x.textContent=v;p.append(x);return x}
export function check(files,required,busy){
 if(busy)throw Error('照片處理中，請稍候')
 if(files.length>3)throw Error('每次最多 3 張')
 if(required&&!files.length)throw Error('請至少附上 1 張照片')
}
async function compress(f){
 if(!f.type.startsWith('image/')||f.size>20971520)throw Error('請選擇 20 MB 以內的照片')
 const img=new Image(),url=URL.createObjectURL(f)
 try{
 img.src=url;await img.decode()
 const canvas=document.createElement('canvas')
 for(const side of [1440,1080,800,600]){
 const scale=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight))
 canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
 canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 const data=canvas.toDataURL('image/jpeg',.76)
 if(data.startsWith('data:image/jpeg;base64,')&&data.length<=320000)return data
 }
 throw Error('照片無法壓縮，請換一張')
 } finally {URL.revokeObjectURL(url)}
}
function thumb(parent,url){
 if(!/^data:image\/jpeg;base64,/.test(url))return
 const b=el(parent,'button');b.type='button';b.style='padding:0;height:auto;background:none'
 const i=el(b,'img');i.src=url;i.alt='放大照片';i.style='width:100%;height:100px;object-fit:cover'
 b.onclick=()=>{const d=el(parent,'dialog');d.style='width:94vw;max-width:880px;border:none;border-radius:14px'
 const z=el(d,'img');z.src=url;z.style='width:100%;max-height:74vh;object-fit:contain'
 const close=el(d,'button','關閉');close.type='button';close.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}
}
export function picker(host,label){
 let files=[],busy=false
 const wrap=el(host,'div');el(wrap,'strong',label)
 const grid=el(wrap,'div');grid.className='grid'
 const info=el(wrap,'small','最多 3 張，自動壓縮');info.role='status'
 const list=el(wrap,'div');list.style='display:grid;grid-template-columns:repeat(3,1fr);gap:6px'
 function render(){list.replaceChildren();files.forEach((src,i)=>{
 const cell=el(list,'div');thumb(cell,src);const b=el(cell,'button','移除');b.type='button';b.onclick=()=>{if(!busy){files.splice(i,1);render()}}
 });info.textContent=files.length+' / 3 張，送出時一併儲存'}
 for(const camera of [true,false]){
 const input=el(grid,'input');input.type='file';input.hidden=true;input.accept='image/*'
 if(camera)input.setAttribute('capture','environment');else input.multiple=true
 const b=el(grid,'button',camera?'拍照':'選擇相簿');b.type='button';b.onclick=()=>{if(!busy)input.click()}
 input.onchange=async()=>{const batch=Array.from(input.files);input.value='';if(busy)return
 busy=true;info.textContent='照片處理中…'
 try{check(files.concat(batch),false,false);const next=[]
 for(const f of batch)next.push(await compress(f))
 files.push(...next);render()}catch(e){info.textContent=e.name==='EncodingError'?'無法讀取，請換用 JPEG 照片':e.message}finally{busy=false}}
 }
 return required=>{check(files,required,busy);return files.slice()}
}
export function attach(patch,path,files,user,D){
 if(files.length)patch[path]={by:user.email,uid:user.uid,at:D.serverTimestamp(),images:files}
 return patch
}
export function compare(card,data){
 const grid=el(card,'div');grid.style='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px'
 const pre=el(grid,'div'),post=el(grid,'div')
 el(pre,'strong','改善前');el(post,'strong','改善後')
 const entries=Object.entries(data).sort(([a],[b])=>a.length-b.length)
 for(const [k,v] of entries){
 const col=k==='before'?pre:post
 el(col,'small',v.by+' · '+new Date(v.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}))
 Object.values(v.images||{}).forEach(src=>thumb(col,src))
 }
 if(!data.before)el(pre,'small','無照片')
 if(!entries.some(([k])=>k!=='before'))el(post,'small','尚無照片')
}
